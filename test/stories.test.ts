import { describe, expect, it, vi } from "vitest";
import type { ComponentHandle, Disposer } from "../src/contract.js";
import {
  defineStories,
  defineStoryModule,
  defineStoryModules,
  normalizeVariants,
  storyModuleOf,
  validateStoryDefinition,
  validateStoryDescriptor,
  validateStoryModule,
} from "../src/stories/define-stories.js";
import type { StoryContext, StoryModule } from "../src/stories/module.js";

const ctx = (over: Partial<StoryContext> = {}): StoryContext => ({ ...over });

describe("validateStoryDescriptor", () => {
  const base = { id: "pill", title: "Pill", kind: "view", variants: [] } as const;
  it("accepts the full descriptor superset", () => {
    expect(() =>
      validateStoryDescriptor({
        ...base,
        status: "deprecated",
        presentation: "fill",
        preferredWidth: 640,
        fixtures: [{ id: "f", label: "F" }],
        children: [{ slug: "child", label: "C" }],
        description: "d", guidance: "g", sourcePath: "s", componentPath: "c",
      }),
    ).not.toThrow();
  });
  it("rejects unknown status/kind/presentation and out-of-range preferredWidth", () => {
    expect(() => validateStoryDescriptor({ ...base, status: "ready" as never })).toThrow(TypeError);
    expect(() => validateStoryDescriptor({ ...base, kind: "page" as never })).toThrow(TypeError);
    expect(() => validateStoryDescriptor({ ...base, presentation: "workbench" as never })).toThrow(TypeError);
    expect(() => validateStoryDescriptor({ ...base, preferredWidth: 239 })).toThrow(TypeError);
    expect(() => validateStoryDescriptor({ ...base, preferredWidth: 1601 })).toThrow(TypeError);
    expect(() => validateStoryDescriptor({ ...base, preferredWidth: 640.5 })).toThrow(TypeError);
  });
  it("rejects duplicate ids across variants and fixtures", () => {
    expect(() =>
      validateStoryDescriptor({
        ...base,
        variants: [{ id: "x", label: "X" }],
        fixtures: [{ id: "x", label: "X" }],
      }),
    ).toThrow(TypeError);
  });
  it("rejects a variant fixture that fixtures does not declare", () => {
    expect(() =>
      validateStoryDescriptor({
        ...base,
        variants: [{ id: "v", label: "V", fixture: "missing" }],
        fixtures: [{ id: "f", label: "F" }],
      }),
    ).toThrow(TypeError);
  });
  it("rejects empty optional strings when present", () => {
    expect(() => validateStoryDescriptor({ ...base, description: "  " })).toThrow(TypeError);
  });

  it("rejects duplicate child slugs", () => {
    expect(() =>
      validateStoryDescriptor({
        ...base,
        children: [{ slug: "child", label: "C" }, { slug: "child", label: "C again" }],
      }),
    ).toThrow(TypeError);
    expect(() =>
      validateStoryDescriptor({
        ...base,
        children: [{ slug: "child" }, { slug: "child" }],
      }),
    ).toThrow(/duplicate child slug/);
  });

  it("keeps child slugs out of the variant and fixture id namespace", () => {
    expect(() =>
      validateStoryDescriptor({
        ...base,
        variants: [{ id: "shared", label: "V" }],
        fixtures: [{ id: "data", label: "F" }],
        children: [{ slug: "shared" }, { slug: "data" }],
      }),
    ).not.toThrow();
  });

  it("rejects non-array fixtures with a named error", () => {
    expect(() => validateStoryDescriptor({ ...base, fixtures: {} as never })).toThrow(TypeError);
    expect(() => validateStoryDescriptor({ ...base, fixtures: {} as never })).toThrow(
      /fixtures must be an array/,
    );
  });

  it("rejects non-array children with a named error", () => {
    expect(() => validateStoryDescriptor({ ...base, children: "child" as never })).toThrow(TypeError);
    expect(() => validateStoryDescriptor({ ...base, children: "child" as never })).toThrow(
      /children must be an array/,
    );
  });
});

