# Arquitetura do Vínculo

Decisões técnicas do sistema e seus motivos, no contexto do diagnóstico do
projeto PIESC (APAE de Manoel Ribas).

---

## 1. Visão geral

```
┌──────────────────────────────────────────────────────────────┐
│  Navegador (desktop / tablet / celular)                      │
│  ─ PWA instalável · funciona como app nativo                 │
│  ─ service worker: offline para consultas já carregadas       │
└───────────────────────────┬──────────────────────────────────┘
                            │ HTTP (mesma rede / hospedagem)
┌───────────────────────────┴──────────────────────────────────┐
│  Next.js 16 — App Router (Node runtime)                       │
│  ┌───────────────┐  ┌──────────────────┐  ┌───────────────┐  │
│  │ RSC (leitura) │  │ Server Actions   │  │ Route Handler │  │
│  │  consultas/  │  │  acoes/ (escrita)│  │ /api/auth/*   │  │
│  └───────┬───────┘  └────────┬─────────┘  └───────────────┘  │
│          │                   │                                 │
│  ┌───────┴───────────────────┴─────────┐                       │
│  │  lib/rbac.ts  ·  lib/validacao/                       │                       │
│  │  lib/auth/  (sessão + senhas + auditoria)  │                       │
│  └───────────────────┬─────────────────┘                       │
└──────────────────────┼───────────────────────────────────────┘
                       │
┌──────────────────────┴───────────────────────────────────────┐
│  lib/db/ — uma interface, dois drivers                        │
│  ┌────────────────────────┐  ┌──────────────────────────────┐  │
│  │ SQLite (node:sqlite)  │  │ PostgreSQL (Neon, API HTTP)  │  │
│  │ arquivo único · WAL    │  │ driver oficial · lote       │  │
│  │ máquina da instituição │  │ transacional · na nuvem     │  │
│  └────────────────────────┘  └──────────────────────────────┘  │
│  Escolha pelo ambiente: DATABASE_URL presente → PostgreSQL     │
│  15 tabelas · chaves estrangeiras ativas · mesmo SQL nos dois  │
└──────────────────────────────────────────────────────────────┘
```

---

## 2. Decisões e justificativas

### 2.1 Next.js 16 com App Router

Server Components por padrão reduzem o JavaScript enviado ao navegador e
mantêm os dados administrativos no servidor. As páginas que precisam de
interatividade (formulários, filtros, gráficos) são Client Components
isolados. Server Actions eliminam a necessidade de escrever endpoints REST
para cada operação de escrita.

**Por que não `cacheComponents`?** O sistema é uma ferramenta administrativa
interna em que **todo** conteúdo depende da sessão do usuário e muda a cada
requisição. Habilitar cache de rotas exigiria barreiras `Suspense` em todos os
pontos de leitura de cookie e não traria ganho real. A renderização dinâmica
padrão é a escolha correta aqui.

### 2.2 Dois bancos, uma interface (`node:sqlite` + PostgreSQL/Neon)

| Cenário | Banco | Onde | Por quê |
|---|---|---|---|
| Instituição, um computador, internet instável | SQLite (`node:sqlite`) | Arquivo único na máquina | Zero dependência nativa, zero custo, cópia de segurança é "copiar 1 arquivo" |
| Vários usuários, acesso remoto | PostgreSQL (Neon) | Nuvem | Dados fora da máquina, backup automático, múltiplas instâncias do servidor |

**A escolha é automática**: se `DATABASE_URL` estiver definida no ambiente,
o sistema usa o PostgreSQL; se não estiver, usa o SQLite local. Não há flag
para ligar e desligar — o comportamento segue o ambiente, e assim o mesmo
build serve os dois cenários.

Para isso existe uma única interface, `Banco` (`src/lib/db/banco.ts`), com
`query`, `queryOne`, `run`, `transaction` e `executar`. O código de negócio
nunca sabe qual banco está embaixo; ele fala SQL e a camada de dados resolve
a diferença:

- **Tradutor de dialeto** (`src/lib/db/dialeto.ts`) — converte o SQL escrito
  no estilo SQLite para o equivalente no PostgreSQL: `?` → `$n`, `LIKE` →
  `ILIKE`, `datetime('now')` → `now()`, `julianday()` → `EXTRACT(EPOCH FROM …)`,
  `INSERT OR IGNORE` → `ON CONFLICT DO NOTHING`, e a ordem dos nulos
  (`NULLS FIRST` / `NULLS LAST`) em todo `ORDER BY`.
- **DDL duplo** — `src/lib/db/schema.ts` (SQLite) e
  `src/lib/db/schema-postgres.ts` (PostgreSQL), ambos idempotentes e com as
  mesmas 15 tabelas.
- **Transação em lote** — a API HTTP do Neon não mantém sessão aberta entre
  chamadas, então a transação vira **um lote atômico** de comandos
  (`sql.transaction([...])`). No SQLite, permanece a transação clássica.

