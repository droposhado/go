# go-vanity

Worker do Cloudflare que serve os *vanity imports* dos módulos Go em
`go.seudominio.com`, por exemplo:

```bash
go install go.seudominio.com/minhacli@latest
```

Ele roda separado do site Astro: não usa o adapter `@astrojs/cloudflare`, nem
Cloudflare Pages, nem static assets. O site e o build dele não mudam.

## O que o Worker faz

O `go get`, o `go install` e o proxy.golang.org fazem um GET em
`https://go.seudominio.com/<caminho>?go-get=1` e leem a meta tag `go-import`
para descobrir onde está o código. O Worker devolve essa meta tag e também a
`go-source`, que o pkg.go.dev usa para montar os links do código-fonte.

| Rota | Resposta |
| --- | --- |
| `GET /` | Lista todos os módulos (menos os `hidden`), em ordem de nome |
| `GET /<modulo>` | Página do módulo, com `go-import` e `go-source` no `<head>` |
| `GET /<modulo>/<subcaminho>` | A mesma página. A `go-import` aponta sempre para a **raiz** do módulo |
| `?go-get=1` | Mesma resposta do navegador, sem redirect |
| Módulo inexistente | Página 404 |
| `/robots.txt` | `User-agent: *` / `Allow: /` |
| Método diferente de GET/HEAD | 405 com header `allow: GET, HEAD` |

As respostas 200 vão com `cache-control: public, max-age=300, s-maxage=3600`.

## Configuração

### 1. `src/modules.ts`

É o único arquivo que você precisa editar no dia a dia:

- `SITE`: o domínio do Worker (sem `https://`).
- `META`: título, descrição e `homepage` da página inicial. Com `homepage: ""`, o link do rodapé some.
- `MODULES`: um item por módulo. A chave é o nome que vem depois do domínio.

```ts
export const MODULES: Record<string, Module> = {
  minhacli: {
    repo: "https://github.com/usuario/minhacli",
    description: "Uma ferramenta de linha de comando.",
    install: "",
  },
};
```

| Campo | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `repo` | `string` | obrigatório | URL do repositório. O `/` e o `.git` do final são removidos |
| `description` | `string` | obrigatório | Texto da listagem e da página do módulo |
| `vcs` | `"git" \| "hg" \| "svn" \| "bzr" \| "fossil"` | `"git"` | Sistema de controle de versão |
| `branch` | `string` | `"main"` | Branch usada nos links da `go-source` |
| `install` | `string` | `undefined` | `undefined`: não mostra `go install`. `""`: instala a raiz do módulo. `"cmd/foo"`: instala essa subpasta |
| `hidden` | `boolean` | `false` | O import continua funcionando, mas o módulo não aparece na listagem |

### 2. `wrangler.jsonc`

Troque `go.seudominio.com` em `routes` pelo seu subdomínio. Com
`"custom_domain": true`, o Wrangler cria o registro DNS e o certificado HTTPS
no deploy. Para isso, o domínio tem que estar no Cloudflare e o subdomínio não
pode já ter outro registro DNS.

### 3. `go.mod` de cada repositório

O `go.mod` de cada módulo tem que declarar o caminho novo, senão o Go recusa
o download:

```go
module go.seudominio.com/minhacli
```

Os imports internos do próprio repositório também passam a usar esse caminho,
por exemplo `go.seudominio.com/minhacli/internal/foo`.

## Comandos

Instalar as dependências:

```bash
npm install
```

Rodar localmente (abre em `http://localhost:8787`):

```bash
npm run dev
```

Verificar os tipos:

```bash
npm run typecheck
```

Publicar (na primeira vez, o Wrangler pede login no Cloudflare):

```bash
npm run deploy
```

Testar depois do deploy:

```bash
curl -s "https://go.seudominio.com/minhacli?go-get=1" | grep go-import
```

```bash
go install go.seudominio.com/minhacli@latest
```

## Dentro do repositório do site Astro

Coloque a pasta `go-vanity/` na raiz do repositório do site. Ela tem o próprio
`package.json`, então as dependências dela não se misturam com as do site.

Se quiser, adicione atalhos no `package.json` do site:

```json
{
  "scripts": {
    "go:dev": "npm --prefix go-vanity run dev",
    "go:deploy": "npm --prefix go-vanity run deploy"
  }
}
```

Para rodar `npm run go:dev` ou `npm run go:deploy`, instale as dependências da
pasta uma vez com `npm --prefix go-vanity install`.

**Deploy automático com Workers Builds:** no painel do Cloudflare, crie um
segundo Worker ligado ao mesmo repositório do GitHub e coloque
`go-vanity` em *Root directory*. O comando de deploy é `npx wrangler deploy`.
Assim, cada push publica o Worker, e o projeto do site continua como está.

**`astro check`:** o `tsconfig.json` do site inclui `**/*`. Se você usa
`astro check`, ele também vai ler `go-vanity/` com as configurações do site e
reclamar dos tipos do Cloudflare. Para evitar isso, adicione `"go-vanity"` ao
`exclude` do `tsconfig.json` do site. O `astro build` não é afetado.