describe("defineStories / module APIs", () => {
  const render = (): void => {};
  it("defineStories keeps the single-object signature and returns the definition", () => {
    const def = { title: "Signal Pill", variants: { Default: render } };
    expect(defineStories(def)).toBe(def);
  });
  it("defineStories still rejects a definition without title or variants", () => {
    expect(() => defineStories({ variants: {} } as never)).toThrow();
    expect(() => defineStories({ title: "T", variants: {} } as never)).toThrow();
  });

  it("defineStories names fixtures and children that are not arrays", () => {
    const definition = { title: "Signal Pill", variants: { Default: render } };
    expect(() => defineStories({ ...definition, fixtures: {} as never })).toThrow(TypeError);
    expect(() => defineStories({ ...definition, fixtures: {} as never })).toThrow(
      /^defineStories: .*fixtures must be an array/,
    );
    expect(() => validateStoryDefinition({ ...definition, children: 7 as never })).toThrow(TypeError);
    expect(() => validateStoryDefinition({ ...definition, children: 7 as never })).toThrow(
      /^defineStories: .*children must be an array/,
    );
  });
  it("defineStoryModule validates and returns the module; defineStoryModules freezes the array", () => {
    const module: StoryModule = {
      descriptor: { id: "m", title: "M", kind: "component", variants: [] },
      mount: () => ({ update: () => {}, dispose: () => {} }),
    };
    expect(defineStoryModule(module)).toBe(module);
    const list = defineStoryModules([module]);
    expect(Object.isFrozen(list)).toBe(true);
    expect(() => defineStoryModules([{ ...module, descriptor: { ...module.descriptor, id: "" } }])).toThrow(TypeError);
  });
});

describe("normalizeVariants", () => {
  it("normalizes function shorthand to title+render keyed by the record key", () => {
    const fn = (): void => {};
    const out = normalizeVariants({ "Default (fixture catalogue)": fn });
    expect(out["Default (fixture catalogue)"].title).toBe("Default (fixture catalogue)");
    expect(out["Default (fixture catalogue)"].render).toBe(fn);
  });
});

