
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { words, wordsChunk } from './scripts/words.mjs';
import { chunkOf } from './scripts/chunks.mjs';
import fs from 'node:fs';
import path from 'node:path';

// belluh.com/.well-known: the files that let links open the iOS and Android apps, when their ids are set
function appLinks(env: Record<string, string>) {
  let outDir = 'dist';
  return {
    name: 'belluh-app-links',
    configResolved(c: any) { outDir = c.build.outDir; },
    async closeBundle() {
      const { appleAssociation, androidAssetLinks } = await import('./scripts/native-links.mjs');
      const apple = appleAssociation(env.BELLUH_APPLE_TEAM_ID), android = androidAssetLinks(env.BELLUH_ANDROID_CERT_SHA256);
      if (!apple && !android) return;
      const dir = path.resolve(outDir, '.well-known');
      fs.mkdirSync(dir, { recursive: true });
      if (apple) fs.writeFileSync(path.join(dir, 'apple-app-site-association'), JSON.stringify(apple));
      if (android) fs.writeFileSync(path.join(dir, 'assetlinks.json'), JSON.stringify(android));
    },
  };
}

// Which script holds which module, for scripts/prerender.mjs: each page's HTML names exactly the files it needs
function chunkMap() {
  return {
    name: 'belluh-chunk-map', apply: 'build' as const,
    generateBundle(this: any, _o: unknown, bundle: Record<string, any>) {
      const files: Record<string, { imports: string[]; css: string[] }> = {}, modules: Record<string, string> = {};
      for (const c of Object.values(bundle)) if (c.type === 'chunk') {
        files[c.fileName] = { imports: c.imports, css: [...(c.viteMetadata?.importedCss ?? [])] };
        for (const id of Object.keys(c.modules)) {
          const word = /^\0virtual:belluh-words\/(.+)$/.exec(id)?.[1], file = id.split('?')[0].replace(/\\/g, '/');
          if (word) modules[`words:${word}`] = c.fileName;
          else if (file.startsWith(`${__dirname}/src/`) || file === `${__dirname}/index.tsx`) modules[file.slice(__dirname.length + 1)] = c.fileName;
        }
      }
      this.emitFile({ type: 'asset', fileName: '.vite/chunks.json', source: JSON.stringify({ files, modules }) });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, (process as any).cwd(), '');
  
  // The Gemini key is never bundled: AI runs through the gemini-proxy server function.
  
  // Music Provider Keys
  const spotifyClientId = env.VITE_SPOTIFY_CLIENT_ID || '';
  const appleDeveloperToken = env.VITE_APPLE_DEVELOPER_TOKEN || '';

  return {
    // Each visitor gets their own language's words (scripts/words.mjs)
    plugins: [words(), react(), chunkMap(), appLinks(env)],
    build: {
      rollupOptions: { output: { manualChunks: (id: string) => wordsChunk(id) ?? (/\/node_modules\/(react|react-dom|scheduler)\//.test(id) ? 'react' : chunkOf(id)) } },
    },
    // Emojis instead of line icons, everywhere (see src/lib/emojiIcons.tsx)
    resolve: { alias: { 'lucide-react': path.resolve(__dirname, 'src/lib/emojiIcons.tsx') } },
    // Belluh Memory's understanding worker loads its models with dynamic imports, so workers are ES modules
    worker: { format: 'es' },
    // ...and its model runtime finds its wasm by URL, which dev-time pre-bundling would break
    optimizeDeps: { exclude: ['@huggingface/transformers', 'onnxruntime-web'] },
    // This defines process.env variables globally for the browser at BUILD time.
    define: {
      'process.env.NEXT_PUBLIC_SUPABASE_URL': JSON.stringify(env.NEXT_PUBLIC_SUPABASE_URL),
      'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': JSON.stringify(env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      'process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
      'process.env.VITE_SPOTIFY_CLIENT_ID': JSON.stringify(spotifyClientId),
      'process.env.VITE_APPLE_DEVELOPER_TOKEN': JSON.stringify(appleDeveloperToken),
    },
  };
});
