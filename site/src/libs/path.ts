import fs from 'node:fs'
import path from 'node:path'
import { getBasePath, getConfig } from './config'
import { fileURLToPath } from 'node:url'

// The docs directory path relative to the root of the project.
export const docsDirectory = getConfig().docsDir

// A list of all the docs paths that were generated during a build.
const generatedVersionedDocsPaths: string[] = []

export function getVersionedDocsPath(docsPath: string): string {
  const { docs_version } = getConfig()

  const sanitizedDocsPath = docsPath.replace(/^\//, '')

  if (import.meta.env.PROD) {
    generatedVersionedDocsPaths.push(sanitizedDocsPath)
  }

  return `${getBasePath()}/docs/${docs_version}/${sanitizedDocsPath}`
}

// Arizona Bootstrap: prefix a root-relative path (e.g. `/` or `/docs/versions/`) with the base path the site is served
// under (`AZ_SITE_BASE_URL`, see `getBasePath()`). Use this for every link to a page or file of this site that isn't
// built with `getVersionedDocsPath()`, so the site works under a prefix like `/arizona-bootstrap/<branch>`.
export function getSitePath(sitePath: string): string {
  return `${getBasePath()}/${sitePath.replace(/^\//, '')}`
}

// Arizona Bootstrap: whether a URL path is the site's home page. With a base path, Astro gives the home page's
// pathname without a trailing slash (`/base` rather than `/base/`), so compare without it.
export function isHomePath(pathname: string): boolean {
  return pathname.replace(/\/$/, '') === getSitePath('/').replace(/\/$/, '')
}

// Arizona Bootstrap: the file system path of a static file referenced as `/docs/[version]/...`. While Hugo and Astro
// share `site/static/`, the versioned folder keeps Hugo's name (`docs/5.3`) instead of Bootstrap's `docs/[version]`.
export function getStaticVersionedFsPath(staticPath: string): string {
  return staticPath.replace('[version]', getConfig().docs_version)
}

// Validate that all the generated versioned docs paths point to an existing page or asset.
// This is useful to catch typos in docs paths.
// Note: this function is only called during a production build.
// Note: this could at some point be refactored to use Astro list of generated `routes` accessible in the
// `astro:build:done` integration hook. Although as of 03/14/2023, this is not possible due to the route's data only
// containing information regarding the last page generated page for dynamic routes.
// @see https://github.com/withastro/astro/issues/5802
export function validateVersionedDocsPaths(distUrl: URL) {
  const { docs_version } = getConfig()
  const missing = new Set<string>()

  for (const docsPath of generatedVersionedDocsPaths) {
    const sanitizedDocsPath = sanitizeVersionedDocsPathForValidation(docsPath)
    const absoluteDocsPath = fileURLToPath(new URL(path.join('./docs', docs_version, sanitizedDocsPath), distUrl))

    const docsPathExists = fs.existsSync(absoluteDocsPath)

    if (!docsPathExists) {
      missing.add(docsPath)
    }
  }

  // Arizona Bootstrap: report every broken path at once, not just the first.
  if (missing.size > 0) {
    throw new Error(
      `Versioned docs paths were generated but do not point to a valid page or asset: ${[...missing]
        .map((docsPath) => `'${docsPath}'`)
        .join(', ')}.`
    )
  }
}

export function getDocsRelativePath(docsPath: string) {
  // Arizona Bootstrap: resolve `[version]` (see `getStaticVersionedFsPath()`).
  return path.join(docsDirectory, getStaticVersionedFsPath(docsPath))
}

export function getDocsStaticFsPath() {
  return path.join(getDocsFsPath(), 'static')
}

export function getDocsPublicFsPath() {
  return path.join(getDocsFsPath(), 'public')
}

export function getDocsFsPath() {
  return path.join(process.cwd(), docsDirectory)
}

function sanitizeVersionedDocsPathForValidation(docsPath: string) {
  // Remove the hash part of the path if any.
  let sanitizedDocsPath = docsPath.split('#')[0]

  // Append the `index.html` part if the path doesn't have an extension.
  if (!sanitizedDocsPath.includes('.')) {
    sanitizedDocsPath = path.join(sanitizedDocsPath, 'index.html')
  }

  return sanitizedDocsPath
}

// Arizona Bootstrap: the GitHub URL of a source file shown by `<ScssDocs>` or `<JsDocs>`. Bootstrap's files (under
// `node_modules/bootstrap/`) link to Bootstrap's repository at the installed version, Arizona's to this one.
export function getSourceFileUrl(file: string): string {
  const normalizedFile = file.replaceAll('\\', '/')
  const bootstrapPrefix = 'node_modules/bootstrap/'

  if (normalizedFile.startsWith(bootstrapPrefix)) {
    return `https://github.com/twbs/bootstrap/blob/v${getBootstrapVersion()}/${normalizedFile.slice(bootstrapPrefix.length)}`
  }

  const { current_version, repo } = getConfig()

  return `${repo}/blob/v${current_version}/${normalizedFile}`
}

function getBootstrapVersion(): string {
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'node_modules/bootstrap/package.json'), 'utf8')
  ) as { version: string }

  return packageJson.version
}
