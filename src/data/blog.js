// Blog posts arrive from the Flaux Surface publisher as one JSON file each in content/blog/ (format: content/blog/README.md).
// Read at build time by Vite; files starting with "_" are drafts and never loaded.
// A bad file throws with its file name, so the build fails and nothing broken goes live.
const files = import.meta.glob(['/content/blog/*.json', '!/content/blog/_*.json'], {
  eager: true,
  import: 'default',
})

const TEXT_FIELDS = ['slug', 'title', 'heroTitle', 'description', 'datePublished', 'image', 'imageAlt']
const isText = (v) => typeof v === 'string' && v.trim() !== ''
const isTextList = (v) => Array.isArray(v) && v.every(isText)

function validate(file, p) {
  const fail = (msg) => {
    throw new Error(`content/blog/${file}: ${msg}`)
  }
  if (!p || typeof p !== 'object') fail('must be a JSON object')
  for (const key of TEXT_FIELDS) if (!isText(p[key])) fail(`"${key}" is missing or empty`)
  if (`${p.slug}.json` !== file) fail(`slug "${p.slug}" must match the file name`)
  // The slug becomes a URL and a folder name in dist/.
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)) fail('slug must be lowercase letters, digits and single hyphens')
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.datePublished)
  const day = d && new Date(Date.UTC(+d[1], +d[2] - 1, +d[3]))
  if (!day || day.getUTCMonth() !== +d[2] - 1 || day.getUTCDate() !== +d[3]) fail('datePublished must be a real date as YYYY-MM-DD')
  if (!p.image.startsWith('/') || p.image.includes('..')) fail('image must be a path under public/, starting with "/"')
  if (!isTextList(p.keywords)) fail('keywords must be a list of phrases')
  if (!Array.isArray(p.sections) || p.sections.length === 0) fail('sections must be a non-empty list')
  p.sections.forEach((s, i) => {
    if (!isText(s?.heading)) fail(`section ${i + 1} needs a heading`)
    if (!isTextList(s.paragraphs)) fail(`section ${i + 1}: paragraphs must be a list of text (may be empty)`)
    if (s.list !== undefined && !isTextList(s.list)) fail(`section ${i + 1}: list must be a list of text`)
    // The publisher allows list-only sections, so a section needs paragraphs or list items, not both.
    if (s.paragraphs.length === 0 && !s.list?.length) fail(`section ${i + 1} has neither paragraphs nor list items`)
  })
  return p
}

// Newest first; same-day posts by title so the order is stable.
export const blogPosts = Object.entries(files)
  .map(([path, post]) => validate(path.split('/').pop(), post))
  .sort((a, b) => b.datePublished.localeCompare(a.datePublished) || a.title.localeCompare(b.title))

export const getBlogPost = (slug) => blogPosts.find((p) => p.slug === slug)

export const postPath = (post) => `/blog/${post.slug}/`

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// WHY no toLocaleDateString: the prerendered HTML is hydrated in the browser, and Node's and the browser's locale
// data can differ, which would cause a hydration mismatch. "2026-12-05" -> "5 December 2026".
export const formatDate = (iso) => {
  const [y, m, d] = iso.split('-')
  return `${+d} ${MONTHS[+m - 1]} ${y}`
}
