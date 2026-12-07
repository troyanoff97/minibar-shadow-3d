/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BASE_PATH?: string;
  readonly VITE_SITE_URL?: string;
  readonly VITE_INDEXABLE?: string;
  readonly VITE_METRICA_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
