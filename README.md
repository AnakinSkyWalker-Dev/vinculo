# Vínculo — Sistema de Gestão e Comunicação da APAE de Manoel Ribas

Plataforma web (PWA) para organizar os processos administrativos da **APAE de Manoel
Ribas (PR)** e facilitar a comunicação com as famílias. Desenvolvido como projeto
do **PIESC** (Projetos de Impacto Social em Computação), a partir do diagnóstico
realizado com a instituição.

> **Escopo.** O sistema é uma ferramenta de **apoio administrativo**. Ele **não**
> substitui prontuário clínico, sistemas oficiais do SUS (CNES), a contabilidade
> formal da instituição nem decisões técnico-profissionais da equipe.

**Relatório do projeto.** O relatório de execução do PIESC 2026 — diagnóstico,
plano de ação, resultados do piloto e evidências — está em
[`docs/Relatório do PIESC 2026 - Vinculo.docx.rtf`](docs/Relatório%20do%20PIESC%202026%20-%20Vinculo.docx.rtf),
preenchido sobre o template institucional do PIESC.

---

## 1. Problemas diagnosticados e como o sistema os resolve

Os problemas abaixo foram levantados no relatório PIESC (seções 1.3.8 e 1.5.2).
Cada um tem um módulo correspondente no sistema.

| # | Problema diagnosticado | Solução implementada | Onde fica |
|---|---|---|---|
| 1 | **Registros administrativos** dispersos, com duplicidade e lentidão na busca | Cadastro centralizado de **atendidos**, **responsáveis**, **atendimentos** e **documentos**, com código sequencial (`ATD-0001`), busca global e alerta de duplicidades | `/atendidos`, `/atendimentos`, `/documentos` |
| 2 | **Doações e despesas** sem organização de entradas, saídas, estoque e responsáveis | Registro de **doações** (financeiras, materiais e serviços) e **despesas** com categoria, forma de pagamento, fornecedor e responsável; **estoque** com saldo por item, mínimo configurável e rastreabilidade de movimentos | `/doacoes`, `/despesas`, `/estoque` |
| 3 | **Comunicação e agenda** com falhas de comunicação com as famílias | **Agenda** que unifica eventos e atendimentos; **comunicação** multi-canal com modelos, lista de destinatários, acompanhamento de entrega (enviado/lido/respondido) e **QR Code** que abre o WhatsApp oficial com a mensagem pronta | `/agenda`, `/comunicacao` |
| 4 | **Registros difíceis de manter atualizados** | Todo registro tem `criado_em`/`atualizado_em`, trilha de **auditoria** de ações, indicador de *registros completos* e painel de pendências | `/indicadores`, `/configuracoes` |
| 5 | **Falta de recursos tecnológicos** nas atividades administrativas | A plataforma em si: painel, agenda, financeiro, estoque, comunicação e indicadores | todo o sistema |
| 6 | **Limitação financeira** para aquisição e manutenção de equipamentos | Arquitetura **sem servidor e sem licença**: na máquina da instituição, um único arquivo SQLite; hospedada, PostgreSQL no plano gratuito do Neon — sem custo de licença em nenhum dos dois cenários, com **PWA instalável** nos celulares da equipe | stack, `docs/ARQUITETURA.md` |

### Indicadores de qualidade (seção 1.5.6 do relatório)

O sistema mede e compara automaticamente contra uma **linha de base** registrada
antes do piloto:

1. Percentual de registros completos
2. Tempo médio para localizar uma informação
3. Quantidade de duplicidades e erros
4. Percentual de despesas e doações registradas
5. Tempo de resposta às famílias
6. Número de avisos enviados pelo canal definido
7. Participação dos usuários no treinamento
8. Satisfação da equipe (escala de 1 a 5)

---

## 2. Stack (verificada em 09/12/2026)

| Camada | Tecnologia | Versão |
|---|---|---|
| Framework | Next.js (App Router) | 16.5.1 |
| UI runtime | React / React DOM | 19.3.1 |
| Linguagem | TypeScript | 7.0.2 |
| Estilos | Tailwind CSS | 4.3.5 |
| Banco de dados | `node:sqlite` (embutido no Node) · PostgreSQL (Neon, API HTTP) | Node 26.14 · driver 1.2.2 |
| Validação | Zod | 4.6.7 |
| Autenticação | Sessão própria (scrypt + cookie httpOnly) | — |
| Gráficos | Recharts | 3.11.3 |
| Componentes | Radix UI (primitivos acessíveis) | 1.3–1.4 |
| QR Code | qrcode.react | 4.2.0 |
| Ícones | lucide-react | 1.89.0 |
| Testes | Vitest (unitário) · Playwright (E2E) · PGlite (PostgreSQL em WASM) | 5.1.2 · 1.65.2 · 0.6.3 |
| Lint | Oxlint | 1.97.0 |

**Dois bancos, uma interface.** A camada de dados (`src/lib/db/`) fala com o
**SQLite** e com o **PostgreSQL** (Neon) atrás do mesmo contrato, e um tradutor
de dialeto (`dialeto.ts`) converte o SQL do sistema para o PostgreSQL — o
código de negócio não sabe qual banco está embaixo. O driver é escolhido pelo
ambiente: com `DATABASE_URL` definida, usa o PostgreSQL hospedado; sem ela,
usa o SQLite local.