describe("storyModuleOf", () => {
  const build = () => {
    const disposeA = vi.fn();
    const disposeB = vi.fn();
    const renderA = vi.fn(() => disposeA);
    const renderB = vi.fn(() => disposeB);
    const definition = {
      title: "Signal Pill",
      status: "live" as const,
      variants: { A: renderA, B: renderB },
    };
    return { definition, renderA, renderB, disposeA, disposeB };
  };

  it("mounts the variant named by the context and defaults to the first variant", () => {
    const { definition, renderA, renderB } = build();
    const module = storyModuleOf(definition, { id: "signal-pill" });
    const root = document.createElement("div");
    module.mount(root, ctx());
    expect(renderA).toHaveBeenCalledWith(root, ctx());
    expect(renderB).not.toHaveBeenCalled();
  });

  it("throws TypeError for an unknown variant", () => {
    const { definition } = build();
    const module = storyModuleOf(definition, { id: "signal-pill" });
    expect(() => module.mount(document.createElement("div"), ctx({ variant: "nope" }))).toThrow(TypeError);
  });

  it("update with a new variant disposes the previous render exactly once and renders the new one", () => {
    const { definition, renderA, renderB, disposeA } = build();
    const handle = storyModuleOf(definition, { id: "p" }).mount(document.createElement("div"), ctx({ variant: "A" }));
    handle.update(ctx({ variant: "B" }));
    expect(disposeA).toHaveBeenCalledTimes(1);
    expect(renderB).toHaveBeenCalledTimes(1);
  });

  it("update after dispose is a silent no-op and dispose is idempotent", () => {
    const { definition, disposeA } = build();
    const handle = storyModuleOf(definition, { id: "p" }).mount(document.createElement("div"), ctx({ variant: "A" }));
    handle.dispose();
    handle.dispose();
    handle.update(ctx({ variant: "B" }));
    expect(disposeA).toHaveBeenCalledTimes(1);
  });

  it("derives the descriptor and StoryVariantMeta list", () => {
    const { definition } = build();
    const module = storyModuleOf(
      { ...definition, fixtures: [{ id: "f", label: "F" }], variants: { A: { title: "A", render: () => {}, fixture: "f", notes: "n" }, B: () => {} } },
      { id: "p", kind: "view" },
    );
    expect(module.descriptor).toMatchObject({ id: "p", title: "Signal Pill", kind: "view", status: "live" });
    expect(module.descriptor.variants).toEqual([
      { id: "A", label: "A", fixture: "f", note: "n" },
      { id: "B", label: "B" },
    ]);
    validateStoryModule(module); // the adapter's output passes the one validator
  });

  it("satisfies the ComponentHandle<StoryContext> contract structurally", () => {
    const { definition } = build();
    const handle: ComponentHandle<StoryContext> = storyModuleOf(definition, { id: "p" }).mount(document.createElement("div"), ctx());
    expect(typeof handle.update).toBe("function");
    expect(typeof handle.dispose).toBe("function");
  });

  it("validates the definition and the id before adapting", () => {
    const render = (): void => {};
    expect(() => storyModuleOf({ title: "Signal Pill", variants: {} }, { id: "p" })).toThrow(TypeError);
    expect(() => storyModuleOf({ variants: { A: render } } as never, { id: "p" })).toThrow(TypeError);
    expect(() => storyModuleOf({ title: "Signal Pill", variants: { A: render } }, { id: "" })).toThrow(TypeError);
  });

  it("recovers when a render throws during a variant update", () => {
    const renderA = (root: Element): Disposer => {
      const node = document.createElement("span");
      node.textContent = "A";
      root.append(node);
      return () => node.remove();
    };
    const renderB = (root: Element): void => {
      const node = document.createElement("span");
      node.textContent = "B";
      root.append(node);
      throw new Error("render exploded");
    };
    const root = document.createElement("div");
    const handle = storyModuleOf(
      { title: "Signal Pill", variants: { A: renderA, B: renderB } },
      { id: "p" },
    ).mount(root, ctx({ variant: "A" }));
    expect(() => handle.update(ctx({ variant: "B" }))).toThrow("render exploded");
    expect(root.textContent).not.toContain("B");
    // The failed update must not pin the old state: a later valid update re-renders.
    handle.update(ctx({ variant: "A" }));
    expect(root.textContent).toBe("A");
  });

  it("recovers when a render throws during a fixture update", () => {
    const render = vi.fn((root: Element, context: StoryContext): Disposer | void => {
      if (context.fixture === "bad") {
        throw new Error("bad fixture");
      }
      const node = document.createElement("span");
      node.textContent = String(context.fixture);
      root.append(node);
      return () => node.remove();
    });
    const root = document.createElement("div");
    const handle = storyModuleOf(
      { title: "Signal Pill", variants: { Default: render } },
      { id: "p" },
    ).mount(root, ctx({ variant: "Default", fixture: "good" }));
    expect(root.textContent).toBe("good");
    expect(() => handle.update(ctx({ variant: "Default", fixture: "bad" }))).toThrow("bad fixture");
    // Retrying the failed context must render again, not short-circuit.
    expect(() => handle.update(ctx({ variant: "Default", fixture: "bad" }))).toThrow("bad fixture");
    handle.update(ctx({ variant: "Default", fixture: "good" }));
    expect(render).toHaveBeenCalledTimes(4);
    expect(root.textContent).toBe("good");
  });

  it("removes the previous variant DOM when the render returns nothing", () => {
    const root = document.createElement("div");
    const hostNode = document.createElement("aside");
    root.append(hostNode);
    const renderA = (target: Element): void => {
      const node = document.createElement("b");
      node.textContent = "A";
      target.append(node);
    };
    const renderB = (target: Element): void => {
      const node = document.createElement("i");
      node.textContent = "B";
      target.append(node);
    };
    const handle = storyModuleOf(
      { title: "Signal Pill", variants: { A: renderA, B: renderB } },
      { id: "p" },
    ).mount(root, ctx({ variant: "A" }));
    expect(root.textContent).toBe("A");
    handle.update(ctx({ variant: "B" }));
    expect(root.textContent).toBe("B");
    expect(root.contains(hostNode)).toBe(true);
  });

  it("dispose removes the story DOM and leaves host DOM alone", () => {
    const root = document.createElement("div");
    const hostNode = document.createElement("aside");
    root.append(hostNode);
    const render = (target: Element): void => {
      const node = document.createElement("b");
      node.textContent = "story";
      target.append(node);
    };
    const handle = storyModuleOf(
      { title: "Signal Pill", variants: { Default: render } },
      { id: "p" },
    ).mount(root, ctx());
    handle.dispose();
    expect(root.textContent).toBe("");
    expect(root.contains(hostNode)).toBe(true);
  });

  it("a failed update leaves the mounted render in place", () => {
    const { definition, renderA, disposeA } = build();
    const root = document.createElement("div");
    const handle = storyModuleOf(definition, { id: "p" }).mount(root, ctx({ variant: "A" }));
    expect(() => handle.update(ctx({ variant: "nope" }))).toThrow(TypeError);
    expect(disposeA).not.toHaveBeenCalled();
    expect(renderA).toHaveBeenCalledTimes(1);
  });
});
