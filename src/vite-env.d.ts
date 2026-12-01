/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  /** Comma-separated GitHub usernames whose imported repos may use allow-same-origin. */
  readonly VITE_TRUSTED_GITHUB_OWNERS?: string;
}

declare module 'virtual:static-games' {
  const games: { slug: string; title: string; url: string }[];
  export default games;
}
