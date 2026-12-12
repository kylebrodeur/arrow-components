/**
 * The story definition shape.
 *
 * A story is a component rendered with chosen props, in a shape a person
 * can look at. The runtime holds the shape and validates it, so a story
 * that is missing a field fails at load rather than rendering nothing.
 *
 * ONE API, TWO SEAMS.
 *
 * `defineStories(definition)` takes a single object — the authoring seam
 * (`StoryDefinition` with per-variant `render` functions). That signature
 * is preserved; it never grows an array form.
 *
 * The module seam (`StoryModule` in `./module.js`) is what a host mounts.
 * Authors reach it through `storyModuleOf(definition)` (an adapter that
 * dispatches `mount` to the variant's `render`) or directly through
 * `defineStoryModule` / `defineStoryModules` — the explicit module APIs.
 * The array form lives at `defineStoryModules`, never on `defineStories`.
 *
 * There is exactly one validator home: this file and `./module.js` share
 * it, and discovery-time loading calls `validateStoryModule` from here.
 */

import type { Disposer } from "../contract.js";
import type {
  StoryChild,
  StoryContext,
  StoryDescriptor,
  StoryDescriptorKind,
  StoryFixture,
  StoryHandle,
  StoryModule,
  StoryPresentation,
  StoryStatus,
  StoryVariantMeta,
} from "./module.js";
import { validateStoryDescriptor, validateStoryModule } from "./module.js";

export {
  validateStoryDescriptor,
  validateStoryModule,
} from "./module.js";
export type {
  Diagnostic,
  JsonValue,
  StoryChild,
  StoryContext,
  StoryDescriptor,
  StoryDescriptorKind,
  StoryFixture,
  StoryHandle,
  StoryModule,
  StoryPresentation,
  StoryStatus,
  StoryVariantMeta,
} from "./module.js";

/**
 * How a story is framed in the viewer.
 *
 * `component` renders centred on a canvas. `view` fills the frame.
 * `auto` derives it from the file the story lives in — the consumer's
 * derive step resolves it, so a `StoryDescriptor` never carries `auto`.
 */
export type StoryKind = "view" | "component" | "auto";

/**
 * One named state of a component, with the render that realizes it.
 *
 * The variant is the render seam: imperative mounts live here. A host
 * that only needs to describe a variant uses `StoryVariantMeta`.
 */
export interface StoryVariant {
  /** The stable id. Defaults to the key in `variants`. */
  id?: string;
  /** What the variant is called. */
  title: string;
  /** What to look at, or why the variant exists. */
  notes?: string;
  /** The id of the fixture this variant renders against. */
  fixture?: string;
  /**
   * Render the component with these props.
   *
   * The context carries the resolved variant and fixture. Whatever is
   * returned is the render's disposer; a render that owns nothing returns
   * nothing.
   */
  render: (root: Element, context: StoryContext) => void | Disposer;
}

/** A variant, or the render function alone (the title becomes the key). */
export type StoryVariantInput =
  | StoryVariant
  | ((root: Element, context: StoryContext) => void | Disposer);

/** One story file's worth of variants. The single-object authoring shape. */
export interface StoryDefinition {
  /** Where the story sits in the viewer, as a path. */
  title: string;
  /** The stable id. Defaults to the consumer's path-derived slug. */
  id?: string;
  /** One line saying what the component is. */
  description?: string;
  /** How to work with it, for the reader. */
  guidance?: string;
  /** Whether the component is real. A draft is not a promise. */
  status?: StoryStatus;
  /** How it is framed. */
  kind?: StoryKind;
  /** How it is presented on the canvas. */
  presentation?: StoryPresentation;
  /** A frame width for a readable pane. Integer 240–1600. */
  preferredWidth?: number;
  /** Repo-relative override for where the component lives. */
  componentPath?: string;
  /** Where the story's source lives, for the record. */
  sourcePath?: string;
  /** The props/state payloads variants can render against. */
  fixtures?: StoryFixture[];
  /** Slug references to the children a view renders. */
  children?: StoryChild[];
  /** The named states. */
  variants: Record<string, StoryVariantInput>;
}

const KINDS: readonly StoryKind[] = ["view", "component", "auto"];

function requireString(value: unknown, message: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new TypeError(message);
  }
  return value;
}

function optionalText(value: unknown, message: string): void {
  if (value !== undefined && (typeof value !== "string" || value.trim().length === 0)) {
    throw new TypeError(message);
  }
}

/**
 * Normalize a variant record: a function shorthand becomes
 * `{ title: <key>, render: fn }`; object variants pass through untouched.
 */
