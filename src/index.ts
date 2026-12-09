import { indexPage, modulePage, notFoundPage } from "./html";
import { MODULES } from "./modules";

const CACHE_OK = "public, max-age=300, s-maxage=3600";

function respond(request: Request, body: string, status: number, contentType: string): Response {
  const headers = new Headers({
    "content-type": contentType,
    "x-content-type-options": "nosniff",
  });
  if (status === 200) headers.set("cache-control", CACHE_OK);
  return new Response(request.method === "HEAD" ? null : body, { status, headers });
}

const html = (request: Request, body: string, status = 200) =>
  respond(request, body, status, "text/html; charset=utf-8");

export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed\n", {
        status: 405,
        headers: { allow: "GET, HEAD", "content-type": "text/plain; charset=utf-8" },
      });
    }

    const { pathname } = new URL(request.url);

    if (pathname === "/") return html(request, indexPage());

    if (pathname === "/robots.txt") {
      return respond(request, "User-agent: *\nAllow: /\n", 200, "text/plain; charset=utf-8");
    }

    // /<modulo> ou /<modulo>/<qualquer/subcaminho>: o mesmo HTML para o
    // navegador e para ?go-get=1, sempre com a raiz do módulo na go-import.
    const [name = "", ...rest] = pathname.split("/").filter(Boolean);
    const mod = Object.hasOwn(MODULES, name) ? MODULES[name] : undefined;
    if (!mod) return html(request, notFoundPage(pathname), 404);

    return html(request, modulePage(name, mod, rest.join("/")));
  },
} satisfies ExportedHandler;
