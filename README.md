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
| `defineStories(definition)` | The story definition, validated at load. |

## Why `host` is scoped

```ts
const element = root.querySelector<T>(selector);
```

A query against the document returns the FIRST match on the page, so two
views on one page share one slot and the page renders the first view's
content in both. The lookup is scoped to the component's own root.

## Why `defineStories` validates

A story that renders nothing is a story that looks fine and proves
nothing. The shape is checked when the file loads, so a missing title or
an empty variants map fails with a message that names the file and the
field.

## Licence

MIT.
