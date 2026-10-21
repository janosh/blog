import { site_routes } from '#lib'
import { posts } from '#lib/server/posts.js'
import { homepage } from '../package.json'
import { GET as get_rss } from '../src/routes/rss.xml/+server.js'
import { GET as get_sitemap } from '../src/routes/sitemap.xml/+server.js'
import { GET as get_manifest } from '../src/routes/site.webmanifest/+server.js'
import { GET as get_cv } from '../src/routes/cv.pdf/+server.js'
import { spawnSync } from 'node:child_process'
import { GET as get_og } from '../src/routes/og/[section]/[slug]/[img]/+server.js'
import { load as load_post } from '../src/routes/posts/+layout.server.js'
import { load as load_physics } from '../src/routes/physics/+layout.server.js'
import { typst_sections, typst_text } from '../src/lib/build-search.js'
import { escape_html } from 'svelte-widgets/utils'
import { existsSync, globSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import { expect, it } from 'vite-plus/test'

it.each([
  [`/posts/hmc-intro`, load_post],
  [`/physics/qft`, load_physics],
] as const)(`resolves %s from its matched route and 404s unknown pages`, (id, load) => {
  expect(load({ route: { id } }).frontmatter).toMatchObject({
    slug: id.split(`/`).at(-1),
    title: expect.any(String),
    cover: { img: expect.stringMatching(/\.\w+$/u) },
  })
  expect(() => load({ route: { id: `${id}-missing` } })).toThrow(
    expect.objectContaining({ status: 404 }),
  )
})

it(`loads posts newest first with directory slugs`, () => {
  expect(posts.length).toBeGreaterThan(5)
  expect(posts.map(({ slug }) => slug)).toContain(`hmc-intro`)
  const dates = posts.map(({ date }) => date)
  expect(dates).toStrictEqual(dates.toSorted().toReversed())
})

it(`RSS lists posts with absolute links and escaped titles`, async () => {
  const response = get_rss()
  expect(response.headers.get(`Content-Type`)).toBe(`application/xml`)
  const xml = await response.text()
  expect(xml.startsWith(`<?xml version="1.0"`)).toBe(true)
  expect(xml.match(/<item>/g)).toHaveLength(posts.length)
  for (const { slug, title } of posts) {
    expect(xml).toContain(`<link>${homepage}/posts/${slug}</link>`)
    expect(xml).toContain(`<title>${escape_html(title)}</title>`)
  }
  expect(xml.match(/<description>[^<]{20,}<\/description>/g)).toHaveLength(
    posts.length + 1,
  )
  // stray unescaped ampersands would make the feed invalid XML
  expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;|#\d+;)/)
  // feed readers show the channel image next to the posts, and need an absolute URL for it
  const site = homepage.replaceAll(`.`, `\\.`)
  expect(xml).toMatch(new RegExp(`<image>\\s*<url>${site}/\\S+\\.png</url>`, `u`))
})

it(`web app manifest offers 192 and 512 px PNG icons`, async () => {
  const response = get_manifest()
  expect(response.headers.get(`content-type`)).toBe(`application/manifest+json`)
  const { icons } = (await response.json()) as {
    icons: { src: string; sizes: string; type: string }[]
  }
  const pngs = icons.filter(
    ({ src, type }) => type === `image/png` && src.includes(`.png`),
  )
  expect(pngs.map(({ sizes }) => sizes)).toStrictEqual(
    expect.arrayContaining([`192x192`, `512x512`]),
  )
  expect(icons).toContainEqual(
    expect.objectContaining({ type: `image/svg+xml`, sizes: `any` }),
  )
  // icons must be served files, not data: URIs Vite inlines for small assets
  for (const { src } of icons) expect(src).not.toMatch(/^data:/u)
})

// CI's unit-test job has no Typst, the build job does
const has_typst = spawnSync(`typst`, [`--version`]).status === 0
it.skipIf(!has_typst)(`/cv.pdf typesets the CV`, async () => {
  const response = get_cv()
  expect(response.headers.get(`content-type`)).toBe(`application/pdf`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe(`%PDF-`)
})

it(`sitemap lists page routes, with lastmod only on posts`, async () => {
  const xml = await get_sitemap().text()
  expect(xml.match(/<url>/g)).toHaveLength(site_routes.length)
  for (const route of site_routes) {
    expect(xml).toContain(`<loc>${homepage}${route}</loc>`)
  }
  expect(xml.match(/<lastmod>/g)).toHaveLength(posts.length)
  expect(xml).not.toContain(`undefined`)
})

type OgEvent = Parameters<typeof get_og>[0]
const og_event = (params: OgEvent[`params`]) => ({ params }) as OgEvent

it(`renders every local SVG cover as PNG and WebP cover as 1200x630 JPEG og:image`, async () => {
  const physics = globSync(`src/routes/physics/*/+page.md`).map(
    (file): [string, string, string] => [
      `physics`,
      file.split(`/`).at(-2) ?? ``,
      /^ {2}img: (?<img>\S+)$/mu.exec(readFileSync(file, `utf8`))?.groups?.img ?? ``,
    ],
  )
  const covers = [
    ...posts.map(({ slug, cover }): [string, string, string] => [
      `posts`,
      slug,
      cover.img,
    ]),
    ...physics,
  ].filter(([, , img]) => /\.(?:svg|webp)$/u.test(img) && !img.startsWith(`http`))
  expect(covers.filter(([, , img]) => img.endsWith(`.webp`)).length).toBeGreaterThan(10)
  for (const [section, slug, img] of covers) {
    const og_img = img.replace(/\.svg$/u, `.png`).replace(/\.webp$/u, `.jpg`)
    const response = await get_og(og_event({ section, slug, img: og_img }))
    const { format, width, height } = await sharp(await response.arrayBuffer()).metadata()
    expect([format, response.headers.get(`content-type`)]).toStrictEqual(
      img.endsWith(`.svg`) ? [`png`, `image/png`] : [`jpeg`, `image/jpeg`],
    )
    if (img.endsWith(`.webp`)) expect([width, height]).toStrictEqual([1200, 630])
  }
  for (const img of [`y.png`, `y.jpg`, `banner.png`]) {
    await expect(
      get_og(og_event({ section: `physics`, slug: `qft`, img })),
    ).rejects.toMatchObject({ status: 404 })
  }
})

it(`extracts searchable prose and math from Typst notes, dropping code and comments`, () => {
  const src = [
    `#import "/notes.typ": notes, task`,
    `#show: notes.with(title: [Hidden title])`,
    `#let bubble(x) = box(canvas({`,
    `  line((0, 0), (1, 1))`,
    `}))`,
    `// a comment`,
    `/* block`,
    `comment */`,
    `= Problem 1`,
    `#task(label: "a")[Show that $E = m c^2$.] See https://janosh.dev for #emph[more].`,
  ].join(`\n`)
  expect(typst_text(src)).toBe(
    `= Problem 1 Show that $E = m c^2$. See https://janosh.dev for more .`,
  )
})

it(`splits Typst notes into sections at headings, heading calls and part helpers`, () => {
  const src = [
    `#show: notes.with(title: [T])`,
    `Intro text.`,
    `#heading(numbering: none)[Part A]`,
    `= Problem 1 #pts(3)`,
    `Solve $x^2 = 1$.`,
    `== Sub problem`,
    `#counter(heading).update(0)`,
    `#part[Part B]`,
    `More.`,
  ].join(`\n`)
  expect(typst_sections(src)).toStrictEqual({
    intro: `Intro text.`,
    sections: [
      { title: `Part A`, text: `` },
      { title: `Problem 1`, text: `Solve $x^2 = 1$.` },
      { title: `Sub problem`, text: `` },
      { title: `Part B`, text: `More.` },
    ],
  })
})

it(`gives physics note cards PDF and thumbnail URLs and GitHub links to Typst sources`, () => {
  const { notes } = load_physics({ route: { id: `/physics/qft` } })
  expect(Object.keys(notes).length).toBeGreaterThan(10)
  for (const { pdf, thumbnail } of Object.values(notes)) {
    expect([pdf, thumbnail]).toStrictEqual([
      expect.stringMatching(/\.pdf$/u),
      expect.stringMatching(/\.webp$/u),
    ])
  }
  expect(notes[`berges-midterm-solution`]?.source).toBe(
    `https://github.com/janosh/blog/blob/main/src/routes/physics/qft/pdfs/berges-midterm-solution.typ`,
  )
  expect(notes[`berges-midterm-exam`]).toStrictEqual(
    expect.objectContaining({ source: undefined }),
  )
})

it(`ships a compiled PDF and card thumbnail next to every typeset physics note`, () => {
  const sources = globSync(`src/routes/physics/**/pdfs/*.typ`)
  expect(sources.length).toBeGreaterThan(0)
  const missing = sources.flatMap((typ) =>
    [
      typ.replace(/\.typ$/u, `.pdf`),
      typ.replace(`/pdfs/`, `/thumbnails/`).replace(/\.typ$/u, `.webp`),
    ].filter((path) => !existsSync(path)),
  )
  expect(missing).toStrictEqual([])
})
