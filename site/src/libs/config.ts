import fs from 'node:fs'
import * as yaml from 'js-yaml'
import { z } from 'zod'
import { zPrefixedVersionSemver, zVersionMajorMinor, zVersionSemver } from './validation'

// The config schema used to validate the config file content and ensure all values required by the site are valid.
// Arizona Bootstrap: Bootstrap-only keys (`analytics`, `blog`, `opencollective`, `swag`, `x`, the RTL CDN files) are
// removed, `algolia` is optional (Arizona has no keys, so search is hidden), and Arizona's own keys are added. The
// optional placeholder keys are Bootstrap values that unported Bootstrap pages still read (see `config.yml`).
const configSchema = z.object({
  algolia: z
    .object({
      api_key: z.string(),
      app_id: z.string(),
      index_name: z.string()
    })
    .optional(),
  anchors: z.object({
    min: z.number(),
    max: z.number()
  }),
  authors: z.string(),
  az_quickstart: z.string().url(),
  azdigital: z.string().url(),
  baseURL: z.string().url(),
  blog: z.string().url().optional(),
  cdn: z.object({
    css: z.string().url(),
    css_hash: z.string(),
    js: z.string().url(),
    js_hash: z.string(),
    js_bundle: z.string().url(),
    js_bundle_hash: z.string(),
    jquery: z.string().url(),
    jquery_hash: z.string(),
    popper: z.string().url(),
    popper_esm: z.string().url(),
    popper_hash: z.string(),
    css_rtl: z.string().url().optional(),
    css_rtl_hash: z.string().optional()
  }),
  color_mode: z.enum(['light', 'dark', 'auto']),
  current_version: zVersionSemver,
  current_ruby_version: zVersionSemver,
  description: z.string(),
  docs_version: zVersionMajorMinor,
  docsDir: z.string(),
  download: z.object({
    source: z.string().url(),
    dist: z.string().url().optional(),
    dist_examples: z.string().url().optional()
  }),
  enable_color_mode_toggler: z.boolean(),
  github_org: z.string().url(),
  icons: z.string(),
  repo: z.string().url(),
  rfs_version: zPrefixedVersionSemver,
  subtitle: z.string(),
  title: z.string(),
  toc: z.object({
    min: z.number(),
    max: z.number()
  }),
  x: z.string().optional()
})

let config: Config | undefined

// A helper to get the config loaded fom the `config.yml` file. If the config does not match the `configSchema`, an
// error is thrown to indicate that the config file is invalid and some action is required.
export function getConfig(): Config {
  if (config) {
    // Returns the config if it has already been loaded.
    return config
  }

  try {
    // Load the config from the `config.yml` file.
    // Arizona Bootstrap: fill in the same placeholders as `hugo_template.yml` first (see `fillPlaceholders()`).
    const rawConfig = yaml.load(fillPlaceholders(fs.readFileSync('./config.yml', 'utf8'))) as Record<string, any>

    // Arizona Bootstrap: the SRI hashes live in `hugo_template.yml`, where `npm run release-sri` updates them.
    const hugoCdn = (yaml.load(fs.readFileSync('./hugo_template.yml', 'utf8')) as any).params.cdn as Record<string, string>

    for (const [key, value] of Object.entries(rawConfig.cdn as Record<string, string>)) {
      if (value === '{{from_hugo_template}}') {
        rawConfig.cdn[key] = hugoCdn[key]
      }
    }

    // Arizona Bootstrap: the host comes from `AZ_SITE_HOST`, like the Hugo build (see
    // `scripts/create-hugo-config.sh`), so previews get absolute URLs (canonical, sitemap, social) on their own host.
    if (process.env.AZ_SITE_HOST) {
      rawConfig.baseURL = process.env.AZ_SITE_HOST
    }

    // Parse the config using the config schema to validate its content and get back a fully typed config object.
    config = configSchema.parse(rawConfig)

    return config
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('The `config.yml` file content is invalid:', error.issues)
    }

    throw new Error('Failed to load configuration from `config.yml`', { cause: error })
  }
}

// Arizona Bootstrap: replace the `{{az_*}}` placeholders the same way `scripts/create-hugo-config.sh` does for
// `hugo_template.yml`: from `AZ_VERSION`, `AZ_SHORT_VERSION` and `AZ_SITE_BASE_URL`, with the versions defaulting to
// `package.json`.
function fillPlaceholders(text: string): string {
  const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8')) as {
    config: { version_short: string }
    version: string
  }

  const values: Record<string, string> = {
    az_short_version: process.env.AZ_SHORT_VERSION || packageJson.config.version_short,
    az_site_base_url: getBasePath(),
    az_version: process.env.AZ_VERSION || packageJson.version
  }

  return text.replace(/{{(az_[a-z_]+)}}/g, (match, name: string) => values[name] ?? match)
}

// Arizona Bootstrap: the path prefix the site is served under, from `AZ_SITE_BASE_URL`, like the Hugo build. For
// example `/arizona-bootstrap/my-branch` for a fork preview. Empty when the site is served from the root. Always
// starts with a slash and never ends with one, so it can be put in front of any root-relative path.
export function getBasePath(): string {
  const base = (process.env.AZ_SITE_BASE_URL ?? '').replace(/\/+$/, '')

  if (base === '') {
    return ''
  }

  return base.startsWith('/') ? base : `/${base}`
}

type Config = z.infer<typeof configSchema>
