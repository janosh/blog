---
title: Svelte Action to Highlight Matching Text
date: 2024-01-28
cover:
  img: svelte-highlight-text-match-action.svg
tags:
  - Svelte
  - Web Dev
  - CSS
  - JavaScript
  - HTML
---

<script>
  import { highlight_matches } from 'svelte-widgets/attachments'

  let query = 'adipisicing'
  // must match the name passed to ::highlight() below, defaults to 'highlight-match'
  const css_class = 'highlight-match'
</script>

I like the [Svelte action API](https://svelte.dev/docs/svelte/use) for how neatly it packages up modular functionality, like a power-up to HTML that nonetheless feels native, perhaps because it keeps your markup clean.
The use case to highlight text matching a search query string comes up a lot so I'd like to share this `highlight_matches` action as an especially neat example of how to combine Svelte's minimal syntax with the [CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API) (supported by all major browsers, styles text without mutating the DOM and easily scales to very long texts) to achieve a performant drop-in solution for highlighting text matches.

## Demo

Here's a live demo (using the attachment version described in the [update](#update) at the end):

Type a query: <input bind:value={query} />

<blockquote {@attach highlight_matches({ query, css_class })}>
  Lorem ipsum dolor sit amet consectetur adipisicing elit. Facilis nihil excepturi in earum reiciendis perferendis eveniet eum repudiandae! Assumenda dolorem numquam ullam cum vel ad voluptates voluptatum corporis id vero.
  Reprehenderit quibusdam, incidunt natus sequi officiis perferendis ullam est ea, sed officia dolores similique consequatur reiciendis, voluptatibus vero. Assumenda vero repellendus sit, id possimus consequatur accusantium sint minus voluptatum exercitationem.
  Repudiandae consectetur, eius odio esse perspiciatis dolores magnam quia et animi reiciendis, aperiam id a delectus, beatae porro voluptates commodi nesciunt praesentium modi molestiae maiores deleniti? Ab veritatis ducimus veniam.
  Ut, dolore eaque, animi quo unde ipsam praesentium veritatis nemo voluptate itaque laboriosam ullam vel fugiat explicabo. Tempora corporis, voluptas itaque, et soluta odio expedita natus tempore quis eveniet ipsum.
</blockquote>

<style>
  ::highlight(highlight-match) {
    color: mediumaquamarine;
    text-decoration: underline;
  }
</style>

```svelte example
<script>
  import { highlight_matches } from '$actions'

  let query = 'adipisicing'
  // must match the name passed to ::highlight() below, defaults to 'highlight-match'
  const css_class = 'highlight-match'
</script>

Type a query: <input bind:value={query} />
<p use:highlight_matches={{ query, css_class }}>
  Lorem ipsum dolor sit amet consectetur adipisicing elit. Facilis nihil excepturi in
  earum reiciendis perferendis eveniet eum repudiandae! Assumenda dolorem numquam ullam
  cum vel ad voluptates voluptatum corporis id vero...
</p>

<style>
  ::highlight(highlight-match) {
    color: mediumaquamarine;
    text-decoration: underline;
  }
</style>
```

Any text content within the DOM node to which we pass `use:highlight_matches` (in this case `<p>`) will be highlighted when matching `query`. The `query` can be bound to an `<input>` or a `$state` variable and will be fully reactive.
Any matching text will get the CSS pseudo-element `::highlight(highlight-match)` and the corresponding style rules. Note that the [allowed properties for `::highlight()` are very limited](https://developer.mozilla.org/docs/Web/CSS/::highlight#allowable_properties) (but sufficient for highlighting text).

## Implementation

Like any Svelte action, `highlight_matches` takes an `HTMLElement` and an `options` object as parameters. The options object can include a `query` string, a `disabled` boolean, a `node_filter` function, and a `css_class` string (all optional, though of course, the action won't do anything if `query` is empty or `disabled` is true).

The `update_highlights` function is where the actual highlighting happens. It returns early if the CSS highlight API is not supported. Otherwise, it first clears previous highlights for `css_class` and returns if the `query` is empty or `disabled` is true.

Otherwise, we create a [`TreeWalker`](https://developer.mozilla.org/en-US/docs/Web/API/TreeWalker) to iterate over all text nodes in the DOM subtree rooted at the given node. It finds matches of the query in each text node and creates a [`Range`](https://developer.mozilla.org/en-US/docs/Web/API/Range) object for each match. Finally, it creates a [`Highlight`](https://developer.mozilla.org/en-US/docs/Web/API/Highlight) object from the ranges and adds it to the CSS highlight registry.

Note that the action returns an object with an `update` which is needed to make it reactive to changes in the `query` string. Without it, the action would only run once on mount.

```ts
type HighlightOptions = {
  query?: string
  disabled?: boolean
  node_filter?: (node: Node) => number
  css_class?: string
}

export function highlight_matches(node: HTMLElement, ops: HighlightOptions) {
  update_highlights(node, ops)
  return {
    update: (ops: HighlightOptions) => update_highlights(node, ops),
  }
}

function update_highlights(node: Node, ops: HighlightOptions) {
  const {
    query = ``,
    disabled = false,
    node_filter = () => NodeFilter.FILTER_ACCEPT,
    css_class = `highlight-match`,
  } = ops

  if (typeof CSS == `undefined` || !CSS.highlights) return // abort if CSS highlight API not supported

  // clear previous ranges of this highlight (not those of other instances) from the registry
  CSS.highlights.delete(css_class)

  if (!query || disabled) return
  const lower_query = query.toLowerCase()

  const tree_walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, {
    acceptNode: node_filter,
  })
  const text_nodes: Node[] = []
  let current_node = tree_walker.nextNode()
  while (current_node) {
    text_nodes.push(current_node)
    current_node = tree_walker.nextNode()
  }

  // iterate over all text nodes and find matches
  const ranges = text_nodes.map((el) => {
    const text = el.textContent?.toLowerCase()
    const indices = []
    let start_pos = 0
    while (text && start_pos < text.length) {
      const index = text.indexOf(lower_query, start_pos)
      if (index === -1) break
      indices.push(index)
      start_pos = index + query.length
    }

    // create range object for each str found in the text node
    return indices.map((index) => {
      const range = new Range()
      range.setStart(el, index)
      range.setEnd(el, index + query?.length)
      return range
    })
  })

  // create Highlight object from ranges and add to registry
  CSS.highlights.set(css_class, new Highlight(...ranges.flat()))
}
```

## Update

I recently converted this action to an [attachment](https://svelte.dev/docs/svelte/@attach) in `svelte-multiselect`, which has since been renamed to [`svelte-widgets`](https://svelte-widgets.janosh.dev) (`npm install svelte-widgets`), and can now be used like this:

```svelte
<script>
  import { highlight_matches } from 'svelte-widgets/attachments'

  let query = 'quick'
</script>

<p {@attach highlight_matches({ query, css_class: `highlight-match` })}>
  The quick brown fox jumps over the lazy dog
</p>
```
