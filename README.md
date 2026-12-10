# go-vanity

Worker do Cloudflare que serve os *vanity imports* dos módulos Go em
`go.seudominio.com`, por exemplo:

```bash
go install go.seudominio.com/minhacli@latest
```

É um Worker sem static assets: o HTML é gerado no próprio Worker e o CSS
(Tailwind CSS v4 com daisyUI 5) é embutido em cada página.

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

## Estilo (Tailwind + daisyUI)

| Arquivo | Para quê |
| --- | --- |
| `src/styles.css` | Entrada do Tailwind: carrega o daisyUI e define os temas `goclaro` e `goescuro` |
| `src/html.ts` | Templates com as classes do Tailwind e do daisyUI |
| `build/tailwind.css` | CSS gerado (fica fora do git). Não edite |

O tema escuro entra sozinho quando o sistema está em modo escuro. Para mudar
cores, edite as variáveis `--color-*` em `src/styles.css`.

O `wrangler dev` e o `wrangler deploy` geram o CSS com o `tailwindcss` antes
de subir o Worker (veja `build` em `wrangler.jsonc`). O comando não depende de
npm nem de Bun, mas precisa que o Wrangler seja chamado pelo gerenciador de
pacotes (`npm run`, `npx`, `bun run`, `bunx`), que põe `node_modules/.bin` no
PATH. Um `wrangler` instalado globalmente não encontra o `tailwindcss`.

O Wrangler importa o CSS gerado como texto (veja `rules`) e o Worker o coloca
num `<style>` em cada página. Para gerar o CSS à mão:

```bash
npm run build:css
```

## Comandos

Os comandos abaixo usam npm. Com Bun, troque `npm install` por `bun install`,
`npm run` por `bun run` e `npx` por `bunx`.

O `wrangler dev` precisa do Node.js 22.12 ou mais novo. Sem Node, ele sobe,
mas responde 503 a todas as requisições, porque o Miniflare não consegue
encaminhar requisições quando roda dentro do Bun. O `wrangler deploy` funciona
só com Bun.

Para desenvolver só com Bun, sem Node, use:

```bash
bun run dev:bun
```

Ele gera o CSS e serve o Worker com o `Bun.serve` em `http://localhost:8787`
(mude com `PORT=3000 bun run dev:bun`). O servidor reinicia quando algum
arquivo `.ts` muda. Se você mudar só o `src/styles.css`, reinicie o servidor
para regerar o CSS. Esse modo roda no Bun, não no workerd, o runtime do
Cloudflare. Ele serve para ver as páginas, mas antes do deploy confira com o
`wrangler dev` usando Node.

Instalar as dependências:

```bash
npm install
```

Rodar localmente (abre em `http://localhost:8787` e regera o CSS quando algo
em `src/` muda):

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

## Deploy automático com Workers Builds

No painel do Cloudflare, crie um Worker ligado a este repositório do GitHub.
Deixe *Root directory* como `/` e use `npx wrangler deploy` como comando de
deploy. O Wrangler instala as dependências e gera o CSS antes de publicar, e
cada push publica uma versão nova.