**Por que não Prisma/Drizzle com driver nativo?** A limitação financeira
apontada no diagnóstico torna a ausência de dependências nativas decisiva:
`better-sqlite3` exige binário ou compilação e pode falhar sem Visual Studio
Build Tools, e a equipe da instituição precisa conseguir instalar e manter o
sistema sozinha. O `node:sqlite` já vem embutido no Node, e o acesso ao
PostgreSQL usa o driver HTTP oficial da Neon, sem dependência nativa.

### 2.3 Autenticação própria em vez de biblioteca

A autenticação é um cookie `httpOnly`, com senha em **scrypt** e salt por
usuário, e comparação em tempo constante (`timingSafeEqual`). Uma biblioteca
pronta adicionaria dependências e um modelo de sessão mais difícil de auditar
por um avaliador do PIESC — o código é curto e verificável.

A sessão tem dois modos, escolhidos pelo ambiente:

| Modo | Quando | Onde a sessão vive |
|---|---|---|
| No banco | Máquina da instituição (padrão) | Tabela `sessoes` |
| Sem estado | Serverless com mais de uma instância (`VINCULO_SESSION_SECRET`) | No próprio cookie, assinado por HMAC-SHA256 |

O motivo do segundo modo: em serverless cada instância tem o seu próprio
diretório temporário, então uma sessão guardada no banco desapareceria na
troca de instância e a pessoa voltaria para a tela de login sem nenhuma
mensagem de erro. Com a sessão assinada, qualquer instância reconhece o
cookie. O banco continua sendo a fonte de verdade quando o usuário existe
nele — mudança de papel e desativação passam a valer na hora.

A **matriz de permissões** (`src/lib/rbac.ts`) é declarativa: cada papel
recebe um conjunto de `recurso:acao`. É fácil ler, fácil de auditar e de
exibir na tela de configuração. A `direcao` é o nível mais alto: executa
qualquer ação, inclusive permissões futuras que ainda não entram no catálogo,
de modo que uma permissão nova não exige mexer na matriz.

### 2.4 Server Actions + Zod

Toda escrita passa por uma Server Action que:
1. exige sessão válida **e a permissão do papel** (`verificarPermissao`),
2. valida a entrada com Zod,
3. executa em transação quando há múltiplas tabelas,
4. registra a ação na trilha de auditoria,
5. invalida o cache das rotas afetadas (`revalidatePath`).

O usuário nunca vê erro de SQL: recebe mensagens de campo.

### 2.5 Auditoria embutida

Toda escrita chama `registrarAuditoria(usuario, acao, entidade, id, detalhe)`.
Isso responde a um requisito do relatório — "identificar responsáveis" —
e dá rastreabilidade para a prestação de contas.

### 2.6 Backup consistente

O SQLite roda em modo **WAL**, então uma cópia ingênua do arquivo `.db`
pode ficar inconsistente. O botão de backup usa `VACUUM INTO`, que produz
uma cópia consistente **mesmo com o banco em uso**.

No PostgreSQL, a cópia consistente é responsabilidade da plataforma: a Neon
mantém *snapshots* automáticos e *point-in-time recovery*. O botão de backup
do sistema, nesse caso, gera um **despejo em JSON** de todas as tabelas
(`src/lib/backup.ts`), que serve como documento de prestação de contas e
como fonte para recarregar um ambiente novo.

### 2.7 PWA em vez de aplicativo nativo

| Critério | PWA | App nativo (Android/iOS) |
|---|---|---|
| Custo de desenvolvimento | Um código, todas as plataformas | Duas bases de código |
| Publicação | Sem loja de apps | Google Play / App Store (taxas, revisão) |
| Instalação | "Adicionar à tela inicial" | Download obrigatório |
| Custo contínuo | Zero | Conta de desenvolvedor |

A instituição não precisa de assinatura, conta de desenvolvedor nem
aprovação de loja — o que combina com o orçamento apontado no relatório.

### 2.8 Acessibilidade como requisito, não como extra

O relatório cita **WCAG 2.2** e o público inclui pessoas com deficiência
visual e intelectual. Decisões:

- Link de salto para o conteúdo principal.
- `:focus-visible` com contorno de 2 px em toda a interface.
- Alvos de toque ≥ 44 px em telas pequenas (`.tap-target`).
- Escala de texto ampliada (normal / grande / extra) persistida.
- Tema claro e escuro com contraste preservado.
- `prefers-reduced-motion` respeitado globalmente.
- Ícones de barra lateral com `aria-label`; tabelas com `scope="col"`.
- Cor nunca é o único indicador de estado — sempre há texto ou ícone.

---

## 3. Modelo de dados

