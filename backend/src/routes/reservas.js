import express from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import logger from '../config/logger.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Get Available Areas
router.get('/areas', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, nome, descricao, capacidade_maxima, horario_abertura, horario_fechamento
       FROM areas_comuns
       WHERE condominio_id = $1 AND ativo = true`,
      [req.user.condominio_id]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get areas error:', error);
    res.status(500).json({ error: 'Erro ao buscar áreas' });
  }
});

// Get Area Availability
router.get('/areas/:id/disponibilidade', authenticate, async (req, res) => {
  const { id } = req.params;
  const { data_inicio, data_fim } = req.query;

  try {
    const result = await query(
      `SELECT r.data_inicio, r.data_fim
       FROM reservas r
       WHERE r.area_id = $1 
         AND r.status IN ('aprovado', 'pendente')
         AND r.data_inicio < $3 AND r.data_fim > $2`,
      [id, data_inicio, data_fim]
    );

    res.json({
      area_id: id,
      disponivel: result.rows.length === 0,
      conflitos: result.rows,
    });
  } catch (error) {
    logger.error('Get availability error:', error);
    res.status(500).json({ error: 'Erro ao verificar disponibilidade' });
  }
});

// Create Reservation Request
router.post('/', authenticate, [
  body('area_id').notEmpty(),
  body('data_inicio').isISO8601(),
  body('data_fim').isISO8601(),
  body('numero_pessoas').isInt({ min: 1 }),
  body('tipo_evento').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { area_id, data_inicio, data_fim, numero_pessoas, tipo_evento, equipamentos } = req.body;
  const id = uuidv4();

  try {
    // Check area exists
    const areaCheck = await query(
      `SELECT id, capacidade_maxima FROM areas_comuns WHERE id = $1 AND condominio_id = $2`,
      [area_id, req.user.condominio_id]
    );

    if (areaCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Área não encontrada' });
    }

    if (numero_pessoas > areaCheck.rows[0].capacidade_maxima) {
      return res.status(400).json({ 
        error: `Número de pessoas excede capacidade máxima de ${areaCheck.rows[0].capacidade_maxima}` 
      });
    }

    // Check availability
    const conflictCheck = await query(
      `SELECT id FROM reservas 
       WHERE area_id = $1 AND status IN ('aprovado', 'pendente')
         AND data_inicio < $3 AND data_fim > $2`,
      [area_id, data_inicio, data_fim]
    );

    if (conflictCheck.rows.length > 0) {
      return res.status(409).json({ error: 'Área não disponível para este período' });
    }

    const result = await query(
      `INSERT INTO reservas 
       (id, area_id, user_id, data_inicio, data_fim, numero_pessoas, tipo_evento, 
        equipamentos, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pendente', NOW())
       RETURNING id, status, data_inicio, data_fim`,
      [id, area_id, req.user.id, data_inicio, data_fim, numero_pessoas, tipo_evento, 
       JSON.stringify(equipamentos || [])]
    );

    logger.info(`Reservation created: ${id}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error('Create reservation error:', error);
    res.status(500).json({ error: 'Erro ao criar reserva' });
  }
});

// Get My Reservations
router.get('/minhas', authenticate, async (req, res) => {
  const { status, futuras = true } = req.query;

  try {
    let sql = `
      SELECT r.id, r.area_id, a.nome as area_nome, r.data_inicio, r.data_fim,
             r.status, r.numero_pessoas, r.tipo_evento, r.equipamentos, r.created_at
      FROM reservas r
      JOIN areas_comuns a ON a.id = r.area_id
      WHERE r.user_id = $1
    `;
    const params = [req.user.id];

    if (futuras === 'true') {
      sql += ` AND r.data_inicio >= NOW()`;
    }

    if (status) {
      sql += ` AND r.status = $${params.length + 1}`;
      params.push(status);
    }

    sql += ` ORDER BY r.data_inicio DESC`;

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (error) {
    logger.error('Get reservations error:', error);
    res.status(500).json({ error: 'Erro ao buscar reservas' });
  }
});

// Cancel Reservation
router.post('/:id/cancelar', authenticate, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query(
      `UPDATE reservas 
       SET status = 'cancelada', data_cancelamento = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING id, status`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reserva não encontrada' });
    }

    logger.info(`Reservation cancelled: ${id}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Cancel reservation error:', error);
    res.status(500).json({ error: 'Erro ao cancelar reserva' });
  }
});

// Commission: Get Pending Reservations
router.get('/comissao/pendentes', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  try {
    const result = await query(
      `SELECT r.id, r.area_id, a.nome as area_nome, r.user_id, u.nome as usuario,
              r.data_inicio, r.data_fim, r.numero_pessoas, r.tipo_evento, r.equipamentos
       FROM reservas r
       JOIN areas_comuns a ON a.id = r.area_id
       JOIN users u ON u.id = r.user_id
       WHERE a.condominio_id = $1 AND r.status = 'pendente'
       ORDER BY r.data_inicio ASC`,
      [req.user.condominio_id]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get pending reservations error:', error);
    res.status(500).json({ error: 'Erro ao buscar reservas pendentes' });
  }
});

// Commission: Approve Reservation
router.post('/comissao/:id/aprovar', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query(
      `UPDATE reservas 
       SET status = 'aprovado', aprovado_por = $1, data_aprovacao = NOW()
       WHERE id = $2
       RETURNING id, status`,
      [req.user.id, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reserva não encontrada' });
    }

    logger.info(`Reservation approved: ${id}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Approve reservation error:', error);
    res.status(500).json({ error: 'Erro ao aprovar reserva' });
  }
});

// Commission: Reject Reservation
router.post('/comissao/:id/rejeitar', authenticate, authorize(['comissao', 'admin']), [
  body('motivo').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { motivo } = req.body;

  try {
    const result = await query(
      `UPDATE reservas 
       SET status = 'rejeitada', motivo_rejeicao = $1, rejeitado_por = $2
       WHERE id = $3
       RETURNING id, status`,
      [motivo, req.user.id, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reserva não encontrada' });
    }

    logger.info(`Reservation rejected: ${id}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Reject reservation error:', error);
    res.status(500).json({ error: 'Erro ao rejeitar reserva' });
  }
});

export default router;
