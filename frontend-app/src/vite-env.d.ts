/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Базовый адрес ASP.NET Core API, например http://localhost:5164. */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
