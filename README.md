# arrow-components

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

The copy-ready Arrow.js pieces: the component contract, the host helpers,
and the story definition.

Every Arrow project writes these for itself. Some call the handle
something else, some return a disposer and an update separately, some
guard the dispose with a flag and some do not. A project that writes its
own gets its own bugs.

## Install

```sh
npm install arrow-components
```

## What is in it

| Import | What it is |
|---|---|
| `ComponentHandle<T>` | The mount, update and dispose contract: `{ update(next), dispose() }`. |
| `Disposer` | `() => void`, for a component that never changes. |
| `Mount<T>`, `MountWithHandle<T>` | The two mount shapes, typed. |
| `host(root, selector)` | The slot inside a root. Scoped to the root, and it names the selector when the slot is missing. |
| `hostElement(fragment)` | The element inside a mounted template. A template called with no parent returns a fragment. |
| `hosts(root, selector)` | Every slot in a root, in document order. |
| `defineStories(definition)` | The story definition, validated at load. Single object: `title` and `variants`. |
| `defineStoryModule(module)`, `defineStoryModules(modules)` | The explicit module form: a `StoryDescriptor` plus a `mount` that returns a `ComponentHandle`. |
| `storyModuleOf(definition, { id, kind?, variantOrder? })` | The adapter: one authoring story becomes a mountable `StoryModule`. |
| `normalizeVariants(variants)` | Function shorthand becomes `{ title: <key>, render }`. |
| `validateStoryDefinition`, `validateStoryDescriptor`, `validateStoryModule` | The one validator, at each level. Throws `TypeError` naming the field. |

## Why `host` is scoped

```ts
const element = root.querySelector<T>(selector);
```

A query against the document returns the FIRST match on the page, so two
views on one page share one slot and the page renders the first view's
content in both. The lookup is scoped to the component's own root.

## The story contract

The types live in `arrow-components/stories/module`: `StoryStatus`
(`live` | `draft` | `deprecated`), `StoryPresentation` (`component` |
`fixed-pane` | `fill`), `StoryFixture`, `StoryChild`, `StoryContext`,
`StoryHandle`, `StoryVariantMeta`, `StoryModule`, and the diagnostic
types `JsonValue` and `Diagnostic`. A child is a slug reference to
another story, in its own namespace: a slug never collides with a
variant or fixture id.

A variant's `render(root, context)` returns a disposer, or nothing.
`storyModuleOf` wraps each render in the component contract: `update`
with a changed variant or fixture disposes the previous render and
mounts the new one, `update` after `dispose` is a silent no-op, and
`dispose` twice is safe. The adapter removes what a render added to the
root and nothing else, so host DOM around a story survives a variant
switch even when the render returned no disposer. A render that throws
during an `update` rolls back cleanly: the next valid `update` renders
again instead of short-circuiting on stale state.

## Why `defineStories` validates

A story that renders nothing is a story that looks fine and proves
nothing. The shape is checked when the file loads, so a missing title or
an empty variants map fails with a message that names the file and the
field. So does a `fixtures` or `children` value that is not an array.

## Licence

MIT.
