import express from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import logger from '../config/logger.js';

const router = express.Router();

// Get Dashboard Data
router.get('/dashboard', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  try {
    const totalMoradores = await query(
      `SELECT COUNT(*) as total FROM users WHERE condominio_id = $1 AND role = 'morador'`,
      [req.user.condominio_id]
    );

    const pagamentosPendentes = await query(
      `SELECT COUNT(*) as total FROM pagamentos 
       WHERE status = 'pendente' AND (SELECT condominio_id FROM users WHERE id = user_id) = $1`,
      [req.user.condominio_id]
    );

    const reservasPendentes = await query(
      `SELECT COUNT(*) as total FROM reservas 
       WHERE status = 'pendente' AND (SELECT condominio_id FROM users WHERE id = user_id) = $1`,
      [req.user.condominio_id]
    );

    const ticketsAbertos = await query(
      `SELECT COUNT(*) as total FROM tickets 
       WHERE status IN ('aberto', 'em_atendimento') 
         AND (SELECT condominio_id FROM users WHERE id = user_id) = $1`,
      [req.user.condominio_id]
    );

    const inadimplentes = await query(
      `SELECT COUNT(DISTINCT user_id) as total FROM pagamentos 
       WHERE status = 'rejeitado' AND (SELECT condominio_id FROM users WHERE id = user_id) = $1
       GROUP BY user_id HAVING COUNT(*) >= 3`,
      [req.user.condominio_id]
    );

    res.json({
      total_moradores: totalMoradores.rows[0].total,
      pagamentos_pendentes: pagamentosPendentes.rows[0].total,
      reservas_pendentes: reservasPendentes.rows[0].total,
      tickets_abertos: ticketsAbertos.rows[0].total,
      inadimplentes_potenciais: inadimplentes.rows.length,
    });
  } catch (error) {
    logger.error('Dashboard error:', error);
    res.status(500).json({ error: 'Erro ao carregar dashboard' });
  }
});

// Get All Residents
router.get('/moradores', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { pagina = 1, por_pagina = 50 } = req.query;
  const offset = (pagina - 1) * por_pagina;

  try {
    const result = await query(
      `SELECT u.id, u.nome, u.email, u.telefone, u.ativo, u.created_at,
              uh.numero_unidade, uh.bloco
       FROM users u
       LEFT JOIN unidades_habitacionais uh ON uh.user_id = u.id
       WHERE u.condominio_id = $1 AND u.role = 'morador'
       ORDER BY u.nome ASC
       LIMIT $2 OFFSET $3`,
      [req.user.condominio_id, por_pagina, offset]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get residents error:', error);
    res.status(500).json({ error: 'Erro ao buscar moradores' });
  }
});

// Get Financial Report
router.get('/relatorio/financeiro', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  const { mes, ano } = req.query;

  try {
    let sql = `
      SELECT 
        DATE_TRUNC('month', data_aprovacao)::date as periodo,
        COUNT(*) as total_aprovados,
        SUM(valor_aprovado) as total_arrecadado
      FROM pagamentos
      WHERE status = 'aprovado' AND (SELECT condominio_id FROM users WHERE id = user_id) = $1
    `;
    const params = [req.user.condominio_id];

    if (mes && ano) {
      sql += ` AND EXTRACT(MONTH FROM data_aprovacao) = $${params.length + 1} 
               AND EXTRACT(YEAR FROM data_aprovacao) = $${params.length + 2}`;
      params.push(mes, ano);
    }

    sql += ` GROUP BY periodo ORDER BY periodo DESC`;

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (error) {
    logger.error('Financial report error:', error);
    res.status(500).json({ error: 'Erro ao gerar relatório financeiro' });
  }
});

// Get Defaulters Report
router.get('/relatorio/inadimplentes', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  try {
    const result = await query(
      `SELECT u.id, u.nome, u.email, u.telefone, COUNT(*) as total_rejeitados,
              MAX(p.data_rejeicao) as ultima_rejeicao
       FROM users u
       JOIN pagamentos p ON p.user_id = u.id
       WHERE p.status = 'rejeitado' AND u.condominio_id = $1
       GROUP BY u.id, u.nome, u.email, u.telefone
       HAVING COUNT(*) >= 2
       ORDER BY total_rejeitados DESC`,
      [req.user.condominio_id]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Defaulters report error:', error);
    res.status(500).json({ error: 'Erro ao gerar relatório de inadimplência' });
  }
});

// Update Condominium Settings
router.put('/configuracoes', authenticate, authorize(['admin']), [
  body('valor_mensalidade').optional().isFloat({ min: 0 }),
  body('nome_condominio').optional().notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { valor_mensalidade, nome_condominio, data_vencimento } = req.body;

  try {
    const result = await query(
      `UPDATE condominios 
       SET valor_mensalidade = COALESCE($1, valor_mensalidade),
           nome = COALESCE($2, nome),
           data_vencimento_padrao = COALESCE($3, data_vencimento_padrao),
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, nome, valor_mensalidade`,
      [valor_mensalidade || null, nome_condominio || null, data_vencimento || null, req.user.condominio_id]
    );

    logger.info(`Condominium settings updated by ${req.user.id}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Update settings error:', error);
    res.status(500).json({ error: 'Erro ao atualizar configurações' });
  }
});

// Get Condominium Settings
router.get('/configuracoes', authenticate, authorize(['comissao', 'admin']), async (req, res) => {
  try {
    const result = await query(
      `SELECT id, nome, cnpj, endereço, valor_mensalidade, data_vencimento_padrao
       FROM condominios
       WHERE id = $1`,
      [req.user.condominio_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Condomínio não encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Get settings error:', error);
    res.status(500).json({ error: 'Erro ao buscar configurações' });
  }
});

export default router;
