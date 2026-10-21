<script lang="ts">
  import {
    oss_sort_keys,
    project_logo,
    type OssSortKey,
    project_matches,
    type Project,
    sort_oss_projects,
  } from '#lib'
  import { ButtonGroup, Icon } from 'svelte-widgets'
  import { GitCommit, GitHub, OpenSource, Article, People } from 'svelte-widgets/icons'
  import { highlight_matches } from 'svelte-widgets/attachments'
  import { flip } from 'svelte/animate'

  const { projects }: { projects: Project[] } = $props()

  let sort_by = $state<OssSortKey>(`commits`)
  let query = $state(``)
  const visible_projects = $derived(
    sort_oss_projects(
      projects.filter((project) => project_matches(project, query)),
      sort_by,
      sort_by === `name` ? `asc` : `desc`,
    ),
  )
</script>

<h2 id="open-source" class="section-title">
  <Icon icon={OpenSource} />
  Open Source
</h2>

<div class="controls" style="color: var(--text-secondary)">
  Sort by
  <!-- ButtonGroup buttons are font: inherit, so pin them to the size and weight plain
       buttons get from app.css plus the UA stylesheet -->
  <ButtonGroup
    options={oss_sort_keys}
    bind:value={sort_by}
    label="Sort projects by"
    style="font-size: 10pt; font-weight: 500"
  />
  <input placeholder="Search projects..." bind:value={query} style="margin: 0 0 0 1em" />
</div>

<ul
  class="projects grid"
  {@attach highlight_matches({ query, css_class: `highlight-match` })}
>
  {#each visible_projects as project (project.name)}
    {@const {
      url,
      repo,
      name,
      description,
      stars,
      commits,
      role,
      color_invert,
      paper_url,
    } = project}
    <li class="card" animate:flip={{ duration: 400 }}>
      <h3>
        <a href={url ?? repo} target="_blank" rel="noreferrer">
          <img
            src={project_logo(project)}
            alt="{name} Logo"
            data-color-invert={color_invert}
          />
          {name}
        </a>
      </h3>
      <div class="project-stats meta-row">
        {#if stars}
          <a href={repo} class="stat-link pill">
            <Icon icon={GitHub} />
            <span>{stars} ⭐</span>
          </a>
        {/if}

        {#if commits}
          <a href="{repo}/commits?author=janosh" class="stat-link pill">
            <Icon icon={GitCommit} />
            <span>{commits} <small>commits</small></span>
          </a>
        {/if}

        <a
          href={repo.includes(`#`) ? repo : `${repo}/graphs/contributors`}
          class="stat-link pill"
        >
          <Icon icon={People} />
          <span>{role ?? (repo.includes(`/janosh/`) ? `Lead` : `Contributor`)}</span>
        </a>

        {#if paper_url}
          <a href={paper_url} class="stat-link pill">
            <Icon icon={Article} />
            <span>Paper</span>
          </a>
        {/if}
      </div>
      <div class="project-description card-description muted">{@html description}</div>
    </li>
  {/each}
  <li style="visibility: hidden"></li>
  <li style="visibility: hidden"></li>
</ul>

<style>
  .controls {
    display: flex;
    place-content: center;
    place-items: center;
    gap: 6pt;
    margin: 1em 2em;
    flex-wrap: wrap;
    --btn-group-gap: 6pt;
    --btn-group-btn-padding: 4pt 8pt;
    --btn-group-btn-radius: var(--radius-lg);
    --btn-group-btn-bg: var(--card-bg);
    --btn-group-btn-color: var(--button-text);
    --btn-group-btn-border: 1px solid var(--card-border);
    --btn-group-btn-hover-bg: var(--nav-bg);
    --btn-group-btn-active-bg: var(--button-bg);
    --btn-group-btn-active-border-color: var(--card-hover-border);
    /* no custom property covers the hover lift, so reach into the group's buttons */
    :global(button) {
      transition:
        transform 0.2s ease,
        background 0.2s ease;
    }
    :global(button:hover) {
      transform: translateY(-1px);
    }
  }
  input {
    padding: 0.5em 1em;
    border-radius: var(--radius-pill);
    min-width: 180px;
    border: 1px solid var(--card-border);
    font-size: 1em;
    transition: all 0.2s ease;
    &:focus {
      outline: none;
      border-color: var(--card-hover-border);
      background: var(--nav-bg);
    }
  }
  .projects {
    margin: 1.2em auto;
    > li {
      grid-row: span 3;
      grid-template-columns: subgrid;
      grid-template-rows: subgrid;
    }
  }
  h3 {
    font-size: 1.1rem;
    img {
      width: 2em;
      height: 2em;
    }
  }
  .project-stats {
    font-size: 0.8rem;
  }
  .project-description {
    font-size: 0.85rem;
    line-height: 1.4;
    max-height: calc(1.4em * 4);
    overflow-y: auto;
    :global(p:first-child) {
      margin-top: 0;
    }
  }
</style>
