// Tipagem das variáveis de ambiente usadas pelo projeto (ver .env.example).
interface ImportMetaEnv {
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
