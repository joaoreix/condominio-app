import express from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import logger from '../config/logger.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Morador: Submit Payment Proof
router.post('/comprovante', authenticate, [
  body('mes_referencia').isInt({ min: 1, max: 12 }),
  body('ano_referencia').isInt({ min: 2024 }),
  body('comprovante_url').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { mes_referencia, ano_referencia, comprovante_url, valor_informado } = req.body;
  const id = uuidv4();

  try {
    // Check if already submitted
    const existing = await query(
      `SELECT id FROM pagamentos 
       WHERE user_id = $1 AND mes_referencia = $2 AND ano_referencia = $3`,
      [req.user.id, mes_referencia, ano_referencia]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Comprovante para este mês já foi enviado' });
    }

    const result = await query(
      `INSERT INTO pagamentos 
       (id, user_id, mes_referencia, ano_referencia, comprovante_url, valor_informado, 
        status, data_envio, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'pendente', NOW(), NOW())
       RETURNING id, status, data_envio`,
      [id, req.user.id, mes_referencia, ano_referencia, comprovante_url, valor_informado]
    );

    logger.info(`Payment proof submitted by ${req.user.id}: ${id}`);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error('Submit payment proof error:', error);
    res.status(500).json({ error: 'Erro ao enviar comprovante' });
  }
});

// Commission: Get Pending Payments
router.get('/pendentes', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { pagina = 1, por_pagina = 20 } = req.query;
  const offset = (pagina - 1) * por_pagina;

  try {
    const result = await query(
      `SELECT p.id, p.user_id, u.nome, u.email, p.mes_referencia, p.ano_referencia,
              p.valor_informado, p.comprovante_url, p.status, p.data_envio,
              c.valor_mensalidade as valor_esperado
       FROM pagamentos p
       JOIN users u ON u.id = p.user_id
       JOIN condominios c ON c.id = (SELECT condominio_id FROM users WHERE id = p.user_id)
       WHERE p.status = 'pendente' 
         AND (SELECT condominio_id FROM users WHERE id = p.user_id) = $1
       ORDER BY p.data_envio ASC
       LIMIT $2 OFFSET $3`,
      [req.user.condominio_id, por_pagina, offset]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get pending payments error:', error);
    res.status(500).json({ error: 'Erro ao buscar pagamentos pendentes' });
  }
});

// Commission: Approve Payment
router.post('/:id/aprovar', authenticate, authorize(['comissao', 'admin']), [
  body('valor_aprovado').isFloat({ min: 0 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { valor_aprovado } = req.body;

  try {
    const result = await query(
      `UPDATE pagamentos 
       SET status = 'aprovado', valor_aprovado = $1, data_aprovacao = NOW(), 
           aprovado_por = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING id, status, valor_aprovado`,
      [valor_aprovado, req.user.id, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pagamento não encontrado' });
    }

    logger.info(`Payment approved: ${id} by ${req.user.id}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Approve payment error:', error);
    res.status(500).json({ error: 'Erro ao aprovar pagamento' });
  }
});

// Commission: Reject Payment
router.post('/:id/rejeitar', authenticate, authorize(['comissao', 'admin']), [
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
      `UPDATE pagamentos 
       SET status = 'rejeitado', motivo_rejeicao = $1, data_rejeicao = NOW(),
           rejeitado_por = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING id, status, motivo_rejeicao`,
      [motivo, req.user.id, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pagamento não encontrado' });
    }

    logger.info(`Payment rejected: ${id} by ${req.user.id}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Reject payment error:', error);
    res.status(500).json({ error: 'Erro ao rejeitar pagamento' });
  }
});

// Commission: Get Payment Report
router.get('/relatorio/resumo', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { mes, ano } = req.query;

  try {
    let sql = `
      SELECT 
        COUNT(*) as total_pagamentos,
        COUNT(CASE WHEN status = 'aprovado' THEN 1 END) as aprovados,
        COUNT(CASE WHEN status = 'pendente' THEN 1 END) as pendentes,
        COUNT(CASE WHEN status = 'rejeitado' THEN 1 END) as rejeitados,
        SUM(CASE WHEN status = 'aprovado' THEN valor_aprovado ELSE 0 END) as total_arrecadado
      FROM pagamentos
      WHERE (SELECT condominio_id FROM users WHERE id = user_id) = $1
    `;
    const params = [req.user.condominio_id];

    if (mes && ano) {
      sql += ` AND mes_referencia = $${params.length + 1} AND ano_referencia = $${params.length + 2}`;
      params.push(mes, ano);
    }

    const result = await query(sql, params);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Get report error:', error);
    res.status(500).json({ error: 'Erro ao gerar relatório' });
  }
});

export default router;
