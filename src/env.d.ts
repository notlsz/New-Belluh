/// <reference types="vite/client" />

// The words' index the site's build writes (scripts/words.mjs)
declare module 'virtual:belluh-words' {
  export const GROUP_OF: Record<string, string>;
  export const PACKS: Record<string, Record<string, () => Promise<{ default: unknown }>>>;
}
