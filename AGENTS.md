# AGENTS.md - arrow-components

This repo is the copy-ready Arrow.js pieces: the code that every Arrow
project writes for itself.

## What belongs here

| Path | Rule |
|---|---|
| `src/contract.ts` | The component contract. One interface, one shape. |
| `src/host.ts` | The host helpers. |
| `src/stories/` | The story definition and its validation. |
| `test/` | A test per behaviour that a project would otherwise get wrong. |

## What does NOT belong here

- **The scanner.** The guard lives in its own repo.
- **The conventions.** The skills repo teaches the contract; this repo
  ships the code.
- **Product behaviour.** No host repo's components, no product's tokens.
- **A second copy of a contract.** If a project already has one, it points
  here.

## The rules for changing this repo

1. **The contract is one interface.** `ComponentHandle<T>` is the shape
   every Arrow component returns. A second shape, or a variant of it,
   splits the ecosystem again.
2. **A behaviour a project would get wrong needs a test.** The scoped slot
   lookup, the fragment-to-element step and the story validation are each
   there because every project has made that mistake.
3. **The guard scans this repo.** `pnpm check` runs it over `src/`.
4. **No dependencies beyond TypeScript and Arrow.** These are imported by
   every Arrow project, so a dependency here is a dependency everywhere.

## The checks

```sh
pnpm check
```

That is: the typecheck, the guard over `src/`, and the test suite. All
three must be green before a commit lands.

## The prose rules

No em dashes and no en dashes. No personal identifiers, no product names,
no paths from a specific project.
