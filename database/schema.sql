-- Create Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Condominios Table
CREATE TABLE condominios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome VARCHAR(255) NOT NULL UNIQUE,
  cnpj VARCHAR(18) UNIQUE,
  endereco TEXT,
  valor_mensalidade DECIMAL(10, 2) NOT NULL DEFAULT 0,
  data_vencimento_padrao INT DEFAULT 10,
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Users Table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  condominio_id UUID REFERENCES condominios(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  nome VARCHAR(255) NOT NULL,
  telefone VARCHAR(20),
  role VARCHAR(50) NOT NULL CHECK (role IN ('morador', 'comissao', 'admin')),
  ativo BOOLEAN DEFAULT true,
  ultimo_acesso TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Units Table
CREATE TABLE unidades_habitacionais (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  condominio_id UUID REFERENCES condominios(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  numero_unidade VARCHAR(50) NOT NULL,
  bloco VARCHAR(50),
  metragem DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(condominio_id, numero_unidade)
);

-- Announcements Table
CREATE TABLE comunicados (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  condominio_id UUID REFERENCES condominios(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  titulo VARCHAR(255) NOT NULL,
  conteudo TEXT NOT NULL,
  categoria VARCHAR(50) CHECK (categoria IN ('administrativo', 'manutencao', 'seguranca', 'eventos')),
  anexo_url TEXT,
  ativo BOOLEAN DEFAULT true,
  data_publicacao TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Announcement Reads Table
CREATE TABLE leituras_comunicados (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  comunicado_id UUID REFERENCES comunicados(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  data_leitura TIMESTAMP DEFAULT NOW(),
  UNIQUE(comunicado_id, user_id)
);

-- Payments Table
CREATE TABLE pagamentos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  mes_referencia INT NOT NULL,
  ano_referencia INT NOT NULL,
  valor_informado DECIMAL(10, 2),
  valor_aprovado DECIMAL(10, 2),
  comprovante_url TEXT NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'rejeitado')),
  motivo_rejeicao TEXT,
  data_envio TIMESTAMP,
  data_aprovacao TIMESTAMP,
  data_rejeicao TIMESTAMP,
  aprovado_por UUID REFERENCES users(id),
  rejeitado_por UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, mes_referencia, ano_referencia)
);

-- Common Areas Table
CREATE TABLE areas_comuns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  condominio_id UUID REFERENCES condominios(id) ON DELETE CASCADE,
  nome VARCHAR(255) NOT NULL,
  descricao TEXT,
  capacidade_maxima INT NOT NULL,
  horario_abertura TIME DEFAULT '06:00',
  horario_fechamento TIME DEFAULT '22:00',
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Reservations Table
CREATE TABLE reservas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  area_id UUID REFERENCES areas_comuns(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  data_inicio TIMESTAMP NOT NULL,
  data_fim TIMESTAMP NOT NULL,
  numero_pessoas INT NOT NULL,
  tipo_evento VARCHAR(100),
  equipamentos JSONB DEFAULT '[]',
  status VARCHAR(50) NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'rejeitada', 'cancelada')),
  motivo_rejeicao TEXT,
  data_cancelamento TIMESTAMP,
  aprovado_por UUID REFERENCES users(id),
  rejeitado_por UUID REFERENCES users(id),
  data_aprovacao TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Tickets Table
CREATE TABLE tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  assunto VARCHAR(255) NOT NULL,
  descricao TEXT NOT NULL,
  categoria VARCHAR(50) CHECK (categoria IN ('financeiro', 'reserva', 'manutencao', 'outro')),
  prioridade VARCHAR(50) DEFAULT 'media' CHECK (prioridade IN ('baixa', 'media', 'alta')),
  status VARCHAR(50) NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto', 'em_atendimento', 'resolvido', 'fechado')),
  atribuido_a UUID REFERENCES users(id) ON DELETE SET NULL,
  data_fechamento TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Ticket Comments Table
