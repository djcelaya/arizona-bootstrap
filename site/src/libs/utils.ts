import { slug } from 'github-slugger'
import fromMarkdown from 'mdast-util-from-markdown'
import toString from 'mdast-util-to-string'
import { remark } from 'remark'
import remarkHtml from 'remark-html'

export function capitalizeFirstLetter(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

// Arizona Bootstrap: like Hugo's `title` function, which the Hugo docs use on color names. Each word starts with a
// capital letter, and a hyphen starts a new word (`sonoran-red` becomes `Sonoran-Red`).
export function titleCase(str: string) {
  return str.replace(/(^|[\s-])(\w)/g, (_match, separator: string, letter: string) => separator + letter.toUpperCase())
}

export function getSequence(start: number, end: number, step = 1) {
  const sequence = []

  for (let i = start; i <= end; i += step) {
    sequence.push(i)
  }

  return sequence
}

// This function is used in the docs sidebar to generate partial slugs and properly order the sidebar entries and also
// to generate docs frontmatter sections slugs.
// Note: this should be refactored and removed, the sidebar ordering defined in `site/data/sidebar.yml` should not rely
// on slugified custom titles that are expected to generate a string matching the actual file names on disk, this is
// error prone. Instead, custom sidebar titles should be defined in the frontmatter of the MDX files when needed and
// `site/data/sidebar.yml` should only reference the actual file names and slug extracted from the docs content
// collection. Same goes for the docs frontmatter sections.
export function getSlug(str: string) {
  return slug(str).replace(/--+/g, '-')
}

export function trimLeadingAndTrailingSlashes(str: string) {
  return str.replace(/^\/+|\/+$/g, '')
}

export function stripMarkdown(str: string) {
  return toString(fromMarkdown(str))
}

export function processMarkdownToHtml(markdown: string): string {
  // Use remark to process markdown to HTML
  // Arizona Bootstrap: keep inline HTML (e.g. the "Custom Arizona Bootstrap Component" badge in page descriptions), like
  // Hugo's `markdownify`. The input is our own front matter, so it doesn't need sanitizing.
  const result = remark().use(remarkHtml, { sanitize: false }).processSync(markdown)
  return result.toString()
}
