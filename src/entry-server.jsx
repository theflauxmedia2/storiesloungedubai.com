// Server entry for scripts/prerender.mjs (blog routes only). Renders the same tree as main.jsx, so the browser can
// hydrate the prerendered HTML. Window-touching code (Lenis, scroll listeners) runs in effects, which never run here.
/* eslint-disable react-refresh/only-export-components -- server-only entry, never hot-reloaded */
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App.jsx'

export { blogPosts, postPath } from './data/blog.js'
export { SITE, PAGES } from './config/seo.js'

export const render = (url) =>
  renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  )
