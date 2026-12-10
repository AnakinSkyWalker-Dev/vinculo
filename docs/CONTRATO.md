# Vínculo — Contrato de implementação (leia antes de codar)

Este documento define o contrato compartilhado entre os módulos do sistema.
Qualquer módulo novo DEVE seguir exatamente estas regras para manter
consistência visual, técnica e de acessibilidade.

---

## 1. Contexto do projeto

Sistema de gestão administrativa e comunicação para a **APAE de Manoel Ribas** (PR).
Problema real: registros administrativos dispersos, controle de doações/despesas sem
organização, falhas de comunicação com famílias, e limitação financeira para
ferramentas. O sistema **não substitui prontuário clínico, sistemas oficiais do
SUS (CNES) nem decisões técnico-profissionais** — é apoio administrativo.

Stack: **Next.js 16.5.1 (App Router) + React 19.3.1 + TypeScript 5.9 + Tailwind CSS 4.3.5 + node:sqlite**.

---

## 2. Estrutura de pastas (NÃO alterar)

```
src/
  app/
    (app)/                 <-- grupo de rotas autenticadas; layout já existe
      <rota>/page.tsx
    login/page.tsx         <-- já pronto
    api/auth/...           <-- já pronto
  components/
    ui/                    <-- primitivos prontos (NÃO modificar)
    layout/                <-- shell pronto (NÃO modificar)
    auth/                  <-- já pronto
  lib/
    db/client.ts           <-- run(), query(), queryOne(), transaction(), now(), today()
                             (TODAS as funcoes sao ASYNC: await em todo uso)
    db/banco.ts            <-- contrato da camada de dados (SQLite + PostgreSQL)
    db/dialeto.ts          <-- traducao de SQL entre os dois bancos
    consultas/*.ts         <-- consultas de leitura
    acoes/*.ts             <-- Server Actions
    validacao/             <-- schemas zod + rótulos + sequências
    rbac.ts                <-- permissões
    utils.ts               <-- cn(), formatadores
```

**Regra de propriedade de arquivos**: cada módulo é dono apenas das rotas sob
`src/app/(app)/<sua-rota>/`. É proibido alterar arquivos de outro módulo,
`src/components/ui/*`, `src/components/layout/*` ou `src/lib/*`. Se precisar de
um novo primitivo, crie-o dentro da sua própria rota em `components/` local.

---

## 3. Primitivos de UI disponíveis

De `@/components/ui/button`:
- `Button` — props: `variant` (`primary|secondary|ghost|outline|danger|success|link`),
  `size` (`sm|md|lg|icon|icon-sm`), `loading`, `asChild`.

De `@/components/ui/card`:
- `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`.

De `@/components/ui/badge`:
- `Badge` — prop `variante`: `neutro|info|sucesso|atencao|perigo|marca|teal|ambar`.
- `Dot` — prop `tone`: `ok|warn|bad|idle`.

De `@/components/ui/input`:
- `Input`, `Textarea`, `Select`, `Field`, `Label`, `Checkbox`, `Switch`.
  `Field` props: `label`, `htmlFor`, `error`, `hint`, `required`.

De `@/components/ui/dialog`:
- `Dialog`, `DialogTrigger`, `DialogContent` (prop `size`: `sm|md|lg|xl`),
  `DialogHeader`, `DialogBody`, `DialogFooter`, `DialogTitle`, `DialogDescription`.

De `@/components/ui/dialogo-formulario`:
- `DialogoFormulario` — dialogo com formulario pronto (estado, submissao, toast,
  alerta de erro, rodape com Cancelar). Props: `trigger`, `titulo`,
  `descricao`, `tamanho`, `acao`, `rotuloEnviar`, `mensagemSucesso`,
  `aoConcluir(mensagem)`, `aoAbrir`, `children`. Os `children` podem ser uma
  funcao que recebe `{ estado, pending, erro, erroDoCampo }`.
- Handle imperativo (`DialogoFormularioHandle`): `abrir()` e `fechar()` — para
  botoes fora do cabecalho do dialogo.

De `@/components/ui/alerta`:
- `AlertaErro` — props `erro`, `className`. Bloco de erro padronizado.

De `@/components/ui/table`:
- `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`,
  `TableCaption`, `TableEmpty` (props: `colSpan`, `title`, `description`, `action`).

De `@/components/ui/empty-state`:
- `EmptyState` — props: `icon`, `title`, `description`, `action`.

Ícones: `lucide-react`. Gráficos: `recharts` (use somente em Client Components).

