<script lang="ts">
  import { Icon } from 'svelte-widgets'
  import { tooltip } from 'svelte-widgets/attachments'
  import { InfoOutline } from 'svelte-widgets/icons'

  // thumbnails by path, e.g. ./qft/electron-positron-annihilation.svg
  const images = import.meta.glob<string>(
    [`./*/*.{svg,webp}`, `!./*/{banner,thesis}.webp`],
    {
      import: 'default',
      eager: true,
    },
  )

  // img: a thumbnail in the topic's folder, which also names its route, or a full URL with the
  // route in href. info: what the thumbnail shows, for the tooltip on each card's info icon
  // (condensed from the figure descriptions in janosh/diagrams)
  const topics = [
    {
      title: `String Theory`,
      img: `string-theory/calabi-yau-quintic.webp`,
      alt: `Hanson's cross-section of the quintic Calabi–Yau manifold`,
      info: `Hanson's cross-section of the quintic Calabi–Yau threefold: a 2D slice of it (the complex curve z₁⁵ + z₂⁵ = 1) projected to 3D, with each of the 25 colored patches one branch of the fifth roots. Superstring theory curls its six extra dimensions up into a Calabi–Yau manifold, which preserves supersymmetry, and the manifold's topology fixes the number of particle generations.`,
    },
    {
      title: `QFT`,
      img: `qft/electron-positron-annihilation.svg`,
      alt: `Feynman diagram of electron-positron annihilation into a quark, antiquark and gluon`,
      info: `Feynman diagram of e⁺e⁻ → qq̄g: an electron and a positron annihilate into a virtual photon that turns into a quark-antiquark pair, and the quark radiates a gluon. Each of the three partons becomes a jet of hadrons, and such three-jet events, seen at DESY's PETRA collider in 1979, were the first direct evidence for the gluon.`,
    },
    {
      title: `Advanced QFT`,
      img: `advanced-qft/running-gauge-couplings.svg`,
      alt: `One-loop running of the Standard Model gauge couplings`,
      info: `One-loop running of the inverse Standard Model gauge couplings 1/α with energy. The strong and weak couplings weaken at high energies (asymptotic freedom) while the hypercharge coupling grows. The three lines nearly meet between 10¹³ and 10¹⁷ GeV but miss a common point, the classic hint that grand unification needs new physics such as supersymmetry.`,
    },
    {
      title: `General Relativity`,
      img: `general-relativity/curved-spacetime-embedding.webp`,
      alt: `Flamm's paraboloid embedding of Schwarzschild spacetime with an orbit and a bent light ray`,
      info: `Flamm's paraboloid: the equatorial plane of the Schwarzschild geometry around a mass, embedded in flat 3D space so that distances along the funnel are true distances, which stretch toward the Schwarzschild radius. A planet circles on a stable orbit while a passing light ray is bent around the mass.`,
    },
    {
      title: `Group Theory`,
      img: `group-theory/eightfold-way-baryon-octet.svg`,
      alt: `SU(3) weight diagram of the baryon octet`,
      info: `Weight diagram of the spin-½ baryon octet, an 8-dimensional representation of SU(3) flavor symmetry in Gell-Mann's Eightfold Way, plotted by isospin I₃ and hypercharge Y. The Σ⁰ and Λ share the central point (both are uds) but differ in isospin, and dashed lines join states of equal electric charge.`,
    },
    {
      title: `Numerical Simulations`,
      img: `numerical-simulations/chaotic-double-pendulum.webp`,
      alt: `Two double pendulums diverging from nearly identical initial conditions`,
      info: `Two double pendulums released from rest with upper angles that differ by just 0.001 rad, integrated with a fourth-order Runge-Kutta scheme. Their traces coincide at first, then separate exponentially fast and end in completely different configurations: deterministic chaos.`,
    },
    {
      title: `Atomic Physics`,
      img: `atomic-physics/hydrogen-spectral-series.svg`,
      alt: `Hydrogen energy levels with the Lyman, Balmer and Paschen series`,
      info: `Hydrogen's energy levels Eₙ = −13.6 eV/n², drawn to scale with the Lyman (ultraviolet), Balmer (visible) and Paschen (infrared) series of transitions. The four visible Balmer lines Hα to Hδ form hydrogen's characteristic emission spectrum, and each series crowds toward a limit set by ionization.`,
    },
    {
      title: `Statistical Physics`,
      img: `statistical-physics/ising-model-phase-transition.svg`,
      alt: `Ising model magnetization with lattice snapshots below, at and above the critical temperature`,
      info: `Onsager's exact magnetization of the 2D Ising model, which vanishes continuously at the critical temperature T_c ≈ 2.269 J/k_B. The lattice snapshots, from a Monte Carlo simulation, show an ordered ferromagnet below T_c, large ragged domains at T_c and a disordered paramagnet above it.`,
    },
    {
      title: `QFT + Strings`,
      img: `advanced-qft+strings/particle-vs-string-interactions.svg`,
      alt: `A particle worldline splitting at a vertex versus a smooth string worldsheet`,
      info: `In quantum field theory, particles interact at points: a worldline splits at a sharp vertex, the source of ultraviolet divergences. In string theory, a closed string splitting in two sweeps out a smooth "pair of pants" worldsheet with no special interaction point.`,
    },
    {
      title: `Bachelor's Thesis`,
      img: `bachelors-thesis/graphene-on-hbn-moire.webp`,
      alt: `Moiré superlattice of graphene on hexagonal boron nitride`,
      info: `Graphene (dark) on hexagonal boron nitride (B pink, N blue), twisted by 8°. The two slightly mismatched honeycombs beat into a moiré superlattice with a period of about 1.8 nm, with highlighted AA spots where atoms sit directly on atoms. Weak van der Waals forces between the layers set the stacking, which plain DFT misses.`,
    },
    {
      title: `Master's Thesis`,
      img: `masters-thesis/bose-einstein-distribution-3d.webp`,
      alt: `Absolute value of the Bose-Einstein distribution over the complex plane`,
      info: `Magnitude of the Bose-Einstein distribution 1/(e^(p₀/T) − 1) continued to complex frequencies p₀. Its poles on the imaginary axis are the bosonic Matsubara frequencies 2πinT, which turn frequency integrals into sums in finite-temperature quantum field theory.`,
    },
    {
      title: `PhD Thesis`,
      img: `https://github.com/janosh/thesis/raw/main/figs/thesis-cover.svg`,
      href: `/physics/phd-thesis`,
      alt: `Thesis cover`,
      info: `Title page of my PhD thesis at the University of Cambridge, "Towards Machine Learning Foundation Models for Materials Chemistry".`,
    },
  ].map(({ img, href, ...topic }) => {
    if (img.startsWith(`http`)) return { ...topic, src: img, href }
    const src = images[`./${img}`]
    if (!src) throw new Error(`no thumbnail at ./${img}`)
    return { ...topic, src, href: `/physics/${img.split(`/`)[0]}` }
  })