CREATE TABLE comentarios_tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id UUID REFERENCES tickets(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  mensagem TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Surveys/Votações Table
CREATE TABLE votacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  condominio_id UUID REFERENCES condominios(id) ON DELETE CASCADE,
  criado_por UUID REFERENCES users(id) ON DELETE CASCADE,
  titulo VARCHAR(255) NOT NULL,
  descricao TEXT,
  tipo VARCHAR(50) CHECK (tipo IN ('simples', 'multipla', 'ranking')),
  opcoes JSONB NOT NULL,
  data_inicio TIMESTAMP DEFAULT NOW(),
  data_fim TIMESTAMP NOT NULL,
  status VARCHAR(50) DEFAULT 'aberta' CHECK (status IN ('aberta', 'fechada')),
  data_fechamento TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Votes Table
CREATE TABLE votos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  votacao_id UUID REFERENCES votacoes(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  opcao_selecionada VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(votacao_id, user_id)
);

-- Assemblies Table
CREATE TABLE assembleias (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  condominio_id UUID REFERENCES condominios(id) ON DELETE CASCADE,
  criado_por UUID REFERENCES users(id) ON DELETE CASCADE,
  titulo VARCHAR(255) NOT NULL,
  descricao TEXT,
  data DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  duracao_minutos INT,
  pauta JSONB,
  link_videoconferencia TEXT,
  status VARCHAR(50) DEFAULT 'agendada' CHECK (status IN ('agendada', 'em_andamento', 'finalizada', 'cancelada')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Assembly Attendance Table
CREATE TABLE presenca_assembleias (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assembleia_id UUID REFERENCES assembleias(id) ON DELETE CASCADE,
  moradores_presentes JSONB,
  registrado_por UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(assembleia_id)
);

-- Commission Members Table
CREATE TABLE comissao_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  condominio_id UUID REFERENCES condominios(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  cargo VARCHAR(100),
  data_inicio DATE DEFAULT NOW(),
  data_fim DATE,
  ativo BOOLEAN DEFAULT true,
  UNIQUE(condominio_id, user_id)
);

-- Audit Log Table
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  acao VARCHAR(255) NOT NULL,
  tabela VARCHAR(100),
  registro_id VARCHAR(255),
  dados_anteriores JSONB,
  dados_novos JSONB,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create Indexes
CREATE INDEX idx_users_condominio ON users(condominio_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_comunicados_condominio ON comunicados(condominio_id);
CREATE INDEX idx_comunicados_data ON comunicados(data_publicacao DESC);
CREATE INDEX idx_pagamentos_user ON pagamentos(user_id);
CREATE INDEX idx_pagamentos_status ON pagamentos(status);
CREATE INDEX idx_pagamentos_mes_ano ON pagamentos(mes_referencia, ano_referencia);
CREATE INDEX idx_reservas_area ON reservas(area_id);
CREATE INDEX idx_reservas_user ON reservas(user_id);
CREATE INDEX idx_reservas_status ON reservas(status);
CREATE INDEX idx_reservas_data ON reservas(data_inicio, data_fim);
CREATE INDEX idx_tickets_user ON tickets(user_id);
CREATE INDEX idx_tickets_status ON tickets(status);
CREATE INDEX idx_votacoes_condominio ON votacoes(condominio_id);
CREATE INDEX idx_votacoes_status ON votacoes(status);
CREATE INDEX idx_votos_votacao ON votos(votacao_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

-- Create Views
CREATE VIEW moradores_inadimplentes AS
SELECT u.id, u.nome, u.email, u.telefone, COUNT(*) as total_rejeitados
FROM users u
JOIN pagamentos p ON p.user_id = u.id
WHERE p.status = 'rejeitado'
GROUP BY u.id, u.nome, u.email, u.telefone
HAVING COUNT(*) >= 3;

CREATE VIEW pagamentos_pendentes_por_condominio AS
SELECT c.id, c.nome, COUNT(*) as total_pendentes
FROM condominios c
LEFT JOIN users u ON u.condominio_id = c.id
LEFT JOIN pagamentos p ON p.user_id = u.id AND p.status = 'pendente'
WHERE p.id IS NOT NULL
GROUP BY c.id, c.nome;