---

## 4. Paleta e classes utilitárias (Tailwind 4 — tokens do `globals.css`)

Cores: `brand-*` (violeta indigo), `teal-*`, `amber-*`, `ink-*`.
Semânticas: `bg-canvas`, `bg-surface`, `bg-surface-muted`, `bg-surface-raised`,
`border-line`, `border-line-strong`, `text-fg`, `text-fg-muted`, `text-fg-subtle`,
`bg-brand-600`, `text-brand-700`, `bg-success-bg`, `text-success`,
`bg-warning-bg`, `text-warning`, `bg-danger-bg`, `text-danger`, `bg-info-bg`, `text-info`.

Utilitários: `.card`, `.glass`, `.brand-gradient`, `.brand-text`, `.skeleton`,
`.skip-link`, `.text-balance`, `.text-pretty`, `.tabular`.

Tema escuro é automático via `data-theme="dark"` — **nunca** conditionally renderizar
por tema no servidor.

---

## 5. Padrões obrigatórios

### 5.1 Server Components por padrão
Páginas (`page.tsx`) são Server Components. Use `"use client"` apenas em
componentes interativos isolados (formulários, filtros, modais, abas).

### 5.2 Props assíncronas (Next.js 16)
```tsx
export default async function Pagina({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  ...
}
```

### 5.3 Leitura
Use sempre as funções de `@/lib/consultas/*`. Nunca toque o banco direto numa página.

As consultas são **assíncronas** (o banco pode ser PostgreSQL, acessado pela
rede): toda função de `@/lib/consultas/*` devolve `Promise` e precisa de
`await`. A camada de dados (`@/lib/db/client.ts`) tem a mesma forma para os
dois bancos — escreva o SQL uma vez, para os dois.

### 5.4 Escrita (Server Actions)
Use sempre as Server Actions de `@/lib/acoes/*`. Todas já validam com zod,
registram auditoria e chamam `revalidatePath`.

Padrão de formulário com `useActionState`:
```tsx
const [estado, formAction, pending] = useActionState(salvarAlgo, {
  ok: false, erro: "",
} as ResultadoAcao);
```
Erros por campo vêm em `estado.campos?.[nomeDoCampo]`.

### 5.5 Formulários
- **Dialogo com formulário: use `DialogoFormulario`** (`@/components/ui/dialogo-formulario`).
  Ele resolve a abertura, a submissão, o toast, o alerta de erro e o rodapé
  (Cancelar + ação). Não reescreva esse conjunto em cada tela.
- O `<form>` que fica entre `DialogContent` e `DialogFooter` **precisa** ser o
  container flex (`flex min-h-0 flex-1 flex-col`). Sem isso, o `DialogBody`
  não rola e o rodapé sai da área visível — o botão fica inalcançável.
- Todo campo tem `<label htmlFor>` (use `Field`).
- `name` igual à chave do schema.
- Checkbox usa `value="on"` e o zod faz `z.coerce.boolean()` — **checkboxes
  desmarcados não são enviados**; use `defaultChecked` do `Input` e NÃO confie
  em `z.coerce.boolean()` para desmarcado. Padrão seguro: input hidden com
  `name="X"` e `value="false"` + checkbox com `name="X"` `value="true"`, ou
  trate `undefined` como `false` explicitamente no action.
- Botão de envio com `loading={pending}`.
- Erros: use `AlertaErro` (`@/components/ui/alerta`) — mesmo visual em todas as telas.

### 5.6 Acessibilidade (WCAG 2.2) — obrigatório
- `aria-label` em botões só com ícone.
- Tabelas com `<TableHead scope="col">`.
- Estados de foco visíveis (o `globals.css` já define `:focus-visible`).
- Alvos de toque ≥ 44px em telas pequenas (classe `tap-target`).
- Use `role="alert"` para mensagens de erro.
- `prefers-reduced-motion` já é respeitado globalmente.
- Nunca use cor como único indicador de estado — sempre pareie com texto/ícone.

### 5.7 Responsividade
- Sidebar fixa em `lg`, drawer no mobile (já implementado no shell).
- Tabelas: horizontal scroll é aceitável (`Table` já envolve em `overflow-x-auto`);
  a primeira coluna fica fixa (`sticky`) para as ações continuarem ao alcance.
