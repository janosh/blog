<script lang="ts">
  import { asset_url, format_issued } from '#lib'
  import { social } from '#lib/social.js'
  import { Icon } from 'svelte-widgets'
  import { CvSquare, Newspaper } from 'svelte-widgets/icons'
  import OpenSource from '#lib/OpenSource.svelte'
  import PhysicsNotes from './physics/PhysicsNotes.md'
  import type { PageProps } from './$types'

  const { data }: PageProps = $props()
</script>

<img src="./janosh.webp" alt="Janosh Riebesell" class="portrait" width="200" />
<h1 id="janosh">Janosh</h1>

<address>
  {#each social as { url, icon, style } (url)}
    <a href={url} target="_blank" rel="noreferrer"><Icon {icon} {style} /></a>
  {/each}
  <a href="/cv.pdf" rel="external"
    ><Icon icon={CvSquare} style="transform: scale(1.1)" /></a
  >
</address>

<div class="intro">
  <p style="font-size: 1.1rem">
    <strong>Computational materials scientist</strong> at the
    <a href="https://www.mpg.de/"
      ><img src={asset_url(`max-planck-logo.svg`)} alt="" />Max Planck Institute for ML
      for Atomistic Modeling</a
    > in Mainz, Germany. Working on machine-learning force fields (MLFFs) and high-throughput
    density functional theory (DFT) for atomistic simulations.
  </p>
</div>

<h2 id="recent-work" class="section-title">
  <Icon icon={Newspaper} />
  Recent Work
</h2>
<ul class="recent grid" style="margin: 1.2em auto 1.5em">
  {#each data.recent_work as { name, url, logo, color_invert, description, issued, links } (name)}
    <li class="card" style="grid-template-rows: auto auto 1fr">
      <h3 style="font-size: 1.2rem">
        <a href={url} style="flex-wrap: wrap">
          <img
            src={logo && asset_url(logo)}
            alt={name}
            data-color-invert={color_invert}
          />
          {name}
        </a>
      </h3>
      <div class="project-meta meta-row">
        {#each links as { label, href } (label)}
          <a class="pill" {href}>{label}</a>
        {/each}
        <time class="pill muted">{format_issued(issued)}</time>
      </div>
      <div class="project-description card-description muted">{@html description}</div>
    </li>
  {/each}
</ul>

<OpenSource projects={data.projects} />

<PhysicsNotes />

<style>
  .portrait {
    display: block;
    border-radius: 50%;
    object-fit: cover;
    height: 10em;
    width: 10em;
    margin: 2em auto 0;
    box-shadow: 0 8px 32px var(--shadow);
  }
  h1 {
    margin: 0.3em 0 0;
    font-size: 2.8rem;
    font-weight: 200;
  }
  address {
    display: flex;
    place-content: center;
    place-items: center;
    gap: 1em;
    font-size: 16pt;
    margin: 1em auto;
    a {
      transition: transform 0.2s ease;
      &:hover {
        transform: scale(1.1);
      }
    }
  }
  .intro {
    max-width: min(45em, 85vw);
    margin: 1em auto;
    text-align: center;
    img {
      height: 1.02em;
      width: 1.02em;
      vertical-align: calc(-0.05em - 2.5pt);
      margin: 0 0.3em 0 0.25em;
    }
  }
  .recent > li > h3 img {
    width: 2.2em;
    height: 2.2em;
  }
  .project-meta > :is(a, time) {
    /* the smaller-font date pill gets stretched to the link pills' height by the flex row,
       so center its text instead of leaving it top-aligned */
    display: inline-flex;
    align-items: center;
    padding: 1pt 6pt;
    font-size: 0.85rem;
  }
  .project-meta > time {
    font-size: 0.8em;
    background: var(--nav-bg);
  }
  .project-description {
    font-size: 0.9rem;
  }
</style>
