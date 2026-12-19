/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_API_TOKEN: string;
  /** Opcional: host da Api do graduado. Ausente, as rotas `/api/site/` saem na mesma origem. */
  readonly VITE_SITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
