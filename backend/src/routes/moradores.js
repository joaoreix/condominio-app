import express from 'express';
import { body, validationResult } from 'express-validator';
import { query } from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import logger from '../config/logger.js';

const router = express.Router();

// Get Profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT u.id, u.nome, u.email, u.telefone, u.role, u.ativo, u.created_at,
              uh.numero_unidade, uh.bloco, c.nome as condominio
       FROM users u
       LEFT JOIN unidades_habitacionais uh ON uh.user_id = u.id
       LEFT JOIN condominios c ON c.id = u.condominio_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Get profile error:', error);
    res.status(500).json({ error: 'Erro ao buscar perfil' });
  }
});

// Update Profile
router.put('/profile', authenticate, [
  body('nome').optional().notEmpty(),
  body('telefone').optional().isMobilePhone(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { nome, telefone } = req.body;

  try {
    const result = await query(
      `UPDATE users 
       SET nome = COALESCE($1, nome), 
           telefone = COALESCE($2, telefone),
           updated_at = NOW()
       WHERE id = $3
       RETURNING id, nome, email, telefone, role`,
      [nome || null, telefone || null, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    logger.info(`Profile updated for user: ${req.user.id}`);
    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Update profile error:', error);
    res.status(500).json({ error: 'Erro ao atualizar perfil' });
  }
});

// Get Payment History
router.get('/pagamentos', authenticate, async (req, res) => {
  const { mes, ano, limite = 12 } = req.query;

  try {
    let sql = `
      SELECT p.id, p.mes_referencia, p.ano_referencia, p.valor, p.status,
             p.data_pagamento, p.data_vencimento, p.comprovante_url, p.created_at
      FROM pagamentos p
      WHERE p.user_id = $1
    `;
    const params = [req.user.id];

    if (mes && ano) {
      sql += ` AND p.mes_referencia = $${params.length + 1} AND p.ano_referencia = $${params.length + 2}`;
      params.push(mes, ano);
    }

    sql += ` ORDER BY p.ano_referencia DESC, p.mes_referencia DESC LIMIT $${params.length + 1}`;
    params.push(limite);

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (error) {
    logger.error('Get payments error:', error);
    res.status(500).json({ error: 'Erro ao buscar pagamentos' });
  }
});

// Get Reservation History
router.get('/reservas', authenticate, async (req, res) => {
  const { status, futuras = true } = req.query;

  try {
    let sql = `
      SELECT r.id, r.area_id, a.nome as area_nome, r.data_inicio, r.data_fim,
             r.status, r.numero_pessoas, r.equipamentos, r.created_at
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

// Get Voting History
router.get('/votacoes', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT v.id, v.titulo, v.descricao, v.tipo, v.data_inicio, v.data_fim,
              v.status, vt.opcao_selecionada as meu_voto, v.created_at
       FROM votacoes v
       LEFT JOIN votos vt ON vt.votacao_id = v.id AND vt.user_id = $1
       WHERE v.condominio_id = (SELECT condominio_id FROM users WHERE id = $1)
       ORDER BY v.data_inicio DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get votes error:', error);
    res.status(500).json({ error: 'Erro ao buscar votações' });
  }
});

// Get Announcements
router.get('/comunicados', authenticate, async (req, res) => {
  const { categoria, lidos = false } = req.query;
  const pagina = parseInt(req.query.pagina) || 1;
  const por_pagina = 10;
  const offset = (pagina - 1) * por_pagina;

  try {
    let sql = `
      SELECT c.id, c.titulo, c.conteudo, c.categoria, c.data_publicacao,
             c.user_id, u.nome as autor,
             COALESCE(l.id, NULL) IS NOT NULL as lido
      FROM comunicados c
      JOIN users u ON u.id = c.user_id
      LEFT JOIN leituras_comunicados l ON l.comunicado_id = c.id AND l.user_id = $1
      WHERE c.condominio_id = (SELECT condominio_id FROM users WHERE id = $1)
    `;
    const params = [req.user.id];

    if (categoria) {
      sql += ` AND c.categoria = $${params.length + 1}`;
      params.push(categoria);
    }

    if (lidos === 'false') {
      sql += ` AND l.id IS NULL`;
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

// Mark Announcement as Read
router.post('/comunicados/:id/lido', authenticate, async (req, res) => {
  const { id } = req.params;

  try {
    await query(
      `INSERT INTO leituras_comunicados (comunicado_id, user_id, data_leitura)
       VALUES ($1, $2, NOW())
       ON CONFLICT (comunicado_id, user_id) DO NOTHING`,
      [id, req.user.id]
    );

    res.json({ message: 'Comunicado marcado como lido' });
  } catch (error) {
    logger.error('Mark announcement error:', error);
    res.status(500).json({ error: 'Erro ao marcar como lido' });
  }
});

export default router;
