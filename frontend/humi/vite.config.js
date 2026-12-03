import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Adds Google's AdSense loader and the AdSense ownership tag to the built HTML, only when you provide your
// publisher ID (VITE_ADSENSE_CLIENT=ca-pub-0000000000000000). Without it nothing is added, so there is no
// half-configured ad code. Production builds only: no ads in local development.
// Optional: VITE_GSC_VERIFICATION adds a Google Search Console verification tag.
function googleTags(env) {
  const client = (env.VITE_ADSENSE_CLIENT || '').trim()
  const adsense = /^ca-pub-\d{10,}$/.test(client)
  if (client && !adsense) {
    console.warn(`[adsense] VITE_ADSENSE_CLIENT "${client}" is not a valid publisher ID (expected ca-pub-0000000000000000); skipping.`)
  }
  const gsc = (env.VITE_GSC_VERIFICATION || '').trim()

  return {
    name: 'google-tags',
    apply: 'build',
    transformIndexHtml(html) {
      const tags = []
      if (adsense) {
        tags.push(`<meta name="google-adsense-account" content="${client}" />`)
        tags.push(`<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}" crossorigin="anonymous"></script>`)
      }
      if (gsc && !html.includes(gsc)) {
        tags.push(`<meta name="google-site-verification" content="${gsc}" />`)
      }
      return tags.length ? html.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`) : html
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), googleTags(env)],
  }
})
