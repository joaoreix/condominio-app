import express from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import logger from '../config/logger.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Get All Announcements
router.get('/', authenticate, async (req, res) => {
  const { categoria, pagina = 1, por_pagina = 10 } = req.query;
  const offset = (pagina - 1) * por_pagina;

  try {
    let sql = `
      SELECT c.id, c.titulo, c.conteudo, c.categoria, c.data_publicacao,
             c.user_id, u.nome as autor, c.anexo_url,
             (SELECT COUNT(*) FROM leituras_comunicados WHERE comunicado_id = c.id) as total_leituras
      FROM comunicados c
      JOIN users u ON u.id = c.user_id
      WHERE c.condominio_id = $1
    `;
    const params = [req.user.condominio_id];

    if (categoria) {
      sql += ` AND c.categoria = $${params.length + 1}`;
      params.push(categoria);
    }

    sql += ` ORDER BY c.data_publicacao DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(por_pagina, offset);

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (error) {
    logger.error('Get announcements error:', error);
    res.status(500).json({ error: 'Erro ao buscar comunicados' });
  }
});

// Create Announcement (Admin/Commission only)
router.post('/', authenticate, authorize(['comissao', 'admin']), [
  body('titulo').notEmpty(),
  body('conteudo').notEmpty(),
  body('categoria').isIn(['administrativo', 'manutencao', 'seguranca', 'eventos']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { titulo, conteudo, categoria, anexo_url, destinatarios } = req.body;
  const id = uuidv4();

  try {
    const result = await query(
      `INSERT INTO comunicados 
       (id, condominio_id, user_id, titulo, conteudo, categoria, anexo_url, data_publicacao, ativo)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), true)
       RETURNING id, titulo, categoria, data_publicacao`,
      [id, req.user.condominio_id, req.user.id, titulo, conteudo, categoria, anexo_url || null]
    );

    logger.info(`Announcement created: ${id}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error('Create announcement error:', error);
    res.status(500).json({ error: 'Erro ao criar comunicado' });
  }
});

// Update Announcement
router.put('/:id', authenticate, authorize(['comissao', 'admin']), [
  body('titulo').optional().notEmpty(),
  body('conteudo').optional().notEmpty(),
  body('categoria').optional().isIn(['administrativo', 'manutencao', 'seguranca', 'eventos']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { titulo, conteudo, categoria } = req.body;

  try {
    const result = await query(
      `UPDATE comunicados 
       SET titulo = COALESCE($1, titulo),
           conteudo = COALESCE($2, conteudo),
           categoria = COALESCE($3, categoria),
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, titulo, categoria`,
      [titulo || null, conteudo || null, categoria || null, id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Comunicado não encontrado' });
    }

    logger.info(`Announcement updated: ${id}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Update announcement error:', error);
    res.status(500).json({ error: 'Erro ao atualizar comunicado' });
  }
});

// Delete Announcement
router.delete('/:id', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query(
      `DELETE FROM comunicados WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Comunicado não encontrado' });
    }

    logger.info(`Announcement deleted: ${id}`);
    res.json({ message: 'Comunicado deletado com sucesso' });
  } catch (error) {
    logger.error('Delete announcement error:', error);
    res.status(500).json({ error: 'Erro ao deletar comunicado' });
  }
});

// Get Announcement Stats
router.get('/:id/stats', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query(
      `SELECT 
         (SELECT COUNT(*) FROM leituras_comunicados WHERE comunicado_id = $1) as total_leituras,
         (SELECT COUNT(*) FROM users WHERE condominio_id = $2 AND role = 'morador') as total_moradores
       `,
      [id, req.user.condominio_id]
    );

    const stats = result.rows[0];
    const taxa_leitura = stats.total_moradores > 0 
      ? ((stats.total_leituras / stats.total_moradores) * 100).toFixed(2) 
      : 0;

    res.json({
      total_leituras: stats.total_leituras,
      total_moradores: stats.total_moradores,
      taxa_leitura: `${taxa_leitura}%`,
    });
  } catch (error) {
    logger.error('Get stats error:', error);
    res.status(500).json({ error: 'Erro ao buscar estatísticas' });
  }
});

export default router;
