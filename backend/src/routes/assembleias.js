import express from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import logger from '../config/logger.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Get Upcoming Assemblies
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, titulo, descricao, data, hora_inicio, duracao_minutos, 
              link_videoconferencia, status, created_at
       FROM assembleias
       WHERE condominio_id = $1 AND data >= NOW()::date
       ORDER BY data ASC`,
      [req.user.condominio_id]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get assemblies error:', error);
    res.status(500).json({ error: 'Erro ao buscar assembleias' });
  }
});

// Get Assembly Details
router.get('/:id', authenticate, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query(
      `SELECT id, titulo, descricao, data, hora_inicio, duracao_minutos, 
              link_videoconferencia, status, pauta, created_at
       FROM assembleias
       WHERE id = $1 AND condominio_id = $2`,
      [id, req.user.condominio_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Assembleia não encontrada' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Get assembly error:', error);
    res.status(500).json({ error: 'Erro ao buscar assembleia' });
  }
});

// Commission: Create Assembly
router.post('/comissao/criar', authenticate, authorize(['comissao', 'admin']), [
  body('titulo').notEmpty(),
  body('data').isISO8601(),
  body('hora_inicio').notEmpty(),
  body('duracao_minutos').isInt(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { titulo, descricao, data, hora_inicio, duracao_minutos, link_videoconferencia, pauta } = req.body;
  const id = uuidv4();

  try {
    const result = await query(
      `INSERT INTO assembleias 
       (id, condominio_id, titulo, descricao, data, hora_inicio, duracao_minutos, 
        link_videoconferencia, pauta, status, criado_por, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'agendada', $10, NOW())
       RETURNING id, status, data`,
      [id, req.user.condominio_id, titulo, descricao, data, hora_inicio, 
       duracao_minutos, link_videoconferencia, pauta, req.user.id]
    );

    logger.info(`Assembly created: ${id}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error('Create assembly error:', error);
    res.status(500).json({ error: 'Erro ao criar assembleia' });
  }
});

// Commission: Mark Attendance
router.post('/:id/presenca', authenticate, [
  body('presentes').isArray(),
], async (req, res) => {
  const { id } = req.params;
  const { presentes } = req.body;

  try {
    const id_presenca = uuidv4();
    await query(
      `INSERT INTO presenca_assembleias (id, assembleia_id, moradores_presentes, registrado_por, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (assembleia_id) DO UPDATE SET moradores_presentes = $3`,
      [id_presenca, id, JSON.stringify(presentes), req.user.id]
    );

    res.json({ message: 'Presença registrada com sucesso' });
  } catch (error) {
    logger.error('Mark attendance error:', error);
    res.status(500).json({ error: 'Erro ao registrar presença' });
  }
});

export default router;
