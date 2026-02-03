import express from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import logger from '../config/logger.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Get Active Surveys
router.get('/', authenticate, async (req, res) => {
  const { pagina = 1, por_pagina = 10 } = req.query;
  const offset = (pagina - 1) * por_pagina;

  try {
    const result = await query(
      `SELECT v.id, v.titulo, v.descricao, v.tipo, v.data_inicio, v.data_fim,
              v.status, v.criado_por, u.nome as criado_por_nome,
              (SELECT COUNT(*) FROM votos WHERE votacao_id = v.id) as total_votos,
              (SELECT opcao_selecionada FROM votos WHERE votacao_id = v.id AND user_id = $2) as meu_voto
       FROM votacoes v
       JOIN users u ON u.id = v.criado_por
       WHERE v.condominio_id = $1 AND v.status = 'aberta'
       ORDER BY v.data_fim ASC
       LIMIT $3 OFFSET $4`,
      [req.user.condominio_id, req.user.id, por_pagina, offset]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get surveys error:', error);
    res.status(500).json({ error: 'Erro ao buscar votações' });
  }
});

// Get Survey Details
router.get('/:id', authenticate, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query(
      `SELECT v.id, v.titulo, v.descricao, v.tipo, v.opcoes, v.data_inicio, v.data_fim,
              v.status, v.criado_por, u.nome as criado_por_nome
       FROM votacoes v
       JOIN users u ON u.id = v.criado_por
       WHERE v.id = $1 AND v.condominio_id = $2`,
      [id, req.user.condominio_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Votação não encontrada' });
    }

    const votacao = result.rows[0];

    // Get vote results
    const voteResults = await query(
      `SELECT opcao_selecionada, COUNT(*) as total
       FROM votos
       WHERE votacao_id = $1
       GROUP BY opcao_selecionada`,
      [id]
    );

    // Check user's vote
    const userVote = await query(
      `SELECT opcao_selecionada FROM votos WHERE votacao_id = $1 AND user_id = $2`,
      [id, req.user.id]
    );

    res.json({
      ...votacao,
      resultados: voteResults.rows,
      meu_voto: userVote.rows.length > 0 ? userVote.rows[0].opcao_selecionada : null,
    });
  } catch (error) {
    logger.error('Get survey error:', error);
    res.status(500).json({ error: 'Erro ao buscar votação' });
  }
});

// Vote
router.post('/:id/votar', authenticate, [
  body('opcao').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { opcao } = req.body;
  const votoId = uuidv4();

  try {
    // Check if survey exists and is open
    const surveyCheck = await query(
      `SELECT id, status, data_fim FROM votacoes WHERE id = $1 AND condominio_id = $2`,
      [id, req.user.condominio_id]
    );

    if (surveyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Votação não encontrada' });
    }

    const survey = surveyCheck.rows[0];
    if (survey.status !== 'aberta') {
      return res.status(409).json({ error: 'Votação está fechada' });
    }

    if (new Date() > new Date(survey.data_fim)) {
      return res.status(409).json({ error: 'Prazo de votação expirado' });
    }

    // Check if user already voted
    const existingVote = await query(
      `SELECT id FROM votos WHERE votacao_id = $1 AND user_id = $2`,
      [id, req.user.id]
    );

    if (existingVote.rows.length > 0) {
      return res.status(409).json({ error: 'Você já votou nesta votação' });
    }

    const result = await query(
      `INSERT INTO votos (id, votacao_id, user_id, opcao_selecionada, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, opcao_selecionada, created_at`,
      [votoId, id, req.user.id, opcao]
    );

    logger.info(`Vote registered: ${votoId} for survey ${id}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error('Vote error:', error);
    res.status(500).json({ error: 'Erro ao registrar voto' });
  }
});

// Commission: Create Survey
router.post('/comissao/criar', authenticate, authorize(['comissao', 'admin']), [
  body('titulo').notEmpty(),
  body('descricao').notEmpty(),
  body('tipo').isIn(['simples', 'multipla', 'ranking']),
  body('opcoes').isArray({ min: 2 }),
  body('data_fim').isISO8601(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { titulo, descricao, tipo, opcoes, data_fim, anexos } = req.body;
  const id = uuidv4();

  try {
    const result = await query(
      `INSERT INTO votacoes 
       (id, condominio_id, criado_por, titulo, descricao, tipo, opcoes, 
        data_inicio, data_fim, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), $8, 'aberta', NOW())
       RETURNING id, status, data_fim`,
      [id, req.user.condominio_id, req.user.id, titulo, descricao, tipo, 
       JSON.stringify(opcoes), data_fim]
    );

    logger.info(`Survey created: ${id}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error('Create survey error:', error);
    res.status(500).json({ error: 'Erro ao criar votação' });
  }
});

// Commission: Get Survey Results
router.get('/comissao/:id/resultados', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { id } = req.params;

  try {
    const votacao = await query(
      `SELECT id, titulo, tipo, opcoes FROM votacoes WHERE id = $1 AND condominio_id = $2`,
      [id, req.user.condominio_id]
    );

    if (votacao.rows.length === 0) {
      return res.status(404).json({ error: 'Votação não encontrada' });
    }

    const resultados = await query(
      `SELECT opcao_selecionada, COUNT(*) as total_votos
       FROM votos
       WHERE votacao_id = $1
       GROUP BY opcao_selecionada
       ORDER BY total_votos DESC`,
      [id]
    );

    const totalVotos = resultados.rows.reduce((sum, row) => sum + parseInt(row.total_votos), 0);

    const resultsWithPercentage = resultados.rows.map(row => ({
      opcao: row.opcao_selecionada,
      total_votos: row.total_votos,
      percentual: totalVotos > 0 ? ((row.total_votos / totalVotos) * 100).toFixed(2) : 0,
    }));

    res.json({
      votacao: votacao.rows[0],
      total_participantes: totalVotos,
      resultados: resultsWithPercentage,
    });
  } catch (error) {
    logger.error('Get results error:', error);
    res.status(500).json({ error: 'Erro ao buscar resultados' });
  }
});

// Commission: Close Survey
router.post('/comissao/:id/fechar', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query(
      `UPDATE votacoes 
       SET status = 'fechada', data_fechamento = NOW()
       WHERE id = $1 AND condominio_id = $2
       RETURNING id, status`,
      [id, req.user.condominio_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Votação não encontrada' });
    }

    logger.info(`Survey closed: ${id}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Close survey error:', error);
    res.status(500).json({ error: 'Erro ao fechar votação' });
  }
});

export default router;
