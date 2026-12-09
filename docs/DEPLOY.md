# Guia de implantação — Vínculo

O Vínculo roda como um aplicativo Next.js com banco SQLite em arquivo único.
Onde ele roda muda o que significa "produção":

| Ambiente | Banco | Persistência | Uso indicado |
|---|---|---|---|
| Máquina da instituição | `data/vinculo.db` | Total (arquivo local) | **Produção real** — sem servidor, sem licença |
| Vercel (serverless) | `/tmp/vinculo/vinculo.db` | Efêmera (some a cada deploy) | Demonstração, avaliação, testes |
| Vercel + volume montado | caminho em `VINCULO_DB_PATH` | Total | Produção com hospedagem gerenciada |

> Aviso importante: em serverless o sistema funciona, mas **os dados não
> sobrevivem a um novo deploy**. A interface exibe um aviso amarelo enquanto o
> armazenamento é efêmero, para que ninguém digite dados reais nesse modo.
>
> Atenção adicional: em serverless cada instância tem o próprio diretório
> temporário. Com mais de uma instância ativa, cada uma enxerga um banco
> diferente — o usuário criado em uma instância pode não existir na outra.
> Por isso o sistema define **`VINCULO_SESSION_SECRET`**: com esse segredo, a
> sessão passa a viajar assinada dentro do cookie e é reconhecida por
> qualquer instância, sem depender do banco (veja 4.3).

---

## 1. Requisitos

- Node.js **24 ou superior** (o `node:sqlite` é nativo do Node; em versões
  anteriores ele exigiria flag experimental)
- pnpm 10 ou superior
- 1 GB de RAM e um disco com espaço para o arquivo do banco + backups

---

## 2. Preparação

```bash
pnpm install
cp .env.example .env.local   # ajuste o que for necessário
pnpm db:seed                 # dados fictícios de demonstração (opcional)
pnpm verify                  # lint + typecheck + testes
```

O `pnpm db:seed` cria seis contas de demonstração (uma por papel) com a senha
`vinculo@2026`. **Troque essa senha** antes de qualquer uso real — a troca pode
ser feita pela própria pessoa usuária, em **Minha conta**.

Os dados de demonstração **não** são criados automaticamente pelo sistema:
em produção o banco começa vazio, apenas com o usuário inicial definido no
ambiente (veja 4.4).

Em produção, defina `VINCULO_SENHA_SEED` para que o `seed` não use a senha
fixa do código.

---

## 3. Produção na máquina da instituição (cenário recomendado)

### 3.1 Build

```bash
pnpm install --frozen-lockfile
pnpm build
```

### 3.2 Execução

```bash
pnpm start           # http://localhost:3000
```

O processo precisa de um usuário de sistema dedicado e do diretório `data/`
gravável pelo mesmo usuário.

### 3.3 Serviço systemd (Linux)

`/etc/systemd/system/vinculo.service`:

```ini
[Unit]
Description=Vínculo — sistema da APAE de Manoel Ribas
After=network.target

[Service]
Type=simple
User=vinculo
WorkingDirectory=/opt/vinculo
ExecStart=/usr/bin/pnpm start
Restart=always
RestartSec=5
Environment=NODE_ENV=production
EnvironmentFile=/opt/vinculo/.env

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now vinculo
sudo journalctl -u vinculo -f
```

### 3.4 Backup

O botão **Cópia de segurança** em Configurações usa a API de backup do SQLite
(`VACUUM INTO`), que gera uma cópia consistente mesmo com o banco em uso. Os
arquivos ficam em `data/backups/`.

Para backup automático, basta copiar o diretório `data/` para um disco externo
ou storage da instituição (regra 3-2-1 do backup). Em Linux:

```bash
0 2 * * * vinculo sqlite3 /opt/vinculo/data/vinculo.db ".backup '/backup/vinculo-$(date +\%F).db'"
```

### 3.5 Checklist de produção

- [ ] `VINCULO_ADMIN_SENHA_HASH` definida (veja 4.5) — nunca a senha em texto puro
- [ ] Contas de demonstração trocadas ou removidas (se `pnpm db:seed` foi executado neste banco)
- [ ] `NODE_ENV=production` (cookies de sessão passam a ser `secure`)
- [ ] `data/` com permissão de escrita apenas pelo usuário do serviço
- [ ] Backup automático configurado e testado
- [ ] HTTPS na frente do serviço (proxy reverso com Caddy ou Nginx)
- [ ] `VINCULO_DB_PATH` explícito se o banco não for `./data/vinculo.db`

---

## 4. Implantação na Vercel (demonstração)

O caminho recomendado é a **integração com o GitHub**: conecte o repositório
em *Project Settings → Git* e a Vercel constrói cada `push` na branch
`main`. O banco **nunca** é enviado — ele é criado no diretório temporário da
primeira requisição.

