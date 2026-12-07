import autoprefixer from 'autoprefixer'
import { defineConfig } from 'astro/config'

import { bootstrap } from './src/libs/astro'
import { getBasePath, getConfig } from './src/libs/config'

const isDev = process.env.NODE_ENV === 'development'

const site = isDev
  ? // In development mode, use the local dev server.
    'http://localhost:9001'
  : // Otherwise, use the `baseURL` value defined in the `config.yml` file (or `AZ_SITE_HOST`, see `src/libs/config.ts`).
    getConfig().baseURL

// https://astro.build/config
export default defineConfig({
  // Arizona Bootstrap: serve the site under `AZ_SITE_BASE_URL` (e.g. `/arizona-bootstrap/<branch>` for fork previews),
  // like the Hugo build. Links built with `getVersionedDocsPath()` or `getSitePath()` include it.
  base: getBasePath() || '/',
  build: {
    assets: `docs/${getConfig().docs_version}/assets`
  },
  integrations: [bootstrap()],
  markdown: {
    smartypants: false,
    syntaxHighlight: 'prism'
  },
  site,
  vite: {
    css: {
      // Bootstrap's docs keep this in `site/postcss.config.cjs`. Here it's inline, because Hugo's PostCSS step (in
      // `site/layouts/partials/stylesheet.html`) would also pick up a config file in `site/` and change its output.
      postcss: {
        plugins: [autoprefixer()]
      },
      preprocessorOptions: {
        scss: {
          // Arizona Bootstrap's Sass imports upstream Bootstrap as `bootstrap/scss/...`.
          loadPaths: ['node_modules'],
          // Match the Hugo build: Bootstrap 5.3's Sass still uses `@import` and global functions.
          silenceDeprecations: ['mixed-decls']
        }
      }
    }
  }
})