export function normalizeVariants(
  variants: Record<string, StoryVariantInput>,
): Record<string, StoryVariant> {
  const normalized: Record<string, StoryVariant> = {};
  for (const [key, variant] of Object.entries(variants)) {
    normalized[key] =
      typeof variant === "function" ? { title: key, render: variant } : variant;
  }
  return normalized;
}

/** The descriptor a definition implies, for validation and for hosts. */
function descriptorFrom(definition: StoryDefinition): StoryDescriptor {
  const kind: StoryDescriptorKind =
    definition.kind === "view" || definition.kind === "component"
      ? definition.kind
      : "component";
  const variants = normalizeVariants(definition.variants);
  return {
    id: definition.id ?? "story",
    title: definition.title,
    kind,
    ...(definition.status !== undefined ? { status: definition.status } : {}),
    ...(definition.description !== undefined ? { description: definition.description } : {}),
    ...(definition.guidance !== undefined ? { guidance: definition.guidance } : {}),
    ...(definition.presentation !== undefined ? { presentation: definition.presentation } : {}),
    ...(definition.preferredWidth !== undefined ? { preferredWidth: definition.preferredWidth } : {}),
    ...(definition.componentPath !== undefined ? { componentPath: definition.componentPath } : {}),
    ...(definition.sourcePath !== undefined ? { sourcePath: definition.sourcePath } : {}),
    ...(definition.fixtures !== undefined ? { fixtures: definition.fixtures } : {}),
    ...(definition.children !== undefined ? { children: definition.children } : {}),
    variants: Object.entries(variants).map(([key, variant]) => {
      return {
        id: key,
        label: variant.title,
        ...(variant.fixture !== undefined ? { fixture: variant.fixture } : {}),
        ...(variant.notes !== undefined ? { note: variant.notes } : {}),
      };
    }),
  };
}

/**
 * Validate an authoring-shape story. Throws `TypeError` naming the file
 * field that failed, with the messages the load-time contract has always
 * carried ("has no title", "no variants", "an unknown status").
 */
export function validateStoryDefinition(definition: StoryDefinition): void {
  if (!definition || typeof definition !== "object") {
    throw new TypeError("defineStories: the definition must be an object");
  }
  requireString(definition.title, "defineStories: the story needs a title");
  if (!definition.variants || typeof definition.variants !== "object") {
    throw new TypeError(`defineStories: "${definition.title}" has no variants`);
  }
  const keys = Object.keys(definition.variants);
  if (keys.length === 0) {
    throw new TypeError(`defineStories: "${definition.title}" has no variants`);
  }
  for (const key of keys) {
    const variant = definition.variants[key];
    if (typeof variant === "function") {
      continue;
    }
    if (!variant || typeof variant !== "object") {
      throw new TypeError(
        `defineStories: "${definition.title}" variant "${key}" is not an object`,
      );
    }
    requireString(
      variant.title,
      `defineStories: "${definition.title}" variant "${key}" has no title`,
    );
    if (typeof variant.render !== "function") {
      throw new TypeError(
        `defineStories: "${definition.title}" variant "${key}" has no render`,
      );
    }
    optionalText(variant.notes, `defineStories: "${definition.title}" variant "${key}" notes must be a non-empty string`);
    optionalText(variant.fixture, `defineStories: "${definition.title}" variant "${key}" fixture must be a non-empty string`);
  }
  if (definition.status !== undefined && !["live", "draft", "deprecated"].includes(definition.status)) {
    throw new TypeError(`defineStories: "${definition.title}" has an unknown status`);
  }
  if (definition.kind !== undefined && !KINDS.includes(definition.kind)) {
    throw new TypeError(`defineStories: "${definition.title}" has an unknown kind`);
  }
  if (definition.fixtures !== undefined && !Array.isArray(definition.fixtures)) {
    throw new TypeError(`defineStories: "${definition.title}" fixtures must be an array`);
  }
  if (definition.children !== undefined && !Array.isArray(definition.children)) {
    throw new TypeError(`defineStories: "${definition.title}" children must be an array`);
  }
  // The shared descriptor rules (presentation, preferredWidth, fixtures,
  // children, duplicate ids, fixture cross-check, optional strings) are
  // the one validator's rules — run them over the implied descriptor.
  validateStoryDescriptor(descriptorFrom(definition));
}

/**
 * Define a story file.
 *
 * The runtime validates the shape. A story with no variants, a variant
 * with no title, or a title that is not a string fails here, at load,
 * with a message that says which file and which field.
 */
export function defineStories(definition: StoryDefinition): StoryDefinition {
  validateStoryDefinition(definition);
  return definition;
}

