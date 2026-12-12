/**
 * arrow-components: the copy-ready Arrow pieces.
 *
 * The things every Arrow project writes for itself: the component
 * contract, the host helpers, and the story definition.
 *
 * Import what you need:
 *
 *   import { ComponentHandle, host, defineStories, storyModuleOf } from "arrow-components";
 *   import type { StoryModule, StoryContext, Diagnostic } from "arrow-components/stories";
 */

export type { ComponentHandle, Disposer, Mount, MountWithHandle } from "./contract.js";
export { hostElement, host, hosts } from "./host.js";
export {
  defineStories,
  defineStoryModule,
  defineStoryModules,
  normalizeVariants,
  storyModuleOf,
  validateStoryDefinition,
  validateStoryDescriptor,
  validateStoryModule,
} from "./stories/define-stories.js";
export type {
  Diagnostic,
  JsonValue,
  StoryChild,
  StoryContext,
  StoryDefinition,
  StoryDescriptor,
  StoryDescriptorKind,
  StoryFixture,
  StoryHandle,
  StoryKind,
  StoryModule,
  StoryModuleOfOptions,
  StoryPresentation,
  StoryStatus,
  StoryVariant,
  StoryVariantInput,
  StoryVariantMeta,
} from "./stories/define-stories.js";
