import css from "../build/tailwind.css";
import { META, MODULES, SITE, type Module } from "./modules";

/** Escapa um valor para uso seguro em texto ou atributo HTML. */
export function esc(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Remove "/" final e ".git" da URL do repositório. */
function normalizeRepo(repo: string): string {
  return repo.trim().replace(/\/+$/, "").replace(/\.git$/, "").replace(/\/+$/, "");
}

function importPath(name: string): string {
  return `${SITE}/${name}`;
}

function trimSlashes(path: string): string {
  return path.replace(/^\/+|\/+$/g, "");
}

function goGetCmd(name: string): string {
  return `go get ${importPath(name)}`;
}

function goInstallCmd(name: string, mod: Module): string | null {
  if (mod.install === undefined) return null;
  const sub = trimSlashes(mod.install);
  return `go install ${importPath(name)}${sub ? `/${sub}` : ""}@latest`;
}

function docsUrl(name: string, subpath = ""): string {
  const sub = trimSlashes(subpath);
  return `https://pkg.go.dev/${importPath(name)}${sub ? `/${sub}` : ""}`;
}

/** Metas go-import e go-source. O prefixo é sempre a raiz do módulo. */
export function goMeta(name: string, mod: Module): string {
  const path = importPath(name);
  const repo = normalizeRepo(mod.repo);
  const vcs = mod.vcs ?? "git";
  const branch = mod.branch ?? "main";
  const source = `${path} ${repo} ${repo}/tree/${branch}{/dir} ${repo}/blob/${branch}{/dir}/{file}#L{line}`;
  return [
    `<meta name="go-import" content="${esc(`${path} ${vcs} ${repo}`)}">`,
    `<meta name="go-source" content="${esc(source)}">`,
  ].join("\n    ");
}

const JS = `
  document.addEventListener("click", function (e) {
    var b = e.target instanceof Element ? e.target.closest("button[data-copy]") : null;
    if (!b || !navigator.clipboard) return;
    navigator.clipboard.writeText(b.getAttribute("data-copy") || "").then(function () {
      if (!b.dataset.label) b.dataset.label = b.textContent || "Copiar";
      b.textContent = "Copiado";
      clearTimeout(b._t);
      b._t = setTimeout(function () { b.textContent = b.dataset.label; }, 1200);
    });
  });
`;

const LINK = "link link-primary link-hover";

function layout(opts: { title: string; description: string; head?: string; body: string }): string {
  const footer = META.homepage
    ? `<footer class="footer footer-center mt-12 text-sm"><a class="${LINK}" href="${esc(META.homepage)}">${esc(META.homepage.replace(/^https?:\/\//, ""))}</a></footer>`
    : "";
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    ${opts.head ?? ""}
    <title>${esc(opts.title)}</title>
    <meta name="description" content="${esc(opts.description)}">
    <style>${css}</style>
</head>
<body class="min-h-screen bg-base-200 text-base-content leading-normal">
<div class="mx-auto max-w-[760px] px-6 py-12">
${opts.body}
${footer}
</div>
<script>${JS}</script>
</body>
</html>`;
}

function header(inner: string): string {
  return `<header class="mb-10 border-b-2 border-base-300 pb-6">\n${inner}\n</header>`;
}

function cmdBlock(cmd: string, badge?: string): string {
  const b = badge ? `<span class="badge badge-sm badge-soft badge-info shrink-0 font-bold">${esc(badge)}</span>` : "";
  return `<div class="mb-2 flex items-center gap-2 rounded-field bg-neutral py-2 pr-2 pl-3 text-sm text-neutral-content">
        <code class="min-w-0 flex-1 overflow-x-auto font-mono whitespace-nowrap">${esc(cmd)}</code>${b}
        <button type="button" class="btn btn-xs shrink-0 min-w-18 border-base-300 bg-base-100 font-normal" data-copy="${esc(cmd)}">Copiar</button>
      </div>`;
}

function moduleDetails(name: string, mod: Module, subpath = ""): string {
  const install = goInstallCmd(name, mod);
  return `<p class="mb-4 text-[0.95rem] text-base-content/70">${esc(mod.description)}</p>
      ${cmdBlock(goGetCmd(name), mod.vcs ?? "git")}
      ${install ? cmdBlock(install) : ""}
      <div class="mt-4 flex gap-5 text-[0.95rem]">
        <a class="${LINK}" href="${esc(docsUrl(name, subpath))}">Documentação</a>
        <a class="${LINK}" href="${esc(normalizeRepo(mod.repo))}" rel="noopener">Código-fonte</a>
      </div>`;
}

const CARD = "card card-border border-base-300 bg-base-100 shadow-sm";

/** Página inicial: lista todos os módulos não ocultos, por nome. */
export function indexPage(): string {
  const cards = Object.entries(MODULES)
    .filter(([, mod]) => !mod.hidden)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([name, mod]) => `    <article class="${CARD} transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div class="card-body gap-0 p-6">
      <h2 class="mb-2 text-xl font-bold break-all"><a class="${LINK}" href="/${esc(name)}">${esc(importPath(name))}</a></h2>
      ${moduleDetails(name, mod)}
      </div>
    </article>`,
    )
    .join("\n");

  return layout({
    title: `${META.title} - ${SITE}`,
    description: META.description,
    body: `${header(`  <h1 class="mb-2 text-4xl leading-tight font-bold">${esc(META.title)}</h1>
  <p class="text-lg text-base-content/70">${esc(META.description)}</p>`)}
<main>
  <div class="grid grid-cols-[minmax(0,1fr)] gap-6">
${cards || `    <p class="text-lg text-base-content/70">Nenhum pacote publicado ainda.</p>`}
  </div>
</main>`,
  });
}

/** Página de um módulo (também atende subpacotes e ?go-get=1). */
export function modulePage(name: string, mod: Module, subpath: string): string {
  const sub = trimSlashes(subpath);
  const note = sub
    ? `<p class="mb-4 text-sm text-base-content/70">Subpacote <code class="font-mono">${esc(`${importPath(name)}/${sub}`)}</code> do módulo abaixo.</p>`
    : "";
  return layout({
    title: `${importPath(name)} - ${META.title}`,
    description: mod.description,
    head: goMeta(name, mod),
    body: `${header(`  <a class="${LINK} mb-4 inline-block" href="/">← Todos os pacotes</a>
  <h1 class="text-4xl leading-tight font-bold break-all"><code class="font-mono">${esc(importPath(name))}</code></h1>`)}
<main>
  <article class="${CARD}">
    <div class="card-body gap-0 p-6">
    ${note}
    ${moduleDetails(name, mod, sub)}
    </div>
  </article>
</main>`,
  });
}

/** Página 404 amigável. */
export function notFoundPage(path: string): string {
  return layout({
    title: `Não encontrado - ${META.title}`,
    description: "Pacote não encontrado.",
    body: header(`  <a class="${LINK} mb-4 inline-block" href="/">← Todos os pacotes</a>
  <h1 class="mb-2 text-4xl leading-tight font-bold">Pacote não encontrado</h1>
  <p class="text-lg text-base-content/70">Não existe nenhum módulo em <code class="font-mono">${esc(SITE + path)}</code>.</p>`),
  });
}
