// ÚNICO arquivo que você precisa editar.
// Cada chave de MODULES vira go.seudominio.com/<chave>.

/** Domínio onde o Worker responde (sem https://). */
export const SITE = "go.seudominio.com";

export const META = {
  title: "Pacotes Go",
  description: "Módulos Go publicados sob o domínio go.seudominio.com.",
  /** Link do rodapé. Deixe "" para esconder. */
  homepage: "https://seudominio.com",
};

export interface Module {
  /** URL do repositório, ex.: https://github.com/usuario/repo */
  repo: string;
  /** Texto curto mostrado na listagem e na página do módulo. */
  description: string;
  /** Sistema de controle de versão. Padrão: "git". */
  vcs?: "git" | "hg" | "svn" | "bzr" | "fossil";
  /** Branch usada nos links do código-fonte (go-source). Padrão: "main". */
  branch?: string;
  /**
   * Caminho do comando para `go install`.
   * undefined → não mostra `go install`
   * ""        → raiz do módulo (go install go.seudominio.com/mod@latest)
   * "cmd/foo" → subpasta (go install go.seudominio.com/mod/cmd/foo@latest)
   */
  install?: string;
  /** Resolve o import, mas não aparece na listagem. */
  hidden?: boolean;
}

export const MODULES: Record<string, Module> = {
  minhacli: {
    repo: "https://github.com/usuario/minhacli",
    description: "Uma ferramenta de linha de comando de exemplo.",
    install: "",
  },
  outralib: {
    repo: "https://github.com/usuario/outralib",
    description: "Uma biblioteca de exemplo com utilitários de string.",
  },
};
