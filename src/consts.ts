export interface GoModule {
  slug: string;
  repoUrl: string;
  vcs?: string;
  descricao: string;
}

export const GO_MODULES: GoModule[] = [
  {
    slug: "modulo-a",
    repoUrl: "https://github.com/usuario/modulo-a",
    vcs: "git",
    descricao: "Este é o primeiro pacote Go customizado."
  },
  {
    slug: "modulo-b",
    repoUrl: "https://github.com/usuario/modulo-b",
    vcs: "git",
    descricao: "Este é o segundo pacote com utilitários de string."
  },
  {
    slug: "modulo-c",
    repoUrl: "https://github.com/usuario/modulo-c",
    vcs: "git",
    descricao: "Este é o terceiro pacote focado em conexões de banco de dados."
  }
];
