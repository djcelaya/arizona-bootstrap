import type { HTMLAttributes } from 'astro/types'
import { getVersionedDocsPath } from '@libs/path'

// Arizona Bootstrap: link the compiled Arizona Bootstrap CSS and JS from `dist/` (copied to `/docs/<version>/dist/`),
// like the Hugo `stylesheet.html` and `scripts.html` partials. No SRI hashes: the `cdn.*_hash` values in `config.yml`
// are for the released CDN files, which a branch build doesn't match.
export function getVersionedBsCssProps() {
  const bsCssLinkHref = `/dist/css/arizona-bootstrap${import.meta.env.PROD ? '.min' : ''}.css`

  const bsCssLinkProps: HTMLAttributes<'link'> = {
    href: getVersionedDocsPath(bsCssLinkHref),
    rel: 'stylesheet'
  }

  return bsCssLinkProps
}

export function getVersionedBsJsProps() {
  const bsJsScriptSrc = `/dist/js/arizona-bootstrap.bundle${import.meta.env.PROD ? '.min' : ''}.js`

  const bsJsLinkProps: HTMLAttributes<'script'> = {
    src: getVersionedDocsPath(bsJsScriptSrc)
  }

  return bsJsLinkProps
}
