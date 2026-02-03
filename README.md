# Sistema de Gestão de Condomínio 🏢

Uma plataforma web moderna e completa para gerenciar condominios, facilitando a comunicação entre moradores e comissão administrativa.

## 📋 Características

### Para Moradores 🏠
- ✅ Visualizar e enviar comprovantes de pagamento
- ✅ Reservar áreas comuns (festas, eventos)
- ✅ Receber comunicados da administração
- ✅ Participar de votações e enquetes
- ✅ Abrir tickets de suporte
- ✅ Participar de assembleias remotas
- ✅ Gerenciar perfil pessoal

### Para Comissão/Admin 👔
- ✅ Dashboard com métricas importantes
- ✅ Aprovar/Rejeitar comprovantes de pagamento
- ✅ Gerenciar reservas de áreas comuns
- ✅ Publicar comunicados para moradores
- ✅ Criar votações e enquetes
- ✅ Gerenciar tickets de suporte
- ✅ Organizar assembleias remotas
- ✅ Gerar relatórios financeiros
- ✅ Identificar inadimplentes

## 🚀 Quick Start

### Requisitos
- Docker e Docker Compose
- Git

### Instalação

1. **Clone o repositório**
```bash
git clone https://github.com/seu-usuario/condominio-app.git
cd condominio-app
```

2. **Configure as variáveis de ambiente**
```bash
cp backend/.env.example backend/.env
```

3. **Inicie os containers**
```bash
docker-compose up -d
```

4. **Acesse a aplicação**
- Frontend: http://localhost:3001
- Backend API: http://localhost:3000/api
- pgAdmin: http://localhost:5050 (admin@example.com / admin)

### Dados de Demo
Após iniciar, você pode usar estas credenciais:

| Tipo | Email | Senha |
|------|-------|-------|
| Morador | morador@example.com | password123 |
| Comissão | comissao@example.com | password123 |
| Admin | admin@example.com | password123 |

## 🏗️ Arquitetura

```
condominio-app/
├── backend/                 # Node.js/Express API
│   ├── src/
│   │   ├── config/         # Configurações (DB, Redis, Logger)
│   │   ├── middleware/     # Autenticação, erro handler
│   │   ├── routes/         # Rotas da API
│   │   └── server.js       # Entry point
│   ├── package.json
│   └── Dockerfile
├── frontend/               # React SPA
│   ├── src/
│   │   ├── pages/         # Páginas da aplicação
│   │   ├── components/    # Componentes reutilizáveis
│   │   ├── store/         # Zustand stores
│   │   ├── services/      # API client
│   │   └── App.jsx
│   ├── package.json
│   └── Dockerfile
├── database/              # Scripts SQL
│   ├── schema.sql        # Estrutura do BD
│   └── seeds.sql         # Dados iniciais
├── docker-compose.yml    # Orquestração de containers
└── docs/                 # Documentação

```

## 📚 Documentação da API

### Autenticação
```bash
POST /api/auth/login
{
  "email": "usuario@example.com",
  "password": "senha123"
}

Resposta:
{
  "user": { id, email, nome, role },
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "expiresIn": "7d"
}
```

### Headers Obrigatórios
```
Authorization: Bearer {accessToken}
Content-Type: application/json
```

### Endpoints Principais

#### Moradores
- `GET /api/moradores/profile` - Perfil do usuário
- `PUT /api/moradores/profile` - Atualizar perfil
- `GET /api/moradores/pagamentos` - Histórico de pagamentos
- `POST /api/pagamentos/comprovante` - Enviar comprovante
- `GET /api/comunicados` - Listar comunicados
- `GET /api/reservas/areas` - Listar áreas disponíveis
- `POST /api/reservas` - Criar reserva
- `GET /api/votacoes` - Listar votações ativas
- `POST /api/votacoes/:id/votar` - Votar
- `POST /api/tickets` - Criar ticket de suporte

#### Comissão
- `GET /api/comissao/dashboard` - Dashboard
- `GET /api/pagamentos/pendentes` - Pagamentos aguardando aprovação
- `POST /api/pagamentos/:id/aprovar` - Aprovar pagamento
- `POST /api/pagamentos/:id/rejeitar` - Rejeitar pagamento
- `GET /api/comissao/moradores` - Lista de moradores
- `GET /api/reservas/comissao/pendentes` - Reservas pendentes
- `POST /api/reservas/comissao/:id/aprovar` - Aprovar reserva
- `POST /api/votacoes/comissao/criar` - Criar votação
- `GET /api/comissao/relatorio/financeiro` - Relatório financeiro
- `GET /api/comissao/relatorio/inadimplentes` - Lista de inadimplentes

## 🔐 Segurança

- ✅ Autenticação com JWT
- ✅ Proteção contra SQL Injection
- ✅ Validação de entrada em todos os endpoints
- ✅ HTTPS obrigatório em produção
- ✅ Rate limiting
- ✅ Logs de auditoria
- ✅ Isolamento de dados por tenant
- ✅ Criptografia de senhas com bcrypt

## 🗄️ Database

### PostgreSQL
- Versão: 16
- Host: postgres (docker-compose)
- Usuário: condominio_user
- Banco: condominio_db

### Tabelas Principais
- `users` - Usuários do sistema
- `condominios` - Informações dos condominios
- `unidades_habitacionais` - Apartamentos/casas
- `pagamentos` - Comprovantes de pagamento
- `comunicados` - Avisos da administração
- `reservas` - Reservas de áreas comuns
- `areas_comuns` - Áreas disponíveis
- `tickets` - Suporte ao morador
- `votacoes` - Enquetes e votações
- `votos` - Registros de votação
- `assembleias` - Reuniões condominiais
- `audit_logs` - Histórico de ações

## 🚀 Deploy

### Produção com Docker

1. **Build das imagens**
```bash
docker-compose -f docker-compose.yml build
```

2. **Deploy**
```bash
docker-compose -f docker-compose.yml up -d
```

3. **Backup do database**
```bash
docker exec condominio-postgres pg_dump -U condominio_user -d condominio_db > backup.sql
```

### Variáveis de Ambiente (Produção)

```
NODE_ENV=production
DB_HOST=seu-postgres-host
DB_PASSWORD=senha-segura
JWT_SECRET=chave-super-secreta-aqui
REDIS_URL=redis://seu-redis-host:6379
SMTP_HOST=seu-servidor-smtp
SMTP_PASSWORD=sua-senha-smtp
```

## 📈 Performance

- Carregamento de páginas: < 2 segundos
- Suporte para 500+ usuários simultâneos
- Cache com Redis
- Índices otimizados no PostgreSQL
- Compressão Gzip habilitada
- CDN pronto para imagens

## 🧪 Testes

### Backend
```bash
cd backend
npm test
```

### Frontend
```bash
cd frontend
npm test
```

## 📊 Monitoramento

- Logs centralizados com Pino
- Health checks automáticos
- Métricas de performance
- Alertas de erro

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Roadmap

- [ ] Integração com plataforma de videoconferência (Zoom)
- [ ] Notificações push mobile
- [ ] Aplicativo nativo iOS/Android
- [ ] Integração com gateway de pagamento
- [ ] Importação em lote de moradores
- [ ] Suporte multilíngue
- [ ] Dark mode
- [ ] Relatórios em PDF/Excel

## ⚖️ Licença

Este projeto está sob licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 📧 Suporte

Para suporte, envie um email para suporte@condominio.com ou abra uma issue no GitHub.

## 👥 Autores

- **Seu Nome** - Desenvolvimento Full Stack
- **Seu Email** - seu@email.com

---

Desenvolvido com ❤️ para melhorar a gestão condominial