/**
 * Define a story module — the explicit module API for authors who write
 * `descriptor` + `mount` directly instead of per-variant renders.
 */
export function defineStoryModule(module: StoryModule): StoryModule {
  validateStoryModule(module);
  return module;
}

/**
 * Define a set of story modules — the explicit array form. It lives here,
 * under its own name; `defineStories` is and stays single-object.
 */
export function defineStoryModules(modules: StoryModule[]): readonly StoryModule[] {
  for (const module of modules) {
    validateStoryModule(module);
  }
  return Object.freeze([...modules]);
}

/** What `storyModuleOf` needs to describe the module. */
export interface StoryModuleOfOptions {
  /** The story's stable id. */
  id: string;
  /** The resolved descriptor kind (`auto` is resolved by the caller). */
  kind?: StoryDescriptorKind;
  /** Variant key order for the viewer; defaults to insertion order. */
  variantOrder?: string[];
}

/**
 * Adapt an authoring-shape story to a mountable story module.
 *
 * `mount(root, ctx)` dispatches to the variant named by `ctx.variant`
 * (the first variant when absent) and wraps the render's disposer in the
 * component contract: `update` with a changed variant or fixture
 * disposes the previous render and mounts the new one, `update` after
 * `dispose` is a silent no-op, and `dispose` twice is safe.
 *
 * The adapter owns exactly what a render adds to the root: switching or
 * disposing removes that DOM even when a render returned no disposer, and
 * never touches the host DOM that was already there. A render that throws
 * leaves the handle recoverable — the failed update is rolled back, so the
 * next valid `update` renders instead of short-circuiting on stale state.
 */
export function storyModuleOf(
  definition: StoryDefinition,
  options: StoryModuleOfOptions,
): StoryModule {
  validateStoryDefinition(definition);
  requireString(options.id, "storyModuleOf: the story needs an id");
  const variants = normalizeVariants(definition.variants);
  const order = options.variantOrder ?? Object.keys(variants);
  const descriptor = descriptorFrom(definition);
  const module: StoryModule = {
    descriptor: {
      ...descriptor,
      id: options.id,
      kind:
        options.kind ??
        (descriptor.kind === "view" || descriptor.kind === "component"
          ? descriptor.kind
          : "component"),
    },
    mount(root: Element, context: StoryContext): StoryHandle {
      const initialKey = context.variant ?? order[0] ?? "";
      const initialVariant = variants[initialKey];
      if (!initialVariant) {
        throw new TypeError(`Story "${definition.title}" has no variant "${initialKey}"`);
      }
      let disposed = false;
      let mounted = false;
      let currentKey = initialKey;
      let currentFixture = context.fixture;
      let disposer: Disposer | undefined;
      // The nodes the current render added to the root. Everything else in
      // the root belongs to the host and is never touched.
      let storyNodes: readonly ChildNode[] = [];

      const removeStoryDom = (): void => {
        disposer?.();
        disposer = undefined;
        for (const node of storyNodes) {
          node.remove();
        }
        storyNodes = [];
      };

      const mountVariant = (nextKey: string, next: StoryContext): void => {
        const nextVariant = variants[nextKey];
        if (!nextVariant) {
          throw new TypeError(`Story "${definition.title}" has no variant "${nextKey}"`);
        }
        removeStoryDom();
        mounted = false;
        const before = new Set(Array.from(root.childNodes));
        let result: void | Disposer;
        try {
          result = nextVariant.render(root, next);
        } catch (error) {
          // A render that threw owns nothing: drop whatever it managed
          // to leave behind.
          for (const node of Array.from(root.childNodes)) {
            if (!before.has(node)) {
              node.remove();
            }
          }
          throw error;
        }
        disposer = typeof result === "function" ? result : undefined;
        // The nodes the render added since the snapshot, and nothing else.
        storyNodes = Array.from(root.childNodes).filter((node) => !before.has(node));
        mounted = true;
      };

      mountVariant(initialKey, context);
      currentKey = initialKey;
      currentFixture = context.fixture;
      return {
        update(next: StoryContext): void {
          if (disposed) {
            return;
          }
          const nextKey = next.variant ?? order[0] ?? "";
          // A failed update mounts nothing, so the remembered state must
          // not skip the next render.
          if (mounted && nextKey === currentKey && next.fixture === currentFixture) {
            return;
          }
          mountVariant(nextKey, next);
          currentKey = nextKey;
          currentFixture = next.fixture;
        },
        dispose(): void {
          if (disposed) {
            return;
          }
          disposed = true;
          removeStoryDom();
        },
      };
    },
  };
  return module;
}
