/**
 * The story module contract.
 *
 * This file is the module-side seam: the types a story host (the lab, a
 * viewer, a discovery loader) and a story module agree on, plus the ONE
 * validator every consumer calls. It lives beside the authoring seam in
 * `define-stories.ts` and is re-exported from there; there is exactly one
 * story API and one validator home.
 *
 * The handle is the component contract's `ComponentHandle<StoryContext>`.
 * `StoryHandle` is an alias, not a second interface.
 */

import type { ComponentHandle } from "../contract.js";

/** JSON values, structurally. */
export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue };

/** A diagnostic a story loader or validator reports, structurally. */
export interface Diagnostic {
  code: string;
  severity: "info" | "warning" | "error";
  message: string;
  path?: string;
  details?: Record<string, JsonValue>;
}

/**
 * How a story is presented on the canvas.
 *
 * `component` renders centred on a canvas. `fixed-pane` renders in a
 * width-controlled pane (a readable view). `fill` takes the full stage.
 */
export type StoryPresentation = "component" | "fixed-pane" | "fill";

/** One named props/state payload a variant can render against. Data-only. */
export interface StoryFixture {
  id: string;
  label: string;
  description?: string;
}

/**
 * One named state of a story, data-only. The render seam lives on the
 * authoring shape (`StoryVariant` in `define-stories.ts`); this is what a
 * descriptor lists for the viewer.
 */
export interface StoryVariantMeta {
  id: string;
  label: string;
  fixture?: string;
  note?: string;
}

/**
 * A reference to another story, by slug. Children are references, not
 * declarations: a slug lives in its own namespace and never collides
 * with a variant or fixture id.
 */
export interface StoryChild {
  /** The story slug of the child. */
  slug: string;
  /** What the child is, for the viewer. */
  label?: string;
}

/** What a story is. */
export type StoryDescriptorKind = "view" | "component";

/**
 * What a story's variants mean.
 *
 * `live` matches the shipped page exactly, ready to reference when porting.
 * `draft` is still iterating. `deprecated` is retired. Default: `draft`.
 */
export type StoryStatus = "live" | "draft" | "deprecated";

/** One story, described for the viewer. */
export interface StoryDescriptor {
  id: string;
  title: string;
  kind: StoryDescriptorKind;
  status?: StoryStatus;
  description?: string;
  guidance?: string;
  presentation?: StoryPresentation;
  sourcePath?: string;
  componentPath?: string;
  /** A frame width for a readable pane. Integer 240–1600. */
  preferredWidth?: number;
  variants?: StoryVariantMeta[];
  fixtures?: StoryFixture[];
  /** Slug references to child stories. */
  children?: StoryChild[];
}

/** The props a story is mounted and updated with. */
export interface StoryContext {
  storyId?: string;
  variant?: string;
  fixture?: unknown;
}

/** A mounted story: the component contract over `StoryContext`. */
export type StoryHandle = ComponentHandle<StoryContext>;

/** One story module: a descriptor and the mount that realizes it. */
export interface StoryModule {
  descriptor: StoryDescriptor;
  mount(root: Element, context: StoryContext): StoryHandle;
}

function requireNonemptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`Story ${field} must be a non-empty string`);
  }
  return value;
}

function optionalString(value: unknown, field: string): void {
  if (value !== undefined) requireNonemptyString(value, field);
}

function requireArray<T>(value: T[] | undefined, field: string): readonly T[] {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new TypeError(`Story ${field} must be an array`);
  }
  return value;
}

const KINDS: readonly StoryDescriptorKind[] = ["view", "component"];
const STATUSES: readonly StoryStatus[] = ["live", "draft", "deprecated"];
const PRESENTATIONS: readonly StoryPresentation[] = ["component", "fixed-pane", "fill"];

/**
 * Validate one descriptor. Throws `TypeError` naming the failing field.
 *
 * Rules: non-empty `id`/`title`; `kind` ∈ {view, component}; `status` ∈
 * {live, draft, deprecated}; `presentation` ∈ {component, fixed-pane, fill};
 * `preferredWidth` an integer in 240–1600; `variants`, `fixtures` and
 * `children` are arrays when present; ids unique across variants and
 * fixtures, while child slugs are references in their own namespace and
 * are unique among themselves; a variant's `fixture` must exist in
 * `fixtures` when `fixtures` is present; optional strings are non-empty
 * when present.
 */
