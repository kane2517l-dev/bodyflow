import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import {createHash} from 'node:crypto';
import path from 'path';
import {fileURLToPath} from 'node:url';
import {defineConfig, type ResolvedConfig} from 'vite';

const configDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(() => {
  let resolvedConfig: ResolvedConfig;
  return {
    base: '/',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into the configured output directory so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        configResolved(config: ResolvedConfig) {
          resolvedConfig = config;
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(resolvedConfig.root, resolvedConfig.build.outDir);
          const srcAssets = path.resolve(resolvedConfig.root, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'bodyflow-precache',
        apply: 'build',
        closeBundle(error?: Error) {
          if (error) return;
          const out = path.resolve(resolvedConfig.root, resolvedConfig.build.outDir);
          if (!fs.existsSync(path.join(out, 'sw.js'))) return; // Fixture roots may not provide a worker.
          const files: string[] = [];
          const visit = (dir: string) => {
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
              const full = path.join(dir, entry.name);
              if (entry.isDirectory()) visit(full);
              else if (!['sw.js', 'CNAME'].includes(entry.name) && !entry.name.endsWith('.map')) files.push(path.relative(out, full).split(path.sep).join('/'));
            }
          };
          visit(out);
          files.sort();
          const hash = createHash('sha256');
          for (const file of files) { hash.update(file); hash.update(fs.readFileSync(path.join(out, file))); }
          const base = resolvedConfig.base;
          if (!base.startsWith('/') || !base.endsWith('/')) throw new Error('Offline precache requires an absolute path base ending in /');
          const urls = files.map(file => `${base}${file}`);
          const worker = fs.readFileSync(path.join(out, 'sw.js'), 'utf8')
            .replace('__BUILD_REVISION__', hash.digest('hex').slice(0, 16))
            .replace('__PRECACHE_URLS__', JSON.stringify(urls))
            .replace('__SHELL_URL__', JSON.stringify(`${base}index.html`));
          fs.writeFileSync(path.join(out, 'sw.js'), worker);
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(configDir, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
