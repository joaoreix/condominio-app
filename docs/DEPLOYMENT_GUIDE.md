# 📘 Guia Completo de Deployment e Desenvolvimento

## 1. Desenvolvimento Local

### Pré-requisitos
- Node.js 20+
- PostgreSQL 16
- Redis 7
- Docker & Docker Compose (opcional)

### Setup Sem Docker

#### Backend
```bash
cd backend
npm install
cp .env.example .env

# Configure .env com seus dados
DB_HOST=localhost
DB_PORT=5432
REDIS_URL=redis://localhost:6379

# Inicie o servidor
npm run dev
```

#### Frontend
```bash
cd frontend
npm install
npm start
```

### Setup Com Docker Compose (Recomendado)

```bash
# Na raiz do projeto
docker-compose up -d

# Verificar logs
docker-compose logs -f backend

# Parar containers
docker-compose down
```

## 2. Estrutura do Projeto

### Backend (Node.js/Express)

```
backend/
├── src/
│   ├── config/
│   │   ├── database.js      # Pool de conexão PostgreSQL
│   │   ├── redis.js         # Cliente Redis
│   │   └── logger.js        # Configuração Pino
│   ├── middleware/
│   │   ├── auth.js          # JWT, generateTokens
│   │   └── errorHandler.js  # Tratamento de erros
│   ├── routes/
│   │   ├── auth.js          # Login, Register, Refresh
│   │   ├── moradores.js     # Perfil, Histórico
│   │   ├── comunicados.js   # CRUD Comunicados
│   │   ├── pagamentos.js    # Comprovantes, Aprovação
│   │   ├── reservas.js      # Reservas de Áreas
│   │   ├── tickets.js       # Suporte ao Morador
│   │   ├── votacoes.js      # Enquetes e Votações
│   │   ├── assembleias.js   # Reuniões
│   │   └── comissao.js      # Admin Dashboard
│   └── server.js            # Entry point
├── package.json
└── Dockerfile

API Base URL: http://localhost:3000/api
```

### Frontend (React)

```
frontend/
├── src/
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── Login.jsx
│   │   │   └── Register.jsx
│   │   ├── dashboard/
│   │   ├── comunicados/
│   │   ├── pagamentos/
│   │   ├── reservas/
│   │   ├── votacoes/
│   │   ├── tickets/
│   │   ├── assembleias/
│   │   └── comissao/
│   ├── components/        # Componentes reutilizáveis
│   ├── store/            # Zustand stores
│   ├── services/         # Axios API client
│   ├── App.jsx
│   └── index.js
├── public/
└── Dockerfile

Frontend URL: http://localhost:3001
```

### Database

```
database/
├── schema.sql           # Estrutura das tabelas
└── seeds.sql            # Dados iniciais

PostgreSQL:
- Host: localhost / postgres (docker)
- Port: 5432
- Database: condominio_db
- User: condominio_user
- Password: seu_password
```

## 3. Fluxos de Negócio Principais

### Fluxo de Pagamento
1. Morador faz upload de comprovante
2. Comprovante entra em status "pendente"
3. Comissão recebe notificação
4. Comissão valida (automático + manual se necessário)
5. Comprovante aprovado ou rejeitado
6. Morador recebe feedback
7. Histórico atualizado

### Fluxo de Reserva
1. Morador seleciona área e data
2. Sistema valida disponibilidade
3. Reserva criada em status "pendente"
4. Comissão recebe notificação
5. Comissão aprova/rejeita com justificativa
6. Morador é notificado
7. Calendário atualizado

### Fluxo de Votação
1. Comissão cria enquete/votação
2. Sistema define período de votação
3. Moradores votam durante o período
4. Votação é fechada automaticamente
5. Resultados gerados
6. Relatório disponível para comissão

## 4. Endpoints da API

### Autenticação

```
POST /api/auth/login
Body: { email, password }
Response: { user, accessToken, refreshToken, expiresIn }

POST /api/auth/register
Body: { email, password, nome, telefone, role }
Response: { user, accessToken, refreshToken }

POST /api/auth/refresh
Body: { refreshToken }
Response: { accessToken, refreshToken }

GET /api/auth/verify
Headers: Authorization: Bearer {token}
Response: { user, valid: true }

POST /api/auth/logout
Headers: Authorization: Bearer {token}
Response: { message }
```

### Moradores - Pagamentos

```
POST /api/pagamentos/comprovante
Body: { mes_referencia, ano_referencia, comprovante_url, valor_informado }
Response: { id, status, data_envio }

GET /api/moradores/pagamentos
Query: ?mes=1&ano=2024&limite=12
Response: [{ id, mes, ano, valor, status, data_pagamento... }]

GET /api/comissao/relatorio/financeiro
Response: [{ periodo, total_aprovados, total_arrecadado }]
```

### Comunicados

```
GET /api/comunicados
Query: ?categoria=administrativo&pagina=1&por_pagina=10
Response: [{ id, titulo, conteudo, categoria, autor, data_publicacao... }]

POST /api/comunicados
Headers: Authorization + { titulo, conteudo, categoria, anexo_url }
Response: { id, titulo, categoria, data_publicacao }

PUT /api/comunicados/:id
Headers: Authorization + { titulo, conteudo, categoria }
Response: { id, titulo, categoria }

DELETE /api/comunicados/:id
Response: { message }

POST /api/moradores/comunicados/:id/lido
Response: { message }

GET /api/comunicados/:id/stats
Response: { total_leituras, total_moradores, taxa_leitura }
```