```
responsaveis ──1:N──> atendidos ──1:N──> atendimentos
                        │                    │
                        │                    └──> documentos (entidade_tipo='atendido')
                        │
                        └──1:N──> comunicacoes_destinatarios <──N:1── comunicacoes
                                                │
                                                └──> responsaveis

usuarios ──1:N──> sessoes
usuarios ──1:N──> atendimentos / doacoes / despesas / comunicacoes / movimentos_estoque
usuarios ──1:N──> auditoria

doacoes ──1:N──> movimentos_estoque
despesas ──1:N──> movimentos_estoque
itens_estoque ──1:N──> movimentos_estoque
eventos_agenda ──N:1──> atendidos (opcional)

indicadores_linha_base   (série de medições de referência)
avaliacoes_satisfacao   (1 a 5 por usuário)
backups                 (registro das cópias geradas)
```

### Índices relevantes

`atendidos(nome)`, `atendidos(situacao)`, `atendimentos(data)`,
`atendimentos(status)`, `doacoes(data)`, `despesas(data)`,
`movimentos_estoque(item_id)`, `eventos_agenda(data)`,
`comunicacoes_destinatarios(comunicacao_id)`, `auditoria(criado_em)`.

---

## 4. Fluxo de uma escrita (exemplo: registrar uma doação)

```
Formulário (Client Component)
   │  <form action={salvarDoacao}>
   ▼
Server Action "salvarDoacao"          src/lib/acoes/financeiro.ts
   │  1. verificarPermissao("doacoes:editar") → sem sessão/permissão: recusa
   │  2. schemaDoacao.safeParse()     → zod: valida e coage tipos
   │  3. run("INSERT INTO doacoes …")
   │  4. registrarAuditoria(…)
   │  5. revalidatePath("/doacoes" | "/painel")
   ▼
useActionState devolve { ok, mensagem } ou { ok: false, erro, campos }
   │
   ▼
Toast de sucesso  +  tabela atualizada sem recarregar a página
```

---

## 5. Segurança

| Aspecto | Implementação |
|---|---|
| Senhas | scrypt + salt aleatório por usuário; comparação em tempo constante |
| Sessão | Cookie `httpOnly` assinado com HMAC-SHA256 (modo sem estado) ou token de 32 bytes com apenas o **hash SHA-256** gravado no banco (modo com banco) |
| Cookie | `httpOnly`, `sameSite=lax`, `secure` em produção, expiração de 7 dias |
| SQL | Exclusivamente **prepared statements** — nenhum concatenamento de entrada |
| Autorização | Verificada no servidor em cada Server Action (`verificarPermissao` + RBAC) e em cada rota |
| Auditoria | Toda escrita registrada com autor, ação, entidade e data |
| Cabeçalhos | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` e CSP em produção |
| Força bruta | Limitador de tentativas por IP + e-mail no login (8 falhas / 15 min) |
| Erros | Mensagens de validação por campo; erros de SQL nunca chegam ao usuário |

---

## 6. Decisões de escopo (o que o sistema **não** faz)

Definido no relatório (seção 1.5.5), e mantido no código:

- **Não substitui prontuário clínico** — nenhum dado de saúde ou evolução
  clínica é registrado; os atendimentos registram o que a equipe registra,
  como observação administrativa.
- **Não substitui sistemas oficiais** (CNES, Secretaria de Educação).
- **Não substitui a gestão financeira formal** — o sistema organiza
  entrada/saída, estoque e prestação de contas de apoio; a contabilidade
  oficial permanece com a administração.
- **Não gerencia arquivos** — guarda a *referência* ao documento; o arquivo
  fica no repositório oficial da instituição.

---

## 7. Como estender

| Necessidade | Onde mexer |
|---|---|
| Novo campo em `atendidos` | `db/schema.ts` **e** `db/schema-postgres.ts` → `consultas/pessoas.ts` → `validacao/` → formulário |
| Novo módulo | rota em `src/app/(app)/<modulo>/` + `consultas/` + `acoes/` |
| Nova permissão | `PERMISSOES` e `MATRIZ` em `src/lib/rbac.ts` |
| Novo indicador | `CHAVES_INDICADOR` e `ROTULO_INDICADOR` em `validacao/` |
| Novo papel | `PAPEIS`, `MATRIZ` em `rbac.ts` + `src/lib/db/dados-demo.ts` |
| Nova cor da marca | `globals.css` → bloco `@theme` |
| Novo cartão de indicador | `CartaoKpi` em `src/components/comuns/cartao-kpi.tsx` (existe um só) |
| Novo diálogo com formulário | `DialogoFormulario` em `src/components/ui/dialogo-formulario.tsx` (contrato §5.5) |
| Menu de perfil / tema / saída | `src/components/layout/menu-usuario.tsx`, `preferencias-visuais.ts`, `sair-conta.ts` (contrato §5.8) |

Ao adicionar uma tabela, inclua o `CREATE TABLE` em **ambos** os arquivos de
esquema — `src/lib/db/schema.ts` (SQLite) e `src/lib/db/schema-postgres.ts`
(PostgreSQL) —, ambos idempotentes, e o `DELETE FROM` correspondente em
`scripts/reset.ts`. O teste de paridade
(`src/lib/db/paridade.test.ts`) roda a mesma consulta nos dois bancos e falha
se os resultados divergirem.