</script>

<div class="docs-grid topics">
  {#each topics as { title, href, src, alt, info } (href)}
    <div class="topic">
      <a {href}>{title} <img {src} {alt} /></a>
      <!-- a sibling of the card link, since a button can't sit inside a link -->
      <button
        type="button"
        class="info"
        aria-label="What the {title} image shows"
        {@attach tooltip({ content: info, placement: `top`, style: `max-width: 24em` })}
      >
        <Icon icon={InfoOutline} />
      </button>
    </div>
  {/each}
</div>

<style>
  .topic {
    position: relative;
    display: grid;
    justify-self: center;
    width: 100%;
    max-width: 360px;
    /* fill the grid column even when a diagram is narrower than it */
    > a {
      width: 100%;
    }
  }
  /* local topic thumbnails are Typst diagrams from janosh/diagrams on transparent
     backgrounds; recolor them like that repo's dark previews, except the shaded
     Calabi-Yau render, which (like its preserve_colors source) keeps its colors */
  :global(html[data-theme='dark']) img:not([src^='http'], [src*='calabi-yau']) {
    filter: invert(0.9) hue-rotate(180deg);
  }
  .info {
    position: absolute;
    top: 6px;
    right: 6px;
    display: flex;
    padding: 3px;
    border: none;
    border-radius: 50%;
    background: var(--card-bg);
    color: var(--text-secondary);
    font-size: 1.1em;
    cursor: pointer;
    opacity: 0;
    transition:
      opacity 0.2s ease,
      transform 0.2s ease;
  }
  /* shown while hovering the card (riding up with it) or when focused by keyboard */
  .topic:hover .info {
    opacity: 1;
    transform: translateY(-2px);
  }
  .info:focus-visible {
    opacity: 1;
  }
  /* touch screens can't hover, so the icon stays visible there */
  @media (hover: none) {
    .info {
      opacity: 1;
    }
  }
</style>
