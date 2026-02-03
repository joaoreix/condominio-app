import express from 'express';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import { query } from '../config/database.js';
import { authenticate, generateTokens, verifyRefreshToken } from '../middleware/auth.js';
import logger from '../config/logger.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Register
router.post('/register', [
  body('email').isEmail().toLowerCase(),
  body('password').isLength({ min: 8 }),
  body('nome').notEmpty(),
  body('telefone').optional(),
  body('role').isIn(['morador', 'comissao', 'admin']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password, nome, telefone, role } = req.body;

  try {
    // Check if user exists
    const existingUser = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(409).json({ error: 'Email já cadastrado' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const userId = uuidv4();
    const result = await query(
      `INSERT INTO users (id, email, password, nome, telefone, role, ativo, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, true, NOW())
       RETURNING id, email, nome, role`,
      [userId, email, hashedPassword, nome, telefone, role]
    );

    const user = result.rows[0];
    const { accessToken, refreshToken } = generateTokens(user);

    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      user,
      accessToken,
      refreshToken,
      expiresIn: process.env.JWT_EXPIRE,
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({ error: 'Erro ao registrar usuário' });
  }
});

// Login
router.post('/login', [
  body('email').isEmail().toLowerCase(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    const result = await query(
      'SELECT * FROM users WHERE email = $1 AND ativo = true',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Email ou senha inválidos' });
    }

    const user = result.rows[0];

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Email ou senha inválidos' });
    }

    // Update last login
    await query(
      'UPDATE users SET ultimo_acesso = NOW() WHERE id = $1',
      [user.id]
    );

    const { accessToken, refreshToken } = generateTokens(user);

    logger.info(`User logged in: ${email}`);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        nome: user.nome,
        role: user.role,
      },
      accessToken,
      refreshToken,
      expiresIn: process.env.JWT_EXPIRE,
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ error: 'Erro ao fazer login' });
  }
});

// Refresh Token
router.post('/refresh', [
  body('refreshToken').notEmpty(),
], async (req, res) => {
  const { refreshToken } = req.body;

  try {
    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      return res.status(401).json({ error: 'Refresh token inválido' });
    }

    const result = await query(
      'SELECT id, email, nome, role, condominio_id FROM users WHERE id = $1',
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Usuário não encontrado' });
    }

    const user = result.rows[0];
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user);

    res.json({
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn: process.env.JWT_EXPIRE,
    });
  } catch (error) {
    logger.error('Token refresh error:', error);
    res.status(401).json({ error: 'Erro ao renovar token' });
  }
});

// Verify Token
router.get('/verify', authenticate, (req, res) => {
  res.json({
    user: req.user,
    valid: true,
  });
});

// Logout
router.post('/logout', authenticate, (req, res) => {
  logger.info(`User logged out: ${req.user.email}`);
  res.json({ message: 'Logout realizado com sucesso' });
});

export default router;
