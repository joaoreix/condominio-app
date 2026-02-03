import express from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import logger from '../config/logger.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Create Ticket
router.post('/', authenticate, [
  body('assunto').notEmpty(),
  body('descricao').notEmpty(),
  body('categoria').isIn(['financeiro', 'reserva', 'manutencao', 'outro']),
  body('prioridade').optional().isIn(['baixa', 'media', 'alta']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { assunto, descricao, categoria, prioridade = 'media' } = req.body;
  const id = uuidv4();

  try {
    const result = await query(
      `INSERT INTO tickets 
       (id, user_id, assunto, descricao, categoria, prioridade, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'aberto', NOW())
       RETURNING id, status, created_at`,
      [id, req.user.id, assunto, descricao, categoria, prioridade]
    );

    logger.info(`Ticket created: ${id}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error('Create ticket error:', error);
    res.status(500).json({ error: 'Erro ao criar ticket' });
  }
});

// Get My Tickets
router.get('/minhos', authenticate, async (req, res) => {
  const { status, pagina = 1, por_pagina = 10 } = req.query;
  const offset = (pagina - 1) * por_pagina;

  try {
    let sql = `
      SELECT t.id, t.assunto, t.descricao, t.categoria, t.prioridade, t.status,
             t.atribuido_a, a.nome as atribuido_nome, t.created_at, t.updated_at
      FROM tickets t
      LEFT JOIN users a ON a.id = t.atribuido_a
      WHERE t.user_id = $1
    `;
    const params = [req.user.id];

    if (status) {
      sql += ` AND t.status = $${params.length + 1}`;
      params.push(status);
    }

    sql += ` ORDER BY t.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(por_pagina, offset);

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (error) {
    logger.error('Get tickets error:', error);
    res.status(500).json({ error: 'Erro ao buscar tickets' });
  }
});

// Add Comment to Ticket
router.post('/:id/comentarios', authenticate, [
  body('mensagem').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { mensagem } = req.body;
  const comentarioId = uuidv4();

  try {
    // Check if user can access this ticket
    const ticketCheck = await query(
      `SELECT t.id FROM tickets t
       WHERE t.id = $1 AND (t.user_id = $2 OR $3 = ANY(SELECT user_id FROM comissao_members))`,
      [id, req.user.id, req.user.id]
    );

    if (ticketCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket não encontrado' });
    }

    const result = await query(
      `INSERT INTO comentarios_tickets 
       (id, ticket_id, user_id, mensagem, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, created_at`,
      [comentarioId, id, req.user.id, mensagem]
    );

    logger.info(`Comment added to ticket: ${id}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error('Add comment error:', error);
    res.status(500).json({ error: 'Erro ao adicionar comentário' });
  }
});

// Get Ticket Comments
router.get('/:id/comentarios', authenticate, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query(
      `SELECT c.id, c.mensagem, c.user_id, u.nome, u.role, c.created_at
       FROM comentarios_tickets c
       JOIN users u ON u.id = c.user_id
       WHERE c.ticket_id = $1
       ORDER BY c.created_at ASC`,
      [id]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get comments error:', error);
    res.status(500).json({ error: 'Erro ao buscar comentários' });
  }
});

// Commission: Get All Tickets
router.get('/comissao/todos', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { status, pagina = 1, por_pagina = 20 } = req.query;
  const offset = (pagina - 1) * por_pagina;

  try {
    let sql = `
      SELECT t.id, t.user_id, u.nome as usuario, t.assunto, t.categoria, t.prioridade, 
             t.status, t.atribuido_a, a.nome as atribuido_nome, t.created_at
      FROM tickets t
      JOIN users u ON u.id = t.user_id
      LEFT JOIN users a ON a.id = t.atribuido_a
      WHERE (SELECT condominio_id FROM users WHERE id = t.user_id) = $1
    `;
    const params = [req.user.condominio_id];

    if (status) {
      sql += ` AND t.status = $${params.length + 1}`;
      params.push(status);
    }

    sql += ` ORDER BY 
             CASE WHEN t.prioridade = 'alta' THEN 1 ELSE 2 END,
             t.created_at ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(por_pagina, offset);

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (error) {
    logger.error('Get all tickets error:', error);
    res.status(500).json({ error: 'Erro ao buscar tickets' });
  }
});

// Commission: Assign Ticket
router.post('/comissao/:id/atribuir', authenticate, authorize(['comissao', 'admin']), [
  body('atribuido_a').notEmpty(),
], async (req, res) => {
  const { id } = req.params;
  const { atribuido_a } = req.body;

  try {
    const result = await query(
      `UPDATE tickets 
       SET atribuido_a = $1, status = 'em_atendimento', updated_at = NOW()
       WHERE id = $2
       RETURNING id, status, atribuido_a`,
      [atribuido_a, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket não encontrado' });
    }

    logger.info(`Ticket assigned: ${id} to ${atribuido_a}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Assign ticket error:', error);
    res.status(500).json({ error: 'Erro ao atribuir ticket' });
  }
});

// Commission: Close Ticket
router.post('/comissao/:id/fechar', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query(
      `UPDATE tickets 
       SET status = 'fechado', data_fechamento = NOW()
       WHERE id = $1
       RETURNING id, status`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket não encontrado' });
    }

    logger.info(`Ticket closed: ${id}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Close ticket error:', error);
    res.status(500).json({ error: 'Erro ao fechar ticket' });
  }
});

export default router;
