// Servidor de desenvolvimento só com Bun, sem Wrangler nem Miniflare.
// Uso: bun run dev:bun
//
// O `wrangler dev` não funciona com o Wrangler rodando dentro do Bun (responde
// 503). Como este Worker não usa bindings, o Bun.serve consegue chamar o mesmo
// `fetch` do src/index.ts. O runtime é o do Bun, não o workerd do Cloudflare:
// antes do deploy, confira com `wrangler dev` usando Node.js.
import { plugin } from "bun";

// Gera build/tailwind.css (a cada reinício do `bun --watch`).
const css = Bun.spawnSync([process.execPath, "run", "build:css"], { stdout: "inherit", stderr: "inherit" });
if (css.exitCode !== 0) process.exit(css.exitCode ?? 1);

// Importa arquivos .css como texto, como faz a regra `Text` do wrangler.jsonc.
plugin({
  name: "css-as-text",
  setup(build) {
    build.onLoad({ filter: /\.css$/ }, async ({ path }) => ({
      contents: `export default ${JSON.stringify(await Bun.file(path).text())};`,
      loader: "js",
    }));
  },
});

const { default: worker } = await import("../src/index.ts");

const port = Number(process.env.PORT ?? 8787);
const server = Bun.serve({
  port,
  fetch: (request) => worker.fetch(request, {}, {} as ExecutionContext),
});
console.log(`Pronto em http://localhost:${server.port}`);
