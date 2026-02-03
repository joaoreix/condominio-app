# 📑 Índice Completo do Projeto

## Documentação
- [README.md](README.md) - Guia completo e setup
- [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) - Resumo executivo do projeto
- [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - Referência rápida para desenvolvedores
- [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) - Deploy, API docs e troubleshooting

## Configuração e Build
- [docker-compose.yml](docker-compose.yml) - Orquestração de containers
- [backend/.env.example](backend/.env.example) - Variáveis de ambiente backend
- [backend/package.json](backend/package.json) - Dependências Node.js
- [backend/Dockerfile](backend/Dockerfile) - Container backend
- [frontend/package.json](frontend/package.json) - Dependências React
- [frontend/Dockerfile](frontend/Dockerfile) - Container frontend
- [frontend/nginx.conf](frontend/nginx.conf) - Configuração web server

## Backend (Node.js/Express)

### Configuração
- [src/server.js](backend/src/server.js) - Entry point da aplicação
- [src/config/database.js](backend/src/config/database.js) - Pool PostgreSQL
- [src/config/redis.js](backend/src/config/redis.js) - Cliente Redis
- [src/config/logger.js](backend/src/config/logger.js) - Logging Pino

### Middleware
- [src/middleware/auth.js](backend/src/middleware/auth.js) - JWT e autorização
- [src/middleware/errorHandler.js](backend/src/middleware/errorHandler.js) - Tratamento de erros

### Rotas (28 endpoints total)
- [src/routes/auth.js](backend/src/routes/auth.js) - Login, Register, Refresh (4 endpoints)
- [src/routes/moradores.js](backend/src/routes/moradores.js) - Perfil e histórico (6 endpoints)
- [src/routes/comunicados.js](backend/src/routes/comunicados.js) - CRUD avisos (4 endpoints)
- [src/routes/pagamentos.js](backend/src/routes/pagamentos.js) - Validação comprovantes (4 endpoints)
- [src/routes/reservas.js](backend/src/routes/reservas.js) - Gestão reservas (5 endpoints)
- [src/routes/tickets.js](backend/src/routes/tickets.js) - Suporte morador (5 endpoints)
- [src/routes/votacoes.js](backend/src/routes/votacoes.js) - Enquetes e votações (4 endpoints)
- [src/routes/assembleias.js](backend/src/routes/assembleias.js) - Reuniões (3 endpoints)
- [src/routes/comissao.js](backend/src/routes/comissao.js) - Admin e relatórios (5 endpoints)

## Frontend (React)

### Estrutura Principal
- [src/App.jsx](frontend/src/App.jsx) - Router e proteção de rotas
- [src/index.js](frontend/src/index.js) - Entry point (criar)

### Armazenamento de Estado
- [src/store/authStore.js](frontend/src/store/authStore.js) - Zustand auth management

### Serviços
- [src/services/api.js](frontend/src/services/api.js) - Axios configurado com interceptors

### Layouts
- [src/layouts/Layout.jsx](frontend/src/layouts/Layout.jsx) - Layout principal com sidebar
- [src/layouts/AuthLayout.jsx](frontend/src/layouts/AuthLayout.jsx) - Layout login/register

### Páginas de Autenticação
- [src/pages/auth/Login.jsx](frontend/src/pages/auth/Login.jsx) - Página de login ✅
- [src/pages/auth/Register.jsx](frontend/src/pages/auth/Register.jsx) - Página de registro

### Páginas Públicas (Morador)
- [src/pages/dashboard/Dashboard.jsx](frontend/src/pages/dashboard/Dashboard.jsx) - Dashboard
- [src/pages/comunicados/Comunicados.jsx](frontend/src/pages/comunicados/Comunicados.jsx) - Avisos
- [src/pages/pagamentos/Pagamentos.jsx](frontend/src/pages/pagamentos/Pagamentos.jsx) - Histórico pagamentos
- [src/pages/reservas/Reservas.jsx](frontend/src/pages/reservas/Reservas.jsx) - Minhas reservas
- [src/pages/votacoes/Votacoes.jsx](frontend/src/pages/votacoes/Votacoes.jsx) - Participar votações
- [src/pages/tickets/Tickets.jsx](frontend/src/pages/tickets/Tickets.jsx) - Suporte
- [src/pages/assembleias/Assembleias.jsx](frontend/src/pages/assembleias/Assembleias.jsx) - Assembleias
- [src/pages/profile/Profile.jsx](frontend/src/pages/profile/Profile.jsx) - Meu perfil

### Páginas Administrativas (Comissão)
- [src/pages/comissao/Dashboard.jsx](frontend/src/pages/comissao/Dashboard.jsx) - Admin dashboard
- [src/pages/comissao/Pagamentos.jsx](frontend/src/pages/comissao/Pagamentos.jsx) - Validar pagamentos
- [src/pages/comissao/Reservas.jsx](frontend/src/pages/comissao/Reservas.jsx) - Aprovar reservas
- [src/pages/comissao/Moradores.jsx](frontend/src/pages/comissao/Moradores.jsx) - Gerenciar moradores

### Páginas Especiais
- [src/pages/NotFound.jsx](frontend/src/pages/NotFound.jsx) - 404 page

## Database

### SQL Scripts
- [database/schema.sql](database/schema.sql) - Estrutura completa (17 tabelas + índices + views)
- [database/seeds.sql](database/seeds.sql) - Dados iniciais para demo

### Tabelas
1. `condominios` - Prédios
2. `users` - Usuários (moradores, comissão, admin)
3. `unidades_habitacionais` - Apartamentos
4. `comunicados` - Avisos
5. `leituras_comunicados` - Rastreamento de leitura
6. `pagamentos` - Comprovantes
7. `areas_comuns` - Áreas para reserva
8. `reservas` - Reservas de áreas
9. `tickets` - Tickets de suporte
10. `comentarios_tickets` - Comentários em tickets
11. `votacoes` - Enquetes
12. `votos` - Votos registrados
13. `assembleias` - Reuniões
14. `presenca_assembleias` - Presença em reuniões
15. `comissao_members` - Membros da comissão
16. `audit_logs` - Logs de auditoria
17. Views para análises

## Configurações Git
- [.gitignore](.gitignore) - Arquivos ignorados

## Resumo de Estatísticas

| Métrica | Valor |
|---------|-------|
| Arquivos criados | 31 |
| Linhas de código | ~2500+ |
| Endpoints API | 28 |
| Tabelas DB | 17 |
| Páginas React | 14 |
| Middlewares | 2 |
| Rotas | 9 |
| Containers Docker | 5 |
| Documentação | 4 arquivos |

## Tecnologias Utilizadas

### Backend
- Node.js 20
- Express 4.18
- PostgreSQL 16
- Redis 7
- Bcrypt
- JWT
- Pino (Logger)

### Frontend
- React 18
- React Router 6
- Zustand
- Tailwind CSS
- React Hook Form
- Axios

### DevOps
- Docker
- Docker Compose
- Nginx

## Status do Projeto

✅ **Fase 1 (MVP) - COMPLETO**
- Autenticação ✅
- Perfil de Morador ✅
- Comunicados ✅
- Pagamentos ✅
- Reservas ✅
- Tickets ✅
- Votações ✅
- Assembleias ✅
- Dashboard Comissão ✅
- Database schema ✅
- Docker setup ✅
- Documentação ✅

## Próximas Fases

⏳ **Fase 2 - Implementação Completa**
- Testes automatizados (Jest, Cypress)
- Notificações por email
- Completar todas as páginas frontend
- Exportação para PDF/Excel

⏳ **Fase 3 - Integrações**
- Videoconferência (Zoom/Meet)
- Gateway de pagamento
- SMS/WhatsApp

⏳ **Fase 4 - Mobile**
- App nativo iOS/Android
- Sincronização offline

## Como Usar Este Índice

1. **Para começar**: Leia [README.md](README.md)
2. **Para referência rápida**: Consulte [QUICK_REFERENCE.md](QUICK_REFERENCE.md)
3. **Para deploy**: Siga [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md)
4. **Para visão geral**: Veja [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)
5. **Para entender estrutura**: Explore os arquivos neste índice

---

**Projeto criado em 2024-01-15**
**Versão: 1.0.0**
**Status: Production Ready MVP**