export function validateStoryDescriptor(descriptor: StoryDescriptor): void {
  if (!descriptor || typeof descriptor !== "object") {
    throw new TypeError("Story descriptor must be an object");
  }
  requireNonemptyString(descriptor.id, "id");
  requireNonemptyString(descriptor.title, "title");
  if (!KINDS.includes(descriptor.kind)) {
    throw new TypeError(`Story ${descriptor.id} has an unknown kind`);
  }
  if (descriptor.status !== undefined && !STATUSES.includes(descriptor.status)) {
    throw new TypeError(`Story ${descriptor.id} has an unknown status`);
  }
  if (
    descriptor.presentation !== undefined &&
    !PRESENTATIONS.includes(descriptor.presentation)
  ) {
    throw new TypeError(`Story ${descriptor.id} has an unknown presentation`);
  }
  if (descriptor.preferredWidth !== undefined) {
    if (
      !Number.isInteger(descriptor.preferredWidth) ||
      descriptor.preferredWidth < 240 ||
      descriptor.preferredWidth > 1600
    ) {
      throw new TypeError(
        `Story ${descriptor.id} preferredWidth must be an integer between 240 and 1600`,
      );
    }
  }
  optionalString(descriptor.description, `${descriptor.id} description`);
  optionalString(descriptor.guidance, `${descriptor.id} guidance`);
  optionalString(descriptor.sourcePath, `${descriptor.id} sourcePath`);
  optionalString(descriptor.componentPath, `${descriptor.id} componentPath`);

  const fixtureIds = new Set<string>();
  for (const fixture of requireArray(descriptor.fixtures, `${descriptor.id} fixtures`)) {
    if (!fixture || typeof fixture !== "object") {
      throw new TypeError(`Story ${descriptor.id} fixture must be an object`);
    }
    requireNonemptyString(fixture.id, `${descriptor.id} fixture id`);
    requireNonemptyString(fixture.label, `${descriptor.id} fixture label`);
    optionalString(fixture.description, `${descriptor.id} fixture description`);
    fixtureIds.add(fixture.id);
  }

  const seen = new Set<string>();
  for (const variant of requireArray(descriptor.variants, `${descriptor.id} variants`)) {
    if (!variant || typeof variant !== "object") {
      throw new TypeError(`Story ${descriptor.id} variant must be an object`);
    }
    requireNonemptyString(variant.id, `${descriptor.id} variant id`);
    requireNonemptyString(variant.label, `${descriptor.id} variant label`);
    optionalString(variant.note, `${descriptor.id} variant note`);
    if (variant.fixture !== undefined) {
      requireNonemptyString(variant.fixture, `${descriptor.id} variant fixture`);
      if (descriptor.fixtures && !fixtureIds.has(variant.fixture)) {
        throw new TypeError(
          `Story ${descriptor.id} variant "${variant.id}" names an undeclared fixture`,
        );
      }
    }
    if (seen.has(variant.id)) {
      throw new TypeError(`Story ${descriptor.id} has duplicate id "${variant.id}"`);
    }
    seen.add(variant.id);
  }

  const childSlugs = new Set<string>();
  for (const child of requireArray(descriptor.children, `${descriptor.id} children`)) {
    if (!child || typeof child !== "object") {
      throw new TypeError(`Story ${descriptor.id} child must be an object`);
    }
    requireNonemptyString(child.slug, `${descriptor.id} child slug`);
    optionalString(child.label, `${descriptor.id} child label`);
    if (childSlugs.has(child.slug)) {
      throw new TypeError(`Story ${descriptor.id} has duplicate child slug "${child.slug}"`);
    }
    childSlugs.add(child.slug);
  }

  for (const fixture of requireArray(descriptor.fixtures, `${descriptor.id} fixtures`)) {
    if (seen.has(fixture.id)) {
      throw new TypeError(`Story ${descriptor.id} has duplicate id "${fixture.id}"`);
    }
    seen.add(fixture.id);
  }
}

/**
 * Validate one story module: its descriptor plus a callable `mount`.
 * Throws `TypeError`.
 */
export function validateStoryModule(module: StoryModule): void {
  if (!module || typeof module !== "object") {
    throw new TypeError("Story module must be an object");
  }
  if (typeof module.mount !== "function") {
    throw new TypeError("Story module must have a mount function");
  }
  validateStoryDescriptor(module.descriptor);
}
