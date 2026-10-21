import adapter from '@sveltejs/adapter-static'
import { sveltekit } from '@sveltejs/kit/vite'
import { create_markdown } from 'svelte-widgets/markdown'
import { markdown_vite } from 'svelte-widgets/markdown/vite'
import { asset_imports } from 'svelte-widgets/assets'
import { default_highlighter } from 'svelte-widgets/highlight'
import { make_config } from 'svelte-widgets/vite-config'
import { yaml_plugin } from 'svelte-widgets/yaml'
import { homepage } from './package.json' with { type: 'json' }

// vp check runs tsconfig.json's contentMappers only with this set, else it rejects the key.
// Remove once https://github.com/oxc-project/oxc/pull/31011 ships in vite-plus.
process.env.TSRS_LINT_RUN_EXTERNAL_CODE = `1`

const macros: Record<string, string> = {
  // Infinitesimal differential (used in derivatives and integrals)
  '\\dif': `\\mathrm d`,
  '\\vec': `{\\boldsymbol{#1}}`,
  '\\mat': `{\\boldsymbol{#1}}`,
  '\\reals': `{\\mathbb{R}}`,
  '\\comps': `{\\mathbb{C}}`,
  '\\ints': `{\\mathbb{Z}}`,
  '\\expect': `\\mathbb{E}`,
  '\\var': `\\operatorname{var}`,
  '\\diag': `\\operatorname{diag}`,
  '\\unity': `\\mat{\\mathbb{I}}`,
  // Used in equations to hide non-essential constants
  '\\const': `\\text{const}`,
  '\\abs': `\\left|#1\\right|`,
  '\\paren': `\\mathopen{}\\left(#1\\right)\\mathclose{}`,
  '\\brkt': `\\mathopen{}\\left[#1\\right]\\mathclose{}`,
  '\\cbrkt': `\\mathopen{}\\left\\{#1\\right\\}\\mathclose{}`,
}

for (let index = 65; index <= 90; index++) {
  const letter = String.fromCodePoint(index)
  macros[`\\${letter}cal`] = `\\mathcal{${letter}}`
  macros[`\\${letter}bb`] = `\\mathbb{${letter}}`
}

// markdown_vite also serves `page.md?metadata` imports (frontmatter as JSON, no compile)
const docs = markdown_vite(
  create_markdown({
    math: { macros, errorColor: `#cc0000` },
    typography: true,
    highlight: default_highlighter.highlight,
  }),
)

const svelte_config = {
  extensions: [`.svelte`, `.md`],
  preprocess: [docs.preprocess, asset_imports()],
  adapter: adapter(),
  // lets the prerender crawler follow absolute og:image URLs (e.g. PNG copies of SVG covers)
  paths: { origin: homepage },
}

// shared with other Typst repos via their prek hooks
const typst_scripts = `${process.env.HOME}/dev/dotfiles/scripts`
const typstyle = `${typst_scripts}/typstyle.sh -i --line-width 100`
const typst_compile = `${typst_scripts}/typst-compile.sh`
const base_config = make_config({
  lint: {
    rules: {
      // values typed `any` (JSON.parse, untyped packages) need a type before use. Assigning one
      // stays allowed, since vitest's expect.any() and friends return `any`
      'typescript/no-unsafe-argument': `error`,
      'typescript/no-unsafe-call': `error`,
      'typescript/no-unsafe-member-access': `error`,
      'typescript/no-unsafe-return': `error`,
      // dead branches, reliable only with tsconfig's noUncheckedIndexedAccess
      'typescript/no-unnecessary-condition': `error`,
      // a module in an import cycle can run before what it imports exists
      'import/no-cycle': `error`,
      // toEqual ignores keys set to undefined
      'vitest/prefer-strict-equal': `error`,
    },
  },
  staged: {
    // physics notes have their own Typst root (see build-notes.ts)
    'src/routes/physics/**/*.typ': [
      typstyle,
      `${typst_compile} --root src/routes/physics`,
    ],
    'src/routes/!(physics)/**/*.typ': [typstyle, typst_compile],
  },
})

export default {
  ...base_config,
  plugins: [sveltekit(svelte_config), docs.plugin, yaml_plugin()],
  server: { port: 3000 },
  preview: { port: 3000 },
  test: { include: [`tests/**/*.test.ts`], restoreMocks: true, unstubGlobals: true },
}
