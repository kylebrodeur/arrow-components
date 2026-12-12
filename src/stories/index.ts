/**
 * The story seams, one place to import from.
 *
 * `./module.js` is the module-side type seam (what a host mounts);
 * `./define-stories.js` is the authoring seam (what a story file calls).
 * Same story API, one validator home.
 */

export * from "./module.js";
export {
  defineStories,
  defineStoryModule,
  defineStoryModules,
  normalizeVariants,
  storyModuleOf,
  validateStoryDefinition,
  validateStoryModule,
} from "./define-stories.js";
export type {
  StoryDefinition,
  StoryKind,
  StoryModuleOfOptions,
  StoryVariant,
  StoryVariantInput,
} from "./define-stories.js";
