/**
 * Esquema relacional do Vínculo (SQLite / node:sqlite).
 *
 * Derivado das demandas priorizadas do relatorio PIESC:
 *   1. Registros administrativos  -> responsaveis, atendidos, atendimentos, documentos
 *   2. Doacoes e despesas         -> doacoes, despesas, itens_estoque, movimentos_estoque
 *   3. Comunicacao e agenda       -> eventos_agenda, templates, comunicacoes
 *   Indicadores (1.5.6)           -> indicadores_linha_base, avaliacoes_satisfacao
 *
 * O esquema vive em TypeScript (e nao em um arquivo .sql lido em disco) para que
 * o build empacote o SQL junto do servidor: em implantacoes serverless o
 * diretorio do projeto e somente leitura e os arquivos-fonte nao existem no
 * pacote de producao.
 *
 * Todas as tabelas usam CREATE TABLE IF NOT EXISTS, entao a execucao e
 * idempotente e pode rodar a cada inicializacao do processo.
 */

export const SCHEMA_SQL = `-- ============================================================================
-- VINCUULO — Esquema relacional (SQLite / node:sqlite)
-- Derivado das demandas priorizadas do relatorio PIESC:
--   1. Registros administrativos  -> responsaveis, atendidos, atendimentos, documentos
--   2. Doacoes e despesas         -> doacoes, despesas, itens_estoque, movimentos_estoque
--   3. Comunicacao e agenda       -> eventos_agenda, templates, comunicacoes
--   Indicadores (1.5.6)           -> indicadores_linha_base, avaliacoes_satisfacao
-- ============================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- Controle de acesso
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  nome           TEXT    NOT NULL,
  email          TEXT    NOT NULL UNIQUE,
  senha_hash     TEXT    NOT NULL,
  papel          TEXT    NOT NULL CHECK (papel IN ('direcao','secretaria','pedagogico','saude','familia','doador')),
  telefone       TEXT,
  ativo          INTEGER NOT NULL DEFAULT 1,
  criado_em      TEXT    NOT NULL DEFAULT (datetime('now')),
  ultimo_acesso  TEXT
);

CREATE TABLE IF NOT EXISTS sessoes (
  id           TEXT    PRIMARY KEY,
  usuario_id   INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token_hash   TEXT    NOT NULL,
  expira_em    TEXT    NOT NULL,
  criado_em    TEXT    NOT NULL DEFAULT (datetime('now')),
  user_agent   TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessoes_usuario ON sessoes(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sessoes_expira  ON sessoes(expira_em);
CREATE UNIQUE INDEX IF NOT EXISTS idx_sessoes_token  ON sessoes(token_hash);

-- ---------------------------------------------------------------------------
-- Modulo 1 — Registros administrativos
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS responsaveis (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  nome      TEXT NOT NULL,
  cpf       TEXT,
  telefone  TEXT NOT NULL,
  email     TEXT,
  vinculo   TEXT NOT NULL DEFAULT 'responsavel_legal',
  endereco  TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS atendidos (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo              TEXT    NOT NULL UNIQUE,
  nome                TEXT    NOT NULL,
  data_nascimento     TEXT,
  sexo                TEXT,
  condicao            TEXT,
  cid                 TEXT,
  endereco            TEXT,
  bairro              TEXT,
  municipio           TEXT    NOT NULL DEFAULT 'Manoel Ribas',
  uf                  TEXT    NOT NULL DEFAULT 'PR',
  telefone            TEXT,
  email               TEXT,
  responsavel_id      INTEGER REFERENCES responsaveis(id) ON DELETE SET NULL,
  situacao            TEXT    NOT NULL DEFAULT 'ativo' CHECK (situacao IN ('ativo','inativo','egresso')),
  foto_url            TEXT,
  consentimento_imagem INTEGER NOT NULL DEFAULT 0,
  consentimento_lgpd   INTEGER NOT NULL DEFAULT 0,
  observacoes         TEXT,
  criado_em           TEXT    NOT NULL DEFAULT (datetime('now')),
  atualizado_em       TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_atendidos_nome      ON atendidos(nome);
CREATE INDEX IF NOT EXISTS idx_atendidos_situacao  ON atendidos(situacao);
CREATE INDEX IF NOT EXISTS idx_atendidos_resp      ON atendidos(responsavel_id);

CREATE TABLE IF NOT EXISTS atendimentos (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  atendido_id  INTEGER NOT NULL REFERENCES atendidos(id) ON DELETE CASCADE,
  usuario_id   INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  tipo         TEXT    NOT NULL,
  data         TEXT    NOT NULL,
  hora_inicio  TEXT,
  hora_fim     TEXT,
  local        TEXT,
  status       TEXT    NOT NULL DEFAULT 'agendado'
               CHECK (status IN ('agendado','realizado','cancelado','faltou')),
  descricao    TEXT,
  observacoes  TEXT,
  criado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_atendimentos_atendido ON atendimentos(atendido_id);
CREATE INDEX IF NOT EXISTS idx_atendimentos_data     ON atendimentos(data);
CREATE INDEX IF NOT EXISTS idx_atendimentos_status   ON atendimentos(status);

CREATE TABLE IF NOT EXISTS documentos (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  entidade_tipo TEXT    NOT NULL,
  entidade_id   INTEGER,
  titulo        TEXT    NOT NULL,
  tipo          TEXT,
  descricao     TEXT,
  arquivo_url   TEXT,
  usuario_id    INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em     TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_documentos_entidade ON documentos(entidade_tipo, entidade_id);

-- ---------------------------------------------------------------------------
-- Modulo 2 — Doacoes, despesas e estoque
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS doacoes (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo         TEXT    NOT NULL CHECK (tipo IN ('financeira','material','servico')),
  doador_nome  TEXT    NOT NULL,
  doador_tipo  TEXT    NOT NULL DEFAULT 'pessoa_fisica',
  documento    TEXT,
  contato      TEXT,
  valor        REAL    NOT NULL DEFAULT 0,
  descricao    TEXT,
  data         TEXT    NOT NULL,
  forma        TEXT,
  status       TEXT    NOT NULL DEFAULT 'registrada'
               CHECK (status IN ('registrada','confirmada','anulada')),
  usuario_id   INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_doacoes_data   ON doacoes(data);
CREATE INDEX IF NOT EXISTS idx_doacoes_tipo   ON doacoes(tipo);
CREATE INDEX IF NOT EXISTS idx_doacoes_status ON doacoes(status);

CREATE TABLE IF NOT EXISTS despesas (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  descricao       TEXT    NOT NULL,
  categoria       TEXT    NOT NULL,
  valor           REAL    NOT NULL,
  data            TEXT    NOT NULL,
  forma_pagamento TEXT,
  fornecedor      TEXT,
  documento       TEXT,
  status          TEXT    NOT NULL DEFAULT 'registrada'
                  CHECK (status IN ('registrada','paga','anulada')),
  responsavel_id  INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em       TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_despesas_data      ON despesas(data);
CREATE INDEX IF NOT EXISTS idx_despesas_categoria ON despesas(categoria);
CREATE INDEX IF NOT EXISTS idx_despesas_status    ON despesas(status);

CREATE TABLE IF NOT EXISTS itens_estoque (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  nome              TEXT    NOT NULL,
  categoria         TEXT    NOT NULL,
  unidade           TEXT    NOT NULL DEFAULT 'un',
  quantidade_minima REAL    NOT NULL DEFAULT 0,
  criado_em         TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS movimentos_estoque (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id      INTEGER NOT NULL REFERENCES itens_estoque(id) ON DELETE CASCADE,
  tipo         TEXT    NOT NULL CHECK (tipo IN ('entrada','saida')),
  quantidade   REAL    NOT NULL,
  origem       TEXT,
  doacao_id    INTEGER REFERENCES doacoes(id) ON DELETE SET NULL,
  despesa_id   INTEGER REFERENCES despesas(id) ON DELETE SET NULL,
  usuario_id   INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  data         TEXT    NOT NULL,
  observacao   TEXT,
  criado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_mov_item ON movimentos_estoque(item_id);
CREATE INDEX IF NOT EXISTS idx_mov_data ON movimentos_estoque(data);

-- ---------------------------------------------------------------------------
-- Modulo 3 — Agenda e comunicacao
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS eventos_agenda (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo      TEXT    NOT NULL,
  descricao   TEXT,
  tipo        TEXT    NOT NULL DEFAULT 'evento',
  data        TEXT    NOT NULL,
  hora_inicio TEXT,
  hora_fim    TEXT,
  local       TEXT,
  atendido_id INTEGER REFERENCES atendidos(id) ON DELETE SET NULL,
  usuario_id  INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em   TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_eventos_data ON eventos_agenda(data);

CREATE TABLE IF NOT EXISTS templates (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo    TEXT    NOT NULL,
  canal     TEXT    NOT NULL DEFAULT 'whatsapp',
  conteudo TEXT    NOT NULL,
  categoria TEXT,
  criado_em TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS comunicacoes (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo         TEXT    NOT NULL,
  corpo          TEXT    NOT NULL,
  canal          TEXT    NOT NULL DEFAULT 'whatsapp',
  tipo           TEXT    NOT NULL DEFAULT 'aviso',
  status         TEXT    NOT NULL DEFAULT 'rascunho'
                 CHECK (status IN ('rascunho','agendado','enviado')),
  data_envio     TEXT,
  responsavel_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  criado_em      TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_comunicacoes_status ON comunicacoes(status);

CREATE TABLE IF NOT EXISTS comunicacoes_destinatarios (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  comunicacao_id INTEGER NOT NULL REFERENCES comunicacoes(id) ON DELETE CASCADE,
  responsavel_id INTEGER REFERENCES responsaveis(id) ON DELETE CASCADE,
  status         TEXT    NOT NULL DEFAULT 'pendente'
                 CHECK (status IN ('pendente','enviado','lido','respondido','falhou')),
  enviado_em     TEXT,
  lido_em        TEXT,
  respondido_em  TEXT
);
CREATE INDEX IF NOT EXISTS idx_comdest_com  ON comunicacoes_destinatarios(comunicacao_id);
CREATE INDEX IF NOT EXISTS idx_comdest_resp ON comunicacoes_destinatarios(responsavel_id);

-- ---------------------------------------------------------------------------
-- Indicadores de desempenho (secao 1.5.6 do relatorio)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS indicadores_linha_base (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  chave         TEXT    NOT NULL,
  rotulo        TEXT    NOT NULL,
  valor         REAL    NOT NULL,
  unidade       TEXT,
  periodo       TEXT,
  registrado_em TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS avaliacoes_satisfacao (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  escala     INTEGER NOT NULL CHECK (escala BETWEEN 1 AND 5),
  comentario TEXT,
  criado_em  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------------
-- Auditoria e backups
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS auditoria (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id   INTEGER,
  usuario_nome TEXT,
  acao         TEXT    NOT NULL,
  entidade     TEXT    NOT NULL,
  entidade_id  INTEGER,
  detalhes     TEXT,
  criado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_auditoria_data ON auditoria(criado_em);

CREATE TABLE IF NOT EXISTS backups (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  arquivo       TEXT    NOT NULL,
  tamanho       INTEGER,
  registrado_em TEXT    NOT NULL DEFAULT (datetime('now'))
);
`;