- Grade de KPIs: `grid gap-4 sm:grid-cols-2 xl:grid-cols-4`.
- Formulários: `grid gap-4 sm:grid-cols-2`.
- Diálogos: `max-h-[calc(100dvh-1rem)]`, corpo rolável, rodapé sempre visível.
  No celular os botões do rodapé ficam **lado a lado** ocupando a largura toda:
  empilhados eles consumiam metade da altura da tela e o formulário acabava
  cortado. A ação principal continua sendo a última do DOM.
- O rodapé do diálogo tem fundo **opaco** e sombra (`sombra-rodape`): com
  transparência, o campo que fica logo acima dele aparece por baixo e parece
  cortado.
- Respeite a safe area do aparelho (`env(safe-area-inset-*)`) no cabeçalho,
  no rodapé do drawer e no rodapé dos diálogos.
- **Nada pode esticar a página na horizontal.** A largura da página tem que ser
  igual à da tela em 320, 360 e 390px. Três causadores conhecidos:
  - `truncate` usa `white-space: nowrap` e vira a **largura mínima** do pai.
    Prefira `line-clamp-1`/`line-clamp-2` (que quebra a linha) ou garanta
    `min-w-0` no container.
  - Item de grade com `min-width: auto` herda a largura mínima do conteúdo.
    Cards dentro de grade precisam de `min-w-0`.
  - Texto `sr-only` é `position: absolute`: dentro de uma tabela rolável ele
    escapa do recorte e estica o documento. O wrapper da `Table` é
    `relative` por isso.

### 5.8 Shell (cabeçalho e navegação)
- `MenuUsuario` (`@/components/layout/menu-usuario`) é o **único** menu de perfil
  do sistema: no desktop ele fica no `TopBar`, no celular na `BarraMobile`
  (`variante="compacto"`). O card é sempre ancorado pela direita e limitado por
  `calc(100vw - 1.5rem)`, para nunca sair do visor.
- No celular a `BarraMobile` é `sticky`: o perfil precisa continuar ao alcance
  durante a rolagem.
- Preferências visuais (tema e escala de texto) ficam em
  `@/components/layout/preferencias-visuais`; a saída da conta, em
  `@/components/layout/sair-conta`. Não reescreva essa lógica em outro
  componente.
- Iniciais de avatar: use `iniciais()` de `@/lib/utils` e o componente
  `AvatarPessoa` de `@/components/comuns/badges` — não monte o avatar à mão.

### 5.9 Estado vazio
Toda listagem usa `TableEmpty` ou `EmptyState` — nunca uma tabela vazia sem feedback.

---

## 6. Cores de status (mapeamento semântico)

| Situação | Badge `variante` |
|---|---|
| ativo / realizado / confirmada / paga / enviado / lido / respondido | `sucesso` |
| inativo / registrado / agendado / pendente | `neutro` |
| egresso / cancelado / anulada / falhou | `perigo` |
| atenção / rascunho | `atencao` |
| marca / destaque | `marca` |

---

## 7. Rotulos PT-BR

Todos os rótulos já existem em `@/lib/validacao` (fonte única).
**Não duplique**: importe
`rotuloSexo`, `rotuloCondicao`, `rotuloSituacao`, `rotuloTipoAtendimento`,
`rotuloStatusAtendimento`, `rotuloTipoDoacao`, `rotuloDoadorTipo`,
`rotuloStatusDoacao`, `rotuloCategoriaDespesa`, `rotuloStatusDespesa`,
`rotuloFormaPagamento`, `rotuloTipoEvento`, `rotuloTipoComunicacao`,
`rotuloCanal`, `rotuloStatusComunicacao`, `rotuloStatusDestinatario`.

Para exibir com segurança (inclusive quando a chave nao existe no mapa), use as
funcoes `rotulo*Exibido` de `@/components/comuns/rotulos`.

Formatadores em `@/lib/utils`: `formatarMoeda`, `formatarNumero`, `formatarData`,
`formatarDataHora`, `iniciais`, `calcularIdade`, `linkWhatsApp`, `aplicarVariaveis`,
`nomeDoMes`, `pad2`.

Cartões de indicador: use `CartaoKpi` de `@/components/comuns/cartao-kpi`
(existe um só cartão no sistema, com as variantes `variacao`, `tamanho` e
`children`).

---

## 8. Idioma

Interface 100% em **português do Brasil**. Use acentuação correta em textos
exibidos ao usuário ("Doações", "Despesas", "Responsável", "Atendimentos",
"Comunicação", "Agenda", "Estoque", "Configurações"). Nomes de código,
variáveis e tabelas no banco permanecem **sem acento** (ex.: `doacoes`,
`responsavel_id`).
