# Migração do backend Wizard para MySQL

## Arquitetura

- Frontend: UOL Host (`https://wizardes.com.br`)
- API: Render (`https://api.wizardes.com.br`)
- Banco: TiDB Cloud Starter (compatível com MySQL)
- Driver: `mysql2/promise`
- O arquivo `wizard.db` original não deve ser enviado ao Git nem apagado.

## 1. Variáveis do Render

Configure no serviço Node do Render:

- `NODE_ENV=production`
- `DB_HOST`: hostname exibido em **Connect > MySQL** no TiDB Cloud
- `DB_PORT=4000`
- `DB_NAME`: nome do banco criado no TiDB Cloud
- `DB_USER`: usuário exibido no TiDB Cloud
- `DB_PASSWORD`: senha cadastrada diretamente no painel do Render
- `DB_SSL_MODE=REQUIRED`
- `DB_SSL_CA_FILE`: caminho do certificado CA do TiDB no serviço do Render
- `JWT_SECRET`: mantenha o segredo atual, desde que tenha 32 caracteres ou mais
- `ADMIN_USER=admin`
- `ADMIN_SENHA`: senha administrativa forte, exclusiva, com pelo menos 12 caracteres
- `CORS_ORIGINS=https://wizardes.com.br,https://www.wizardes.com.br`

Não coloque senhas no Git, em arquivos JavaScript ou em mensagens.

## 2. Dependências

Na pasta do projeto, execute:

```bash
npm install
```

`mysql2` é dependência de produção. `better-sqlite3` fica temporariamente em `devDependencies` apenas para o utilitário de migração. O servidor em produção não importa nem usa SQLite.

## 3. Migração dos dados

O script `migrate-sqlite-to-mysql.js` lê o banco SQLite indicado e grava os registros no MySQL, preservando IDs, hashes bcrypt, relações e timestamps.

Execute no computador que tenha o `wizard.db` original:

```bash
npm run migrate:sqlite -- "C:\caminho\para\wizard.db"
```

No macOS/Linux:

```bash
npm run migrate:sqlite -- "/caminho/para/wizard.db"
```

Antes de executar, configure no ambiente local as mesmas variáveis `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD`. Não escreva a senha no comando nem no histórico do terminal; use variáveis de ambiente temporárias ou um gerenciador de segredos.

**Atenção à conectividade:** o TiDB Cloud exige TLS. Baixe o certificado CA em **Connect > MySQL**, salve-o como `ca-tidb.pem` na raiz deste projeto e configure `DB_SSL_CA_FILE` apontando para ele. O script de migração usa o mesmo módulo `mysql2` do backend e, por isso, mantém o formato de conexão MySQL.

O script:
- cria as tabelas se ainda não existirem;
- não exibe dados pessoais nos logs;
- interrompe se o MySQL já tiver responsáveis ou alunos, para evitar duplicação;
- pode substituir somente as tabelas de escolas/séries quando elas contêm apenas a carga inicial e ainda não há cadastros;
- usa transação;
- confere as quantidades após a cópia;
- não remove nem modifica o `wizard.db` original.

Não execute a migração repetidamente depois de uma cópia bem-sucedida sem antes avaliar o conteúdo do MySQL.

## 4. Deploy e ordem recomendada

1. Crie o cluster Starter no TiDB Cloud e copie os dados em **Connect > MySQL**.
2. Baixe o CA do TiDB como `ca-tidb.pem` e coloque-o na raiz do projeto.
3. Configure as variáveis do TiDB no ambiente local e execute a migração SQLite → TiDB.
4. Configure as mesmas variáveis no Render, incluindo `DB_SSL_CA_FILE`.
5. Faça o deploy do backend atualizado no Render.
6. Publique os arquivos de `public/` na hospedagem UOL, mantendo `api-config.js` junto das páginas.
7. Confirme nos logs do Render que a API inicializou e conectou ao TiDB. Guarde o SQLite original em backup seguro.

Se a conectividade externa da UOL ainda não estiver confirmada, não remova nem desative a implantação atual que usa SQLite. O novo backend exige conexão MySQL no início e não inicia se a conexão falhar.

## 5. Frontend, CORS e cookies

As páginas que usam a API chamam `apiFetch()` definido em `public/api-config.js`. Ele aponta para `https://api.wizardes.com.br` e envia `credentials: 'include'`.

O backend autoriza por padrão `wizardes.com.br` e `www.wizardes.com.br`. Se o frontend for publicado em outro host, adicione a origem exata em `CORS_ORIGINS` no Render.

O cookie `sessao` é HTTP-only, Secure em produção e SameSite=Lax. Como o frontend e a API usam HTTPS no mesmo domínio registrável (`wizardes.com.br`), as chamadas entre subdomínios são same-site, embora sejam cross-origin.

## 6. Administração

A página `admin.html` agora exige autenticação administrativa. Configure `ADMIN_USER` e `ADMIN_SENHA` no Render. O login cria um cookie administrativo HTTP-only separado do cookie dos responsáveis.

As rotas abaixo exigem sessão administrativa válida:
- `GET /admin/cadastros.json`
- `GET /admin/cadastros.xls`
- `GET /admin/cadastros.csv`
- `POST /admin/cadastros/reset`

A rota de reset também valida a origem autorizada. Não compartilhe a senha administrativa.

## 7. Arquivos importantes

- `db.js`: pool MySQL, schema e carga inicial de escolas/séries/links Cielo.
- `server.js`: rotas assíncronas, sessão, CORS e autenticação administrativa.
- `migrate-sqlite-to-mysql.js`: migração pontual dos dados.
- `public/api-config.js`: endereço central da API para o frontend.
- `public/admin.html`: login e painel administrativo.


## Conexão do Render com o TiDB Cloud

No painel do Render, configure os valores copiados em **Connect > MySQL** no TiDB, usando a porta `4000`, `DB_SSL_MODE=REQUIRED` e o caminho do `ca-tidb.pem` incluído no deploy. Mantenha `JWT_SECRET`, `ADMIN_USER` e `ADMIN_SENHA` atuais. O servidor tenta conectar ao banco antes de abrir a porta HTTP; se os dados estiverem errados, o log do Render mostrará o erro de conexão.