> Se for usar a CLI (`vercel --prod`), o `.vercelignore` do projeto impede que
> a pasta `data/` (o banco local) e os arquivos de ambiente subam no pacote:
> a CLI envia o conteúdo do disco, não o que está no Git.

```bash
pnpm build          # a Vercel detecta o Next.js e usa `next build`
```

Variáveis de ambiente no painel do projeto:

| Variável | Obrigatória | Para que serve |
|---|---|---|
| `VINCULO_ADMIN_EMAIL` | sim (1ª implantação) | E-mail do usuário inicial, criado quando o banco está vazio |
| `VINCULO_ADMIN_SENHA_HASH` | sim (1ª implantação) | **Hash** da senha do usuário inicial. É a forma recomendada (veja 4.5) |
| `VINCULO_ADMIN_SENHA` | não | Alternativa legada: senha em texto puro. Só é usada se a variável de hash não existir |
| `VINCULO_SESSION_SECRET` | **sim** | Segredo que assina o cookie de sessão (veja 4.3) |
| `VINCULO_DB_PATH` | **não** | Caminho do banco. Sem ela, o sistema usa `/tmp` (efêmero) |
| `NEXT_PUBLIC_VINCULO_EXIBIR_DEMO` | opcional | `true` exibe as credenciais de demonstração na tela de login |

> **Atenção ao `VINCULO_DB_PATH` na Vercel.** Um caminho **relativo** (como
> `data/vinculo.db`) é resolvido a partir da raiz do projeto, que na Vercel é
> `/var/task` — um diretório **somente leitura**. O `mkdir` falha e o sistema
> não sobe. Deixe a variável **sem valor** na Vercel: o próprio código cai
> para `/tmp` e mostra o aviso de armazenamento efêmero na tela.
>
> Só defina `VINCULO_DB_PATH` com um caminho **absoluto** apontando para um
> volume montado (veja 4.2).

Fluxo da primeira implantação:

1. Defina `VINCULO_ADMIN_EMAIL` e `VINCULO_ADMIN_SENHA_HASH` (veja 4.5).
2. Faça o deploy.
3. Acesse `/login` e entre com a senha que você usou para gerar o hash.
4. Troque a senha em **Minha conta**.

O sistema cria o esquema e o usuário inicial automaticamente na primeira
requisição. Não existe senha padrão em produção.

### 4.1 Monitoramento

`GET /api/health` responde sem autenticação:

```json
{
  "ok": true,
  "servico": "vinculo",
  "banco": { "acessivel": true, "efemero": true, "origem": "temporario", "usuarios": 1 }
}
```

Use esse endereço como probe do deploy. O código 503 indica banco
indisponível.

### 4.2 Dados persistentes na Vercel

Para manter os dados entre deploys são necessárias duas coisas:

1. Um **volume persistente** (recurso de plano pago) montado no diretório do
   processo.
2. `VINCULO_DB_PATH` apontando para esse volume, por exemplo
   `/mnt/data/vinculo.db`.

Sem o volume, apague `VINCULO_DB_PATH` e aceite o modo efêmero — o sistema
avisa na tela.

### 4.3 Sessão em serverless (`VINCULO_SESSION_SECRET`)

Em serverless cada instância roda com o **próprio** `/tmp`. Se a sessão
fosse guardada no banco (tabela `sessoes`), ela existiria apenas na instância
que autenticou a pessoa: no primeiro acesso que caísse em outra instância, o
cookie não seria encontrado e a pessoa voltaria para a tela de login — com a
senha correta, sem nenhuma mensagem de erro.

