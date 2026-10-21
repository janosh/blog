// Web app manifest: names, colors and home-screen icons for installing janosh.dev (Android and
// desktop browsers need PNG icons at 192 and 512 px)
import favicon_192 from '#lib/favicon-192.png'
import favicon_512 from '#lib/favicon.png'
// ?no-inline: at about 4 KB the SVG is near Vite's limit for inlining assets as data: URIs
import favicon_svg from '#lib/favicon.svg?no-inline'

export const prerender = true

export const GET = () =>
  Response.json(
    {
      name: `Janosh Riebesell`,
      short_name: `janosh.dev`,
      start_url: `/`,
      display: `minimal-ui`,
      // the favicon's backdrop
      background_color: `#0f172a`,
      theme_color: `#0f172a`,
      icons: [
        { src: favicon_192, sizes: `192x192`, type: `image/png` },
        { src: favicon_512, sizes: `512x512`, type: `image/png` },
        { src: favicon_svg, sizes: `any`, type: `image/svg+xml` },
      ],
    },
    { headers: { 'content-type': `application/manifest+json` } },
  )