**Por que `node:sqlite` na instituição?** Sem dependência nativa, sem
compilação, sem binário externo: o banco é um arquivo `.db` que a instituição
pode copiar para backup com um arrastar-e-soltar. Isso atende diretamente à
limitação financeira apontada no diagnóstico.

**Por que PostgreSQL na nuvem?** O SQLite em ambiente serverless é efêmero
(cada deploy apaga os dados) e isolado (cada instância tem o seu `/tmp`). O
PostgreSQLhospedado resolve os dois, com backup gerenciado. Detalhes em
[`docs/MIGRACAO-POSTGRES.md`](docs/MIGRACAO-POSTGRES.md).

---

## 3. Como executar

O projeto usa **pnpm** (arquivo `pnpm-lock.yaml`).

```bash
pnpm install
pnpm db:seed      # popula com dados fictícios e anonimizados
pnpm dev          # http://localhost:3000
```

Para produção:

```bash
pnpm build
pnpm start
```

> **Onde rodar.** O sistema funciona nos dois cenários, e a escolha é do
> ambiente:
>
> - **Na máquina da instituição** (sem `DATABASE_URL`): o banco é um arquivo
>   SQLite em `data/vinculo.db` e os dados persistem normalmente. Zero custo,
>   sem internet, backup copiando um arquivo.
> - **Hospedado** (com `DATABASE_URL`): o sistema usa o PostgreSQL do
>   [Neon](https://neon.tech). Os dados sobrevivem a novos deploys, ficam
>   acessíveis de qualquer lugar e têm backup gerenciado.
>
> O passo a passo (ambiente local, Vercel, Neon e backup automático) está em
> [`docs/DEPLOY.md`](docs/DEPLOY.md).

### Contas de demonstração

| Papel | E-mail | Senha |
|---|---|---|
| Direção | `direcao@apae.pr` | `vinculo@2026` |
| Secretaria | `secretaria@apae.pr` | `vinculo@2026` |
| Equipe pedagógica | `pedagogico@apae.pr` | `vinculo@2026` |
| Multiprofissional | `saude@apae.pr` | `vinculo@2026` |
| Família | `familia@apae.pr` | `vinculo@2026` |
| Doador | `doador@apae.pr` | `vinculo@2026` |

> Os dados do protótipo são **fictícios**. Antes de qualquer uso real, substitua-os
> e registre o consentimento da instituição (ver seção 5). As senhas acima
> servem apenas para a demonstração: troque-as em **Minha conta**.

### Scripts disponíveis

| Comando | Função |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm build` | Build de produção |
| `pnpm start` | Sobe o build de produção |
| `pnpm typecheck` | Checagem de tipos (Next + TypeScript) |
| `pnpm lint` | Análise estática com Oxlint |
| `pnpm lint:fix` | Análise estática corrigindo o que é seguro |
| `pnpm verify` | Lint + tipos + testes em uma única comando |
| `pnpm test` | Testes unitários (Vitest) |
| `pnpm test:e2e` | Teste end-to-end (Playwright, requer servidor rodando) |
| `pnpm db:seed` | Popula o banco com dados de demonstração (nos dois bancos) |
| `pnpm db:reset` | Esvazia todas as tabelas |
| `pnpm db:migrar` | Copia os dados do SQLite local para o PostgreSQL (Neon) |
| `pnpm backup` | Gera cópia de segurança via linha de comando |
| `pnpm icons` | Regera os ícones PNG do PWA |

---

## 4. Papéis e permissões

| Papel | Acesso |
|---|---|
| **Direção** | Acesso integral, incluindo configurações, usuários e auditoria |
| **Secretaria** | Registros administrativos, agenda, comunicação, doações, despesas, estoque |
| **Equipe pedagógica** | Prontuários de atendimento, agenda, documentação pedagógica |
| **Multiprofissional** | Atendimentos da equipe de saúde, agenda, consulta de cadastros |
| **Família** | Agenda institucional e comunicados |
| **Doador** | Comunicados da instituição |

> As permissões são verificadas **no servidor**, em cada Server Action e em
> cada rota — esconder um botão na interface não é o controle de acesso. A
> matriz completa está em `src/lib/rbac.ts` e é exibida na tela de Configurações.

Troca de senha: **Minha conta** (menu do usuário, no topo da tela).

A matriz completa está em `src/lib/rbac.ts` e é exibida na tela de Configurações.

---

## 5. Privacidade, LGPD e limites de escopo

- **Consentimentos** por atendido: uso de imagem e tratamento de dados.
- **Acesso por função**: cada equipe vê apenas o que precisa (princípio do menor privilégio).
- **Trilha de auditoria**: toda escrita é registrada com autor, ação e data.
- **Cópia de segurança**: botão no painel de configuração. No SQLite, usa a API
  nativa de backup (`VACUUM INTO` — cópia consistente mesmo com o banco em
  uso); no PostgreSQL, gera um despejo em JSON das tabelas (a restauração
  contínua é responsabilidade da plataforma, com snapshots e *point-in-time
  recovery* do Neon).
- **Documentos**: o sistema guarda a *referência* ao documento; o arquivo em si
  permanece no repositório oficial da instituição (ex.: Google Drive), evitando
  duplicar dados sensíveis.
- **Rostos e saúde**: não são gerenciados aqui. Nenhuma informação clínica deve
  ser registrada neste sistema.

---

## 6. Identidade visual

| Elemento | Especificação |
|---|---|
| Marca | Violeta Indigo `#4A38D8` · Teal `#0EA5A4` · Âmbar `#F59E0B` |
| Símbolo | Dois braços que abraçam um nó central (a pessoa apoiada) |
| Tipografia | Plus Jakarta Sans (400–800) |
| Formato | Cantos arredondados, sombras suaves, gradiente de marca |
| Tema | Claro e escuro, com alternância persistida no navegador |
| Acessibilidade | WCAG 2.2 — foco visível, link de salto, alvos de toque ≥ 44 px, escala de texto ampliada, `prefers-reduced-motion` respeitado |
| Assets | `public/brand/` — marca SVG, lockup horizontal, ícones 192 px e 512 px |

O símbolo é construído a partir de geometria vetorial original, rasterizada pelo
script `scripts/gerar-icones.ts` (sem dependências de imagem externas).

---

## 7. Estrutura do projeto

```
vinculo/
├── docs/
│   ├── CONTRATO.md          # convenções de UI e arquitetura
│   ├── ARQUITETURA.md       # decisões técnicas e diagrama de dados
│   ├── DEPLOY.md            # guia de implantação (local, Vercel, Neon, backup)
│   ├── MIGRACAO-POSTGRES.md # migração para o PostgreSQL (Neon): o que foi feito e como usar
│   └── telas/               # capturas de tela dos módulos (verificação visual)
├── e2e/
│   └── smoke.spec.ts        # teste end-to-end do fluxo principal
├── public/
│   ├── brand/               # logo, ícones
│   ├── manifest.webmanifest # manifesto do PWA
│   └── sw.js                # service worker (offline)
├── scripts/
│   ├── seed.ts              # dados fictícios de demonstração
│   ├── reset.ts             # limpeza do banco
│   ├── limpeza.ts           # limpeza compartilhada entre o seed e o reset
│   ├── backup.ts            # backup por linha de comando
│   ├── migrar-sqlite-para-postgres.ts  # cópia dos dados para o PostgreSQL
│   └── gerar-icones.ts      # rasterização dos ícones da marca
└── src/
    ├── app/
    │   ├── (app)/           # rotas autenticadas (shell com sidebar)
    │   │   ├── conta/       # "Minha conta" (troca de senha)
    │   │   └── <módulo>/    # uma pasta por módulo (page.tsx + components/)
    │   ├── api/
    │   │   ├── auth/        # login e logout
    │   │   └── health/       # verificação de saúde do serviço
    │   ├── login/           # tela de acesso
    │   └── offline/         # fallback do PWA
    ├── components/
    │   ├── ui/              # primitivos (button, card, dialog, table, input…)
    │   │                   # + dialogo-formulario (dialogo com formulario pronto)
    │   ├── layout/          # shell (sidebar, topbar, service worker)
    │   ├── comuns/          # cabeçalho, KPIs, gráficos, acesso negado
    │   └── auth/            # formulário de login
    └── lib/
        ├── db/              # contrato + drivers (SQLite e PostgreSQL) + tradutor de dialeto + esquemas
        ├── consultas/       # leituras por módulo
        ├── acoes/           # Server Actions (com autorização no servidor)
        ├── auth/            # sessão (com e sem estado), senhas e autorização
        ├── env.ts           # variáveis de ambiente centralizadas
        ├── rate-limit.ts    # proteção contra força bruta no login
        ├── rbac.ts          # matriz de permissões
        ├── validacao/          # schemas Zod, rótulos e sequências (barrel)
        ├── formularios.ts      # utilitários de formulário (FormData)
        └── utils.ts         # formatadores
```

---

## 8. Referências do projeto

- ASSOCIAÇÃO DE PAIS E AMIGOS DOS EXCEPCIONAIS. *Política de Atenção Integral e
  Integrada da Rede Apae*. Brasília: APAE Brasil, 2020.
- BRASIL. Ministério da Saúde. *Cadastro Nacional de Estabelecimentos de Saúde:
  APAE de Manoel Ribas*. Disponível em: <https://cnes2.datasus.gov.br>
- FEDERAÇÃO DAS APAES DO PARANÁ. *Entidades filiadas: APAE de Manoel Ribas*.
  Disponível em: <https://feapaespr.org/entidades.php>
- PARANÁ. Secretaria de Estado da Educação. *Plano de trabalho da APAE de
  Manoel Ribas*. Disponível em: <https://www.educacao.pr.gov.br>
- W3C. *Web Content Accessibility Guidelines (WCAG) 2.2*.
  Disponível em: <https://www.w3.org/TR/WCAG22/>

---

**Projeto PIESC · Engenharia da Computação · 2026**