Para evitar isso, defina `VINCULO_SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Com esse segredo, a sessão passa a ser **assinada dentro do cookie**
(HMAC-SHA256): qualquer instância valida a assinatura e reconhece a pessoa
sem consultar o banco. O banco continua sendo a fonte de verdade quando o
usuário existe nele — mudança de papel e desativação passam a valer na hora.

Sem a variável, o sistema volta ao comportamento antigo (sessão no banco),
que é o correto para a máquina da instituição, onde existe um único banco.

### 4.4 Dados de demonstração

Os dados fictícios de demonstração são criados **apenas** pelo comando
`pnpm db:seed`, para uso local. O sistema não semeia nada sozinho: em
produção o banco começa vazio, apenas com o usuário inicial definido no
ambiente (veja 4.5).

### 4.5 Senha do usuário inicial (`VINCULO_ADMIN_SENHA_HASH`)

A senha do usuário inicial deve ser guardada **como hash**, nunca em texto
puro.

O motivo é simples: **o painel da hospedagem mostra o valor de cada variável
de ambiente**. Quem tem acesso ao painel — um administrador da conta, um
membro da equipe, uma captura de tela do próprio deploy — lê a senha em
claro. Com o hash, o mesmo vazamento não dá acesso a nada: o valor exposto
não é a senha, é um resumo irreversível (scrypt), e quem tiver o hash ainda
precisa da senha para entrar.

Gere o hash com:

```bash
echo "minha-senha-forte" | pnpm gen:hash
```

O comando imprime o hash e a linha pronta para colar:

```
VINCULO_ADMIN_SENHA_HASH=scrypt$<salt>$<hash>
```

Cole essa linha no painel da hospedagem, no lugar de `VINCULO_ADMIN_SENHA`.
A variável legada `VINCULO_ADMIN_SENHA` (senha em texto puro) continua
funcionando, mas só é usada quando `VINCULO_ADMIN_SENHA_HASH` não está
definida — e, em produção, o sistema registra um aviso no log enquanto ela
estiver em uso.

**Troca de senha.** O hash do ambiente só vale enquanto o banco estiver
vazio: o usuário inicial só é criado quando o banco ainda não tem nenhum
usuário. O fluxo é:

1. Gere um novo hash (`pnpm gen:hash`);
2. Troque o valor de `VINCULO_ADMIN_SENHA_HASH` no painel;
3. O sistema passa a usar o novo valor quando o banco ainda estiver vazio.

Para trocar a senha de uma conta **que já existe** no banco, use a área
**Minha conta** — é por lá que a troca é feita de verdade.

---

## 5. Variáveis de ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `VINCULO_DB_PATH` | `data/vinculo.db` (implícito) | Caminho do arquivo do banco. Relativo = a partir da raiz do projeto; absoluto = usado como está |
| `VINCULO_ADMIN_EMAIL` | — | E-mail do usuário inicial (usado só quando o banco está vazio) |
| `VINCULO_ADMIN_SENHA_HASH` | — | **Hash** da senha do usuário inicial (`scrypt$<salt>$<hash>`). Gerado com `pnpm gen:hash` — é a forma recomendada (veja 4.5) |
| `VINCULO_ADMIN_SENHA` | — | Alternativa legada: senha do usuário inicial em texto puro (mínimo de 8 caracteres). Só é usada se a variável de hash não existir |
| `VINCULO_SESSION_SECRET` | — | Assina o cookie de sessão. **Obrigatório em serverless com mais de uma instância** |
| `VINCULO_SENHA_SEED` | `vinculo@2026` em desenvolvimento | Senha usada pelo script `db:seed` |
| `NEXT_PUBLIC_VINCULO_EXIBIR_DEMO` | `true` em desenvolvimento | Exibe as credenciais de demonstração na tela de login |
| `NODE_ENV` | `production` | Define cookies `secure` e a Content-Security-Policy |

### 5.1 Como o caminho do banco é resolvido

O sistema **nunca** fica sem banco por causa de um caminho inválido. Na
abertura, ele tenta os candidatos abaixo em ordem e usa o primeiro que abrir
de verdade:

1. `VINCULO_DB_PATH` (absoluto, ou relativo à raiz do projeto);
2. `data/vinculo.db` (padrão do projeto — a máquina da instituição);
3. `<diretório temporário>/vinculo/vinculo.db` (último recurso, efêmero).

Se o caminho configurado falhar, o aviso no log informa a queda e a tela
exibe o alerta de armazenamento efêmero. O endpoint `/api/health` mostra em
`origem` qual candidato está em uso (`configurado`, `data` ou `temporario`).

---

## 6. Diagnóstico

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| `ENOENT: ... mkdir '/var/task/data'` | `VINCULO_DB_PATH` relativo na Vercel (diretório somente leitura) | Apague a variável: o sistema cai para `/tmp` sozinho. Só use caminho absoluto com volume montado |
| Entra e volta para a tela de login | Sessão guardada no banco e a requisição caiu em outra instância | Defina `VINCULO_SESSION_SECRET` (veja 4.3) |
| Sistema aparece vazio na Vercel | Banco efêmero: os dados somem no próximo deploy | Comportamento esperado — use `pnpm db:seed` para o ambiente local ou um volume montado (veja 4.2) |
| Tela branca no login | Schema não aplicado | Acesse `/api/health` e confira `acessivel` |
| Ninguém consegue entrar | Banco sem usuários | Defina `VINCULO_ADMIN_EMAIL` e `VINCULO_ADMIN_SENHA_HASH` (veja 4.5) e recarregue o login |
| Erro de permissão em ação | RBAC aplicado (novo) | Verifique o papel da pessoa em Configurações |
| Build falha com `LayoutProps` | Tipos do Next não gerados | Rode `pnpm typecheck` (o script já executa `next typegen`) |
