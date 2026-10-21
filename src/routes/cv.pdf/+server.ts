// The CV PDF, typeset from cv/cv.typ: on request by the dev server, and once at build time,
// where prerendering writes it to build/cv.pdf
import { execFileSync } from 'node:child_process'

export const prerender = true

export const GET = () => {
  // without Inter installed Typst silently falls back to its bundled serif fonts
  const fonts = execFileSync(`typst`, [`fonts`], { encoding: `utf8` }).split(`\n`)
  if (!fonts.includes(`Inter`)) {
    throw new Error(
      `cv.typ needs the Inter font installed (apt: fonts-inter, brew: font-inter)`,
    )
  }
  // `-` writes the PDF to stdout
  const pdf = execFileSync(`typst`, [
    `compile`,
    `--root`,
    `.`,
    `src/routes/cv/cv.typ`,
    `-`,
  ])
  return new Response(pdf, { headers: { 'content-type': `application/pdf` } })
}
