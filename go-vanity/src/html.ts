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

const CSS = `
  :root {
    --bg: #f9fafb; --fg: #1f2937; --heading: #111827; --muted: #4b5563;
    --border: #e5e7eb; --card: #ffffff; --link: #007d9c;
    --cmd-bg: #f3f4f6; --badge-bg: #e0f2fe; --badge-fg: #0369a1;
    --btn-bg: #ffffff; --btn-hover: #e5e7eb;
    --shadow: 0 1px 3px rgba(0,0,0,0.05); --shadow-hover: 0 4px 6px -1px rgba(0,0,0,0.1);
    color-scheme: light dark;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #0f172a; --fg: #e5e7eb; --heading: #f9fafb; --muted: #9ca3af;
      --border: #334155; --card: #1e293b; --link: #5ac8e0;
      --cmd-bg: #0b1220; --badge-bg: #0c4a6e; --badge-fg: #bae6fd;
      --btn-bg: #1e293b; --btn-hover: #334155;
      --shadow: 0 1px 3px rgba(0,0,0,0.4); --shadow-hover: 0 4px 6px -1px rgba(0,0,0,0.5);
    }
  }
  * { box-sizing: border-box; }
  body {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: var(--bg); color: var(--fg); line-height: 1.5;
    padding: 3rem 1.5rem; max-width: 760px; margin: 0 auto;
  }
  a { color: var(--link); text-decoration: none; }
  a:hover { text-decoration: underline; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  header { margin-bottom: 2.5rem; border-bottom: 2px solid var(--border); padding-bottom: 1.5rem; }
  h1 { font-size: 2.25rem; color: var(--heading); margin: 0 0 0.5rem 0; line-height: 1.2; overflow-wrap: anywhere; }
  .subtitle { color: var(--muted); font-size: 1.125rem; margin: 0; }
  .back { display: inline-block; margin-bottom: 1rem; font-size: 0.95rem; }
  .list { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
  .card {
    background: var(--card); border: 1px solid var(--border); border-radius: 8px;
    padding: 1.5rem; box-shadow: var(--shadow); transition: transform 0.2s, box-shadow 0.2s;
  }
  .list .card:hover { transform: translateY(-2px); box-shadow: var(--shadow-hover); }
  .card h2 { font-size: 1.25rem; margin: 0 0 0.5rem 0; overflow-wrap: anywhere; }
  .card p { color: var(--muted); font-size: 0.95rem; margin: 0 0 1rem 0; }
  .note { font-size: 0.9rem; }
  .cmd {
    background: var(--cmd-bg); padding: 0.5rem 0.5rem 0.5rem 0.75rem; border-radius: 4px;
    font-size: 0.85rem; display: flex; gap: 0.5rem; align-items: center; margin: 0 0 0.5rem 0;
  }
  .cmd code { flex: 1; min-width: 0; overflow-x: auto; white-space: nowrap; }
  .badge, button[data-copy] { flex-shrink: 0; }
  .badge {
    background: var(--badge-bg); color: var(--badge-fg); font-size: 0.75rem; font-weight: bold;
    padding: 0.125rem 0.5rem; border-radius: 9999px;
  }
  button[data-copy] {
    font: inherit; font-family: system-ui, sans-serif; font-size: 0.75rem; cursor: pointer;
    background: var(--btn-bg); color: var(--fg); border: 1px solid var(--border);
    border-radius: 4px; padding: 0.2rem 0.6rem; min-width: 4.5rem;
  }
  button[data-copy]:hover { background: var(--btn-hover); }
  .links { display: flex; gap: 1.25rem; margin-top: 1rem; font-size: 0.95rem; }
  footer { margin-top: 3rem; color: var(--muted); font-size: 0.875rem; text-align: center; }
`;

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

function layout(opts: { title: string; description: string; head?: string; body: string }): string {
  const footer = META.homepage
    ? `<footer><a href="${esc(META.homepage)}">${esc(META.homepage.replace(/^https?:\/\//, ""))}</a></footer>`
    : "";
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    ${opts.head ?? ""}
    <title>${esc(opts.title)}</title>
    <meta name="description" content="${esc(opts.description)}">
    <style>${CSS}</style>
</head>
<body>
${opts.body}
${footer}
<script>${JS}</script>
</body>
</html>`;
}

function cmdBlock(cmd: string, badge?: string): string {
  const b = badge ? `<span class="badge">${esc(badge)}</span>` : "";
  return `<div class="cmd"><code>${esc(cmd)}</code>${b}<button type="button" data-copy="${esc(cmd)}">Copiar</button></div>`;
}

function moduleDetails(name: string, mod: Module, subpath = ""): string {
  const install = goInstallCmd(name, mod);
  return `<p>${esc(mod.description)}</p>
      ${cmdBlock(goGetCmd(name), mod.vcs ?? "git")}
      ${install ? cmdBlock(install) : ""}
      <div class="links">
        <a href="${esc(docsUrl(name, subpath))}">Documentação</a>
        <a href="${esc(normalizeRepo(mod.repo))}" rel="noopener">Código-fonte</a>
      </div>`;
}

/** Página inicial: lista todos os módulos não ocultos, por nome. */
export function indexPage(): string {
  const cards = Object.entries(MODULES)
    .filter(([, mod]) => !mod.hidden)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([name, mod]) => `    <article class="card">
      <h2><a href="/${esc(name)}">${esc(importPath(name))}</a></h2>
      ${moduleDetails(name, mod)}
    </article>`,
    )
    .join("\n");

  return layout({
    title: `${META.title} - ${SITE}`,
    description: META.description,
    body: `<header>
  <h1>${esc(META.title)}</h1>
  <p class="subtitle">${esc(META.description)}</p>
</header>
<main>
  <div class="list">
${cards || `    <p class="subtitle">Nenhum pacote publicado ainda.</p>`}
  </div>
</main>`,
  });
}

/** Página de um módulo (também atende subpacotes e ?go-get=1). */
export function modulePage(name: string, mod: Module, subpath: string): string {
  const sub = trimSlashes(subpath);
  const note = sub
    ? `<p class="note">Subpacote <code>${esc(`${importPath(name)}/${sub}`)}</code> do módulo abaixo.</p>`
    : "";
  return layout({
    title: `${importPath(name)} - ${META.title}`,
    description: mod.description,
    head: goMeta(name, mod),
    body: `<header>
  <a class="back" href="/">← Todos os pacotes</a>
  <h1><code>${esc(importPath(name))}</code></h1>
</header>
<main>
  <article class="card">
    ${note}
    ${moduleDetails(name, mod, sub)}
  </article>
</main>`,
  });
}

/** Página 404 amigável. */
export function notFoundPage(path: string): string {
  return layout({
    title: `Não encontrado - ${META.title}`,
    description: "Pacote não encontrado.",
    body: `<header>
  <a class="back" href="/">← Todos os pacotes</a>
  <h1>Pacote não encontrado</h1>
  <p class="subtitle">Não existe nenhum módulo em <code>${esc(SITE + path)}</code>.</p>
</header>`,
  });
}
