/**
 * The story definition shape.
 *
 * A story is a component rendered with chosen props, in a shape a person
 * can look at. The runtime holds the shape and validates it, so a story
 * that is missing a field fails at load rather than rendering nothing.
 */

/** What a story's variants mean. */
export type StoryStatus = "live" | "draft";

/**
 * How a story is presented.
 *
 * `component` renders centred on a canvas. `view` fills the frame.
 * `auto` derives it from the file the story lives in.
 */
export type StoryKind = "view" | "component" | "auto";

/** One named state of a component. */
export interface StoryVariant {
  /** The stable id. It is the key in the viewer. */
  id?: string;
  /** What the variant is called. */
  title: string;
  /** What to look at, or why the variant exists. */
  notes?: string;
  /** Render the component with these props. */
  render: (root: Element) => void | (() => void);
}

/** The children a variant renders inside the component. */
export interface StoryChild {
  /** The story slug of the child. */
  slug: string;
  /** What the child is, for the viewer. */
  label?: string;
}

/** One story file's worth of variants. */
export interface StoryDefinition {
  /** Where the story sits in the viewer, as a path. */
  title: string;
  /** One line saying what the component is. */
  description?: string;
  /** Whether the component is real. A draft is not a promise. */
  status?: StoryStatus;
  /** How it is presented. */
  kind?: StoryKind;
  /** The named states. */
  variants: Record<string, StoryVariant>;
  /** The children a view renders. */
  children?: StoryChild[];
  /** A frame width for a readable view. */
  readableWidth?: boolean;
}

/**
 * Define a story file.
 *
 * The runtime validates the shape. A story with no variants, a variant
 * with no title, or a title that is not a string fails here, at load,
 * with a message that says which file and which field.
 */
export function defineStories(definition: StoryDefinition): StoryDefinition {
  if (!definition || typeof definition !== "object") {
    throw new Error("defineStories: the definition must be an object");
  }
  if (typeof definition.title !== "string" || definition.title.length === 0) {
    throw new Error("defineStories: the story needs a title");
  }
  if (!definition.variants || typeof definition.variants !== "object") {
    throw new Error(`defineStories: "${definition.title}" has no variants`);
  }

  const keys = Object.keys(definition.variants);
  if (keys.length === 0) {
    throw new Error(`defineStories: "${definition.title}" has no variants`);
  }

  for (const key of keys) {
    const variant = definition.variants[key];
    if (!variant || typeof variant !== "object") {
      throw new Error(`defineStories: "${definition.title}" variant "${key}" is not an object`);
    }
    if (typeof variant.title !== "string" || variant.title.length === 0) {
      throw new Error(`defineStories: "${definition.title}" variant "${key}" has no title`);
    }
    if (typeof variant.render !== "function") {
      throw new Error(`defineStories: "${definition.title}" variant "${key}" has no render`);
    }
  }

  if (definition.status && definition.status !== "live" && definition.status !== "draft") {
    throw new Error(`defineStories: "${definition.title}" has an unknown status`);
  }

  return definition;
}
