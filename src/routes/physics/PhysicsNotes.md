<script lang="ts">
  import { bugs } from '#root/package.json'
  import { Icon } from 'svelte-widgets'
  import { Atom } from 'svelte-widgets/icons'
  import PhysicsTopics from './PhysicsTopics.svelte'
</script>

<img src="./planets.svg" alt="Planets orbiting in an ultraviolet galaxy" class="banner" />
<small class="credit">Banner: <a href="https://vecteezy.com/vector-art/190741-ultra-violet-galactic-background-free-vector">Vecteezy</a></small>

<section>
  <h2 id="notes-on-physics" class="section-title">
    <Icon icon={Atom} /> Notes on Physics
  </h2>

This is a compilation of notes and solutions to problem sheets for some of the physics lectures I took, most of them in <a href="https://www.uni-heidelberg.de/en" target="_blank" rel="noopener">Heidelberg</a>. Hopefully, they can be useful to others. If you find errors, please <a href={bugs} target="_blank" rel="noopener">open an issue</a>.

</section>

<PhysicsTopics />

<style>
  section {
    text-align: center;
    max-width: 50em;
    margin: 2em auto;
  }
</style>
