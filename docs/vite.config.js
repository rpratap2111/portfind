import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import downloads from './api/downloads.js'

function serveDownloads(server) {
  server.middlewares.use((req, res, next) => {
    if (req.url?.split('?')[0] === '/api/downloads') {
      return downloads(req, res)
    }
    next()
  })
}

const downloadAPI = {
  name: 'download-api',
  configureServer: serveDownloads,
  configurePreviewServer: serveDownloads,
}

// The production build writes /guides/ as static pages. Render the same
// components on demand in development so these links also work under Vite.
const guidePreview = {
  name: 'guide-preview',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const match = req.url?.split('?')[0].match(/^\/guides(?:\/([a-z0-9-]+))?\/?$/)
      if (!match) return next()
      try {
        const { renderGuide, renderGuidesIndex, guides, guideScript } = await server.ssrLoadModule('/src/entry-server.jsx')
        const guide = guides.find(item => item.slug === match[1])
        if (match[1] && !guide) return next()
        const content = guide ? renderGuide(guide.slug) : renderGuidesIndex()
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(`<!doctype html><html lang="en" data-theme="dark"><head>
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>portfind guides</title>
          <script>try { document.documentElement.dataset.theme = localStorage.getItem('portfind-theme') || 'dark' } catch {}</script>
          <link rel="stylesheet" href="/src/index.css">
          </head><body>${content}<script>${guideScript}</script></body></html>`)
      } catch (error) {
        next(error)
      }
    })
  },
}

export default defineConfig({
  plugins: [react(), guidePreview, downloadAPI],
})