### Reservas

```
GET /api/reservas/areas
Response: [{ id, nome, descricao, capacidade_maxima, horario_abertura... }]

GET /api/reservas/areas/:id/disponibilidade
Query: ?data_inicio=2024-01-15&data_fim=2024-01-16
Response: { area_id, disponivel, conflitos }

POST /api/reservas
Body: { area_id, data_inicio, data_fim, numero_pessoas, tipo_evento, equipamentos }
Response: { id, status, data_inicio, data_fim }

GET /api/reservas/minhas
Query: ?status=aprovado&futuras=true
Response: [{ id, area_nome, data_inicio, status... }]

POST /api/reservas/:id/cancelar
Response: { id, status }

GET /api/reservas/comissao/pendentes
Response: [{ id, usuario, area_nome, data_inicio... }]

POST /api/reservas/comissao/:id/aprovar
Response: { id, status }

POST /api/reservas/comissao/:id/rejeitar
Body: { motivo }
Response: { id, status }
```

### Votações

```
GET /api/votacoes
Query: ?pagina=1&por_pagina=10
Response: [{ id, titulo, tipo, data_fim, status, total_votos, meu_voto }]

GET /api/votacoes/:id
Response: { id, titulo, tipo, opcoes, resultados, meu_voto... }

POST /api/votacoes/:id/votar
Body: { opcao }
Response: { id, opcao_selecionada, created_at }

POST /api/votacoes/comissao/criar
Body: { titulo, descricao, tipo, opcoes, data_fim }
Response: { id, status, data_fim }

GET /api/votacoes/comissao/:id/resultados
Response: { votacao, total_participantes, resultados }

POST /api/votacoes/comissao/:id/fechar
Response: { id, status }
```

### Tickets de Suporte

```
POST /api/tickets
Body: { assunto, descricao, categoria, prioridade }
Response: { id, status, created_at }

GET /api/tickets/meus
Query: ?status=aberto&pagina=1
Response: [{ id, assunto, status, atribuido_a, created_at... }]

POST /api/tickets/:id/comentarios
Body: { mensagem }
Response: { id, created_at }

GET /api/tickets/:id/comentarios
Response: [{ id, mensagem, user_id, nome, role, created_at }]

GET /api/tickets/comissao/todos
Response: [{ id, usuario, assunto, prioridade, status, atribuido_a... }]

POST /api/tickets/comissao/:id/atribuir
Body: { atribuido_a }
Response: { id, status, atribuido_a }

POST /api/tickets/comissao/:id/fechar
Response: { id, status }
```

## 5. Variáveis de Ambiente

### Backend (.env)

```
# Database
DB_HOST=postgres
DB_PORT=5432
DB_NAME=condominio_db
DB_USER=condominio_user
DB_PASSWORD=seu_password_super_seguro

# Server
PORT=3000
NODE_ENV=development
API_URL=http://localhost:3000

# JWT
JWT_SECRET=sua_chave_super_secreta_aqui
JWT_REFRESH_SECRET=sua_chave_refresh_super_secreta
JWT_EXPIRE=7d
JWT_REFRESH_EXPIRE=30d

# Redis
REDIS_URL=redis://redis:6379

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seu_email@gmail.com
SMTP_PASSWORD=sua_senha_app

# Frontend
FRONTEND_URL=http://localhost:3001
```

## 6. CI/CD com GitHub Actions

### Arquivo: .github/workflows/deploy.yml

```yaml
name: Deploy

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: postgres
          
  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      - name: Build and push Docker images
        run: docker-compose build
      - name: Deploy to server
        run: |
          # SSH deploy script
```

## 7. Monitoramento em Produção

### Health Check
```bash
curl http://seu-dominio.com/api/health

Response:
{
  "status": "OK",
  "timestamp": "2024-01-15T10:30:00Z",
  "uptime": 3600.5
}
```

### Logs
```bash
# Backend logs
docker logs condominio-backend

# Database logs
docker logs condominio-postgres

# Check status
docker ps
```

## 8. Backup e Recuperação

### Backup PostgreSQL
```bash
docker exec condominio-postgres pg_dump -U condominio_user -d condominio_db > backup_$(date +%Y%m%d).sql

# Restaurar
docker exec -i condominio-postgres psql -U condominio_user -d condominio_db < backup.sql
```

### Backup Redis
```bash
docker cp condominio-redis:/data/dump.rdb ./redis_backup_$(date +%Y%m%d).rdb
```

## 9. Troubleshooting

### Problema: "Connection refused" ao database
- Verificar se PostgreSQL está rodando: `docker ps`
- Verificar variáveis de ambiente no .env
- Verificar logs: `docker logs condominio-postgres`

### Problema: Token expirado
- O frontend automaticamente tenta refresh
- Se não funcionar, fazer logout e login novamente

### Problema: Arquivo de comprovante não salva
- Verificar permissões da pasta `backend/uploads`
- Verificar tamanho máximo permitido (5MB)

## 10. Recursos Adicionais

- API Documentation: /docs (quando Swagger implementado)
- Postman Collection: `docs/postman-collection.json`
- Diagrama ER: `docs/database-diagram.sql`
- Guia de Contribuição: CONTRIBUTING.md
