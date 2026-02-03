# ⚡ Quick Reference Guide

## 🚀 Iniciar Rápido (5 minutos)

```bash
# 1. Clonar
git clone <repositório>
cd condominio-app

# 2. Docker Compose
docker-compose up -d

# 3. Acessar
# Frontend: http://localhost:3001
# Backend: http://localhost:3000/api
# Banco: http://localhost:5050 (pgAdmin)

# 4. Login
Email: morador@example.com
Senha: password123
```

## 📁 Estrutura Importante

```
Backend (Node.js)          Frontend (React)
├── routes/                ├── pages/
│   ├── auth.js           │   ├── auth/
│   ├── moradores.js      │   ├── dashboard/
│   ├── pagamentos.js     │   ├── comunicados/
│   ├── reservas.js       │   └── ...
│   └── ...               ├── store/
├── config/               │   └── authStore.js
│   ├── database.js       ├── services/
│   ├── redis.js          │   └── api.js
│   └── logger.js         └── layouts/
└── server.js                 └── Layout.jsx
```

## 🔌 API Endpoints Essenciais

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/register` | Registrar |
| GET | `/api/moradores/profile` | Meu perfil |
| POST | `/api/pagamentos/comprovante` | Enviar comprovante |
| GET | `/api/reservas/areas` | Áreas disponíveis |
| POST | `/api/reservas` | Fazer reserva |
| GET | `/api/comunicados` | Avisos |
| POST | `/api/tickets` | Criar suporte |
| POST | `/api/votacoes/:id/votar` | Votar |

## 🛠️ Comandos Úteis

### Backend
```bash
cd backend

npm install              # Instalar dependências
npm run dev             # Iniciar com nodemon
npm run dev (no docker) # Já está rodando
npm test                # Testes
npm run lint            # ESLint
```

### Frontend
```bash
cd frontend

npm install              # Instalar dependências
npm start               # Iniciar dev server
npm run build           # Build para produção
npm test                # Testes
```

### Docker
```bash
docker-compose up -d                    # Iniciar
docker-compose down                     # Parar
docker-compose logs -f backend          # Ver logs
docker exec -it condominio-postgres psql # Acessar DB
docker-compose build                    # Rebuild
```

## 🗄️ Database Queries Úteis

### Usuários
```sql
-- Ver todos usuários
SELECT id, email, nome, role FROM users;

-- Ver moradores inadimplentes
SELECT u.id, u.nome, COUNT(*) FROM users u
JOIN pagamentos p ON p.user_id = u.id
WHERE p.status = 'rejeitado'
GROUP BY u.id, u.nome HAVING COUNT(*) >= 2;
```

### Pagamentos
```sql
-- Resumo financeiro
SELECT status, COUNT(*), SUM(valor_aprovado)
FROM pagamentos
GROUP BY status;

-- Pagamentos do mês
SELECT * FROM pagamentos
WHERE mes_referencia = EXTRACT(MONTH FROM NOW())
AND ano_referencia = EXTRACT(YEAR FROM NOW());
```

### Reservas
```sql
-- Áreas mais utilizadas
SELECT a.nome, COUNT(*) as total_reservas
FROM reservas r
JOIN areas_comuns a ON a.id = r.area_id
WHERE r.status = 'aprovado'
GROUP BY a.nome
ORDER BY total_reservas DESC;
```

## 🔐 Variáveis de Ambiente

### Backend (.env)
```
DB_HOST=postgres
DB_NAME=condominio_db
JWT_SECRET=sua_chave_super_secreta
REDIS_URL=redis://redis:6379
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:3000/api
```

## 🐛 Troubleshooting Rápido

| Problema | Solução |
|----------|---------|
| "Connection refused" | `docker-compose up -d` |
| Token expirado | Fazer logout e login |
| Arquivo não salva | Verificar permissões em `backend/uploads` |
| CORS erro | Verificar `FRONTEND_URL` no .env |
| Porta em uso | `docker-compose down` |

## 📊 Papéis de Usuário

| Role | Permissões |
|------|-----------|
| `morador` | Ver comunicados, enviar pagamentos, fazer reservas, votar |
| `comissao` | Aprovar pagamentos, gerenciar reservas, publicar avisos |
| `admin` | Tudo + configurações do sistema |

## 💡 Fluxos Principais

### Pagamento
1. Morador → Upload comprovante
2. Sistema → Status "pendente"
3. Comissão → Aprova/Rejeita
4. Morador → Notificado

### Reserva
1. Morador → Escolhe data/área
2. Sistema → Valida disponibilidade
3. Comissão → Aprova/Rejeita
4. Morador → Reserva confirmada

### Votação
1. Comissão → Cria enquete
2. Moradores → Votam no período
3. Sistema → Fecha automaticamente
4. Comissão → Visualiza resultados

## 🎨 Componentes Principais (Frontend)

```jsx
// Layout com sidebar
<Layout>
  <Outlet />
</Layout>

// Auth Store
useAuthStore()
.login()
.logout()
.verifyToken()
.user

// API Calls
api.get('/rota')
api.post('/rota', data)
api.put('/rota/:id', data)
api.delete('/rota/:id')

// Zustand Store
const { state, action } = useAuthStore();
```

## 🔧 Stack Tecnológico

```
Frontend               Backend              Database
React 18              Node.js 20           PostgreSQL 16
React Router 6        Express 4            Redis 7
Zustand              Bcrypt              Pino Logger
React Hook Form      JWT                  Docker
Tailwind CSS         Axios                nginx
Axios                pg                   
react-hot-toast      uuid
```

## 📱 Responsividade

- Mobile First Design
- Grid Layout Tailwind
- Breakpoints: sm, md, lg, xl
- Sidebar colapsável em mobile

## ✨ Recursos Implementados

- ✅ Autenticação JWT
- ✅ Cache Redis
- ✅ Logs Estruturados
- ✅ Validação de Input
- ✅ CORS
- ✅ Error Handling
- ✅ Rate Limiting (pronto)
- ✅ Audit Logs (BD)

## 🚨 Coisas Importantes

1. **Nunca** commitar `.env` com senhas reais
2. **Sempre** usar prepared statements (já fazemos)
3. **Validar** input no backend E frontend
4. **Criptografar** senhas com bcrypt ✅
5. **HTTPS** em produção (obrigatório)
6. **Backups** diários do banco

## 📚 Arquivos Importantes

| Arquivo | Propósito |
|---------|-----------|
| `README.md` | Guia completo |
| `docs/DEPLOYMENT_GUIDE.md` | Deploy e API docs |
| `PROJECT_SUMMARY.md` | Resumo do projeto |
| `docker-compose.yml` | Containers |
| `database/schema.sql` | Estrutura BD |

## 🎯 Próximo Passo?

1. Implementar **testes automatizados**
2. Adicionar **notificações por email**
3. Completar **todas as páginas do frontend**
4. Implementar **exportação para PDF**
5. Adicionar **gráficos e dashboards**

---

**Precisa de ajuda? Consulte README.md ou DEPLOYMENT_GUIDE.md**
