-- Insert Demo Condominio
INSERT INTO condominios (id, nome, cnpj, endereco, valor_mensalidade, data_vencimento_padrao) 
VALUES ('550e8400-e29b-41d4-a716-446655440001'::uuid, 'Edifício Exemplo', '12.345.678/0001-99', 'Rua das Flores, 123, São Paulo', 500.00, 10)
ON CONFLICT DO NOTHING;

-- Insert Demo Users
INSERT INTO users (id, condominio_id, email, password, nome, telefone, role, ativo) 
VALUES (
  '550e8400-e29b-41d4-a716-446655440002'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'morador@example.com',
  '$2b$10$YourHashedPasswordHere', -- password123 hashed
  'João da Silva',
  '11999999999',
  'morador',
  true
),
(
  '550e8400-e29b-41d4-a716-446655440003'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'comissao@example.com',
  '$2b$10$YourHashedPasswordHere', -- password123 hashed
  'Maria Santos',
  '11988888888',
  'comissao',
  true
),
(
  '550e8400-e29b-41d4-a716-446655440004'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'admin@example.com',
  '$2b$10$YourHashedPasswordHere', -- password123 hashed
  'Admin Sistema',
  '11987654321',
  'admin',
  true
)
ON CONFLICT (email) DO NOTHING;

-- Insert Demo Units
INSERT INTO unidades_habitacionais (id, condominio_id, user_id, numero_unidade, bloco, metragem)
VALUES 
(
  '550e8400-e29b-41d4-a716-446655440005'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  '550e8400-e29b-41d4-a716-446655440002'::uuid,
  '101',
  'A',
  85.50
),
(
  '550e8400-e29b-41d4-a716-446655440006'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  NULL,
  '102',
  'A',
  85.50
),
(
  '550e8400-e29b-41d4-a716-446655440007'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  NULL,
  '201',
  'B',
  90.00
)
ON CONFLICT DO NOTHING;

-- Insert Demo Common Areas
INSERT INTO areas_comuns (id, condominio_id, nome, descricao, capacidade_maxima, horario_abertura, horario_fechamento, ativo)
VALUES 
(
  '550e8400-e29b-41d4-a716-446655440008'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'Sala de Festas',
  'Sala climatizada para eventos e confraternizações',
  150,
  '06:00',
  '22:00',
  true
),
(
  '550e8400-e29b-41d4-a716-446655440009'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'Piscina',
  'Piscina olímpica aquecida',
  100,
  '06:00',
  '19:00',
  true
),
(
  '550e8400-e29b-41d4-a716-446655440010'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'Academia',
  'Academia com equipamentos modernos',
  50,
  '06:00',
  '21:00',
  true
),
(
  '550e8400-e29b-41d4-a716-446655440011'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'Salão de Jogos',
  'Área com jogos de mesa e diversão',
  30,
  '14:00',
  '22:00',
  true
)
ON CONFLICT DO NOTHING;

-- Insert Demo Announcements
INSERT INTO comunicados (id, condominio_id, user_id, titulo, conteudo, categoria, ativo)
VALUES 
(
  '550e8400-e29b-41d4-a716-446655440012'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  '550e8400-e29b-41d4-a716-446655440003'::uuid,
  'Manutenção no Prédio',
  'Informamos que será realizada manutenção geral do prédio na próxima semana. Por favor, encostem veículos na rua durante os horários de trabalho.',
  'manutencao',
  true
),
(
  '550e8400-e29b-41d4-a716-446655440013'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  '550e8400-e29b-41d4-a716-446655440003'::uuid,
  'Assembléia Condominial',
  'Convocação para assembleia geral ordinária. Compareça com sua documentação.',
  'administrativo',
  true
)
ON CONFLICT DO NOTHING;

-- Insert Demo Payments
INSERT INTO pagamentos (id, user_id, mes_referencia, ano_referencia, valor_informado, valor_aprovado, comprovante_url, status, data_envio, data_aprovacao, aprovado_por)
VALUES 
(
  '550e8400-e29b-41d4-a716-446655440014'::uuid,
  '550e8400-e29b-41d4-a716-446655440002'::uuid,
  1,
  2024,
  500.00,
  500.00,
  'https://example.com/comprovante1.pdf',
  'aprovado',
  NOW() - INTERVAL '10 days',
  NOW() - INTERVAL '5 days',
  '550e8400-e29b-41d4-a716-446655440003'::uuid
)
ON CONFLICT DO NOTHING;

-- Insert Demo Surveys
INSERT INTO votacoes (id, condominio_id, criado_por, titulo, descricao, tipo, opcoes, data_fim, status)
VALUES 
(
  '550e8400-e29b-41d4-a716-446655440015'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  '550e8400-e29b-41d4-a716-446655440003'::uuid,
  'Aprovação de Novo Regulamento',
  'Votação para aprovação das mudanças no regulamento interno do condomínio',
  'simples',
  '["Sim", "Não"]'::jsonb,
  NOW() + INTERVAL '7 days',
  'aberta'
)
ON CONFLICT DO NOTHING;

-- Insert Commission Members
INSERT INTO comissao_members (id, condominio_id, user_id, cargo, data_inicio, ativo)
VALUES 
(
  '550e8400-e29b-41d4-a716-446655440016'::uuid,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  '550e8400-e29b-41d4-a716-446655440003'::uuid,
  'Síndica',
  NOW(),
  true
)
ON CONFLICT DO NOTHING;
