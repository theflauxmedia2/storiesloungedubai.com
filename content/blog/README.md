# Blog posts (Stories Lounge Dubai)

One file per post: `content/blog/<slug>.json`, written by the Flaux Surface publisher. Commit it to `main` and the
`deploy` workflow builds the site and publishes it (Hostinger serves the `hostinger` branch). No other file needs
changing: the post page, the /blog list, the nav "Blog" link, the sitemap and the structured data all pick it up.

Fields:

- `slug` — must equal the file name (without `.json`); lowercase letters, digits and hyphens. The post lives at `/blog/<slug>/`.
- `title` (the `<h1>` and page title), `heroTitle` (short words for the big hero line), `description` (search snippet, ~155 characters).
- `datePublished` — `YYYY-MM-DD`. Newest posts show first.
- `image` — a path to a file under `public/`, e.g. `/blog/rooftop-sunset.webp` (the publisher writes the photo there) — and `imageAlt`.
- `keywords` — a list of phrases.
- `sections` — each `{ "heading": "…", "paragraphs": ["…"], "list": ["…"] }`. `list` is optional; `paragraphs` may be
  empty when `list` has items, but a section needs one or the other.
  A section may also have `"buttons": [{ "label": "Book a table", "url": "https://…" }]` (https only), shown side by side under its text.
  Bare web addresses in the text become links.

Text is plain text (no HTML, no placeholders); it is rendered as-is.

Files starting with `_` are ignored (drafts). A missing field, a slug/file-name mismatch, a bad date or a missing image
fails the build, so a broken post never goes live.

Example:

```json
{
  "slug": "sunset-dinner-dubai-creek",
  "title": "Sunset Dinner Above Dubai Creek in Al Fahidi",
  "heroTitle": "Golden Hour",
  "description": "Where to watch the sun set over Dubai Creek with dinner and drinks: our rooftop in Al Fahidi, Bur Dubai.",
  "datePublished": "2026-12-05",
  "image": "/blog/sunset-dinner-dubai-creek.webp",
  "imageAlt": "Dubai Creek at sunset from the Stories Lounge rooftop",
  "keywords": ["sunset dinner Dubai Creek", "rooftop restaurant Al Fahidi"],
  "sections": [
    { "heading": "Why the rooftop", "paragraphs": ["…"] },
    { "heading": "What to order", "paragraphs": [], "list": ["…", "…"] }
  ]
}
```
