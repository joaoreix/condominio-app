import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import logger from './config/logger.js';
import errorHandler from './middleware/errorHandler.js';
import { connectDatabase } from './config/database.js';
import { initializeRedis } from './config/redis.js';

// Routes
import authRoutes from './routes/auth.js';
import moradoresRoutes from './routes/moradores.js';
import comunicadosRoutes from './routes/comunicados.js';
import pagamentosRoutes from './routes/pagamentos.js';
import reservasRoutes from './routes/reservas.js';
import ticketsRoutes from './routes/tickets.js';
import votacoesRoutes from './routes/votacoes.js';
import assembleiaRoutes from './routes/assembleias.js';
import comissaoRoutes from './routes/comissao.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware de Segurança
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3001',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware de Parse
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Logging
app.use((req, res, next) => {
  logger.info({
    method: req.method,
    path: req.path,
    ip: req.ip,
  });
  next();
});

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/moradores', moradoresRoutes);
app.use('/api/comunicados', comunicadosRoutes);
app.use('/api/pagamentos', pagamentosRoutes);
app.use('/api/reservas', reservasRoutes);
app.use('/api/tickets', ticketsRoutes);
app.use('/api/votacoes', votacoesRoutes);
app.use('/api/assembleias', assembleiaRoutes);
app.use('/api/comissao', comissaoRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Error Handler
app.use(errorHandler);

// Inicialização
const startServer = async () => {
  try {
    await connectDatabase();
    logger.info('✓ Database conectado');

    await initializeRedis();
    logger.info('✓ Redis conectado');

    app.listen(PORT, () => {
      logger.info(`✓ Servidor rodando em porta ${PORT}`);
      logger.info(`✓ Ambiente: ${process.env.NODE_ENV}`);
    });
  } catch (error) {
    logger.error('Erro ao iniciar servidor:', error);
    process.exit(1);
  }
};

startServer();

export default app;
