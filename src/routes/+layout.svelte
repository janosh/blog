<script lang="ts">
  import { dev } from '$app/env'
  import { afterNavigate, goto } from '$app/navigation'
  import { page } from '$app/state'
  import { cover_url } from '#lib'
  import Footer from '#lib/Footer.svelte'
  import favicon_png from '#lib/favicon.png'
  import favicon_svg from '#lib/favicon.svg'
  import { search_actions } from '#lib/search.js'
  import { homepage, repository } from '#root/package.json'
  import { CopyButton, GitHubCorner, PageSearch, ThemeScript, Toc } from 'svelte-widgets'
  import { highlight_matches } from 'svelte-widgets/attachments'
  import type { LayoutProps } from './$types'
  // oxlint-disable-next-line no-unassigned-import
  import '../app.css'
  // Temml styles for the MathML that Markdown math renders to
  // oxlint-disable-next-line no-unassigned-import
  import 'temml/dist/Temml-Local.css'

  let { children }: LayoutProps = $props()

  let page_search_query = $state(``)
  const pitch = `Janosh Riebesell, computational materials scientist at the Max Planck Institute for ML for Atomistic Modeling working on machine-learning force fields, high-throughput DFT and open-source atomistic software.`
  const sections: Record<string, { title: string; description: string }> = {
    '/posts': {
      title: `Posts`,
      description: `Posts by Janosh Riebesell on physics, machine learning, materials science and web development.`,
    },
    '/physics': {
      title: `Physics`,
      description: `Lecture notes, exam solutions and theses in theoretical physics by Janosh Riebesell, from quantum field theory to general relativity.`,
    },
    '/open-source': {
      title: `Open Source`,
      description: `Open-source software by Janosh Riebesell for materials science, atomistic simulation, data visualization and web development.`,
    },
    '/cv': { title: `CV`, description: `CV of ${pitch}` },
  }

  // post or physics frontmatter of the current page (undefined on index/list pages)
  const frontmatter = $derived(page.data.frontmatter)
  // only posts have a publish date (physics pages and 404s don't)
  const post = $derived(frontmatter && `date` in frontmatter ? frontmatter : undefined)
  const section_meta = $derived(sections[page.route.id ?? ``])
  const title = $derived(section_meta?.title ?? frontmatter?.title)
  const description = $derived(
    section_meta?.description ?? frontmatter?.description ?? pitch,
  )
  const page_title = $derived(title ? `${title} · janosh.dev` : `janosh.dev`)
  const favicon_og = new URL(favicon_png, homepage).href
  const og_image = $derived.by(() => {
    if (!frontmatter) return favicon_og
    const { slug, cover } = frontmatter
    const section = post ? `posts` : `physics`
    const { stem, ext } = /^(?<stem>.+)\.(?<ext>\w+)$/u.exec(cover.img)?.groups ?? {}
    if (cover.img.startsWith(`http`)) return ext === `svg` ? favicon_og : cover.img
    // social sites don't render SVG (or reliably WebP/AVIF), so those covers get a
    // prerendered PNG/JPEG copy (routes/og)
    if (ext === `svg`) return `${homepage}/og/${section}/${slug}/${stem}.png`
    if (ext === `webp` || ext === `avif`)
      return `${homepage}/og/${section}/${slug}/${stem}.jpg`
    return new URL(cover_url(section, slug, cover.img), homepage).href
  })

  // pagefind only exists after build; stub in dev to avoid HTML-as-JS reimports
  const load_pagefind = dev ? async () => ({ search: async () => null }) : undefined

  afterNavigate(() => (page_search_query = ``))
</script>

<ThemeScript />

<svelte:head>
  <title>{page_title}</title>
  <link rel="icon" href={favicon_svg} />
  <link rel="apple-touch-icon" href={favicon_png} />
  <link rel="manifest" href="/site.webmanifest" />
  <!-- browser chrome tinted like the page background (see --page-bg in app.css) -->
  <meta name="theme-color" content="#f8f9fa" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#061e25" media="(prefers-color-scheme: dark)" />
  <link
    rel="alternate"
    type="application/rss+xml"
    title="janosh.dev posts"
    href="/rss.xml" />
  <meta data-pagefind-meta="title[content]" content={page_title} />
  <meta name="description" content={description} />
  <meta property="og:site_name" content="janosh.dev" />
  <meta property="og:type" content={post ? `article` : `website`} />
  <meta property="og:title" content={page_title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={`${homepage}${page.url.pathname}`} />
  <meta property="og:image" content={og_image} />
  <meta name="twitter:card" content={frontmatter ? `summary_large_image` : `summary`} />
  {#if post}
    <meta property="article:published_time" content={post.date} />
    {#each post.tags as tag (tag)}
      <meta property="article:tag" content={tag} />
    {/each}
  {/if}
  {#if page.data.person_json_ld}
    {@html page.data.person_json_ld}
  {/if}
</svelte:head>

<PageSearch
  fallback_actions={search_actions}
  {load_pagefind}
  navigate={async (url, { query }) => {
    // note PDFs (opened at a section's page) are static files, not app routes
    if (/\.pdf(?:#|$)/u.test(url)) return location.assign(url)
    await goto(url)
    page_search_query = ``
    queueMicrotask(() => (page_search_query = query))
  }}
  strip_html_suffix
  labels={{ search_placeholder: `Search or go to...` }} />
<CopyButton global />
<GitHubCorner href={repository} data-github-corner />

{#if page.url.pathname !== `/`}
  <a href="/" aria-label="Back to index page">&larr; home</a>
{/if}

<div
  data-pagefind-body
  style="display: contents"
  {@attach highlight_matches({
    query: page_search_query,
    css_class: `page-search-match`,
    duration_ms: 8000,
  })}>
  {@render children()}
</div>

<Toc
  dynamic
  heading_selector="main :where(h2, h3)"
  breakpoint={1100}
  min_items={3}
  open_button_props={{ style: `display: flex; padding: 3px;` }}
  --toc-mobile-bg="var(--card-bg)"
  --toc-padding="1em 0 1em 1em"
  --toc-active-color="var(--link-color)" />
<Footer />

<style>
  a[href='/'] {
    font-size: 14pt;
    position: absolute;
    top: 2em;
    left: 2em;
    background-color: color-mix(in srgb, var(--card-bg) 85%, transparent);
    backdrop-filter: blur(8px);
    border: 1px solid var(--card-border);
    padding: 2pt 8pt;
    border-radius: var(--radius-md);
  }
  :global(aside.toc.desktop) {
    position: fixed;
    top: 5em;
    right: 1em;
    font-size: 0.75rem;
    max-width: 14rem;
  }
  @media print {
    a[href='/'],
    :global([data-github-corner]),
    :global(footer),
    :global(aside.toc) {
      display: none;
    }
  }
</style>
