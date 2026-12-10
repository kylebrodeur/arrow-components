/**
 * arrow-components: the copy-ready Arrow pieces.
 *
 * The things every Arrow project writes for itself: the component
 * contract, the host helpers, and the story definition.
 *
 * Import what you need:
 *
 *   import { ComponentHandle, host, defineStories } from "arrow-components";
 */

export type { ComponentHandle, Disposer, Mount, MountWithHandle } from "./contract.js";
export { hostElement, host, hosts } from "./host.js";
export { defineStories } from "./stories/define-stories.js";
export type {
  StoryDefinition,
  StoryVariant,
  StoryChild,
  StoryKind,
  StoryStatus,
} from "./stories/define-stories.js";
