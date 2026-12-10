import { describe, expect, it } from "vitest";
import { defineStories } from "../src/stories/define-stories.js";
import { host, hostElement, hosts } from "../src/host.js";

describe("the host helpers", () => {
  it("takes the element out of a mounted template", () => {
    const fragment = document.createDocumentFragment();
    const div = document.createElement("div");
    div.className = "slot";
    fragment.append(div);

    expect(hostElement(fragment)).toBe(div);
  });

  it("throws when a template produced no element", () => {
    // A slot with no element is a mount that would silently do nothing, so
    // it fails loudly.
    expect(() => hostElement(document.createDocumentFragment())).toThrow(/no element/);
  });

  it("scopes the slot lookup to the root", () => {
    // Two views on one page. A query against the document returns the
    // FIRST match, so both views would get the first view's slot.
    const page = document.createElement("div");
    const first = document.createElement("section");
    first.innerHTML = '<div data-header="first"></div>';
    const second = document.createElement("section");
    second.innerHTML = '<div data-header="second"></div>';
    page.append(first, second);

    expect(host(first, "[data-header]").getAttribute("data-header")).toBe("first");
    expect(host(second, "[data-header]").getAttribute("data-header")).toBe("second");
  });

  it("names the selector when the slot is missing", () => {
    const root = document.createElement("div");
    expect(() => host(root, "[data-nope]")).toThrow(/data-nope/);
  });

  it("finds every slot in document order", () => {
    const root = document.createElement("div");
    root.innerHTML = '<i data-row></i><i data-row></i><i data-row></i>';
    expect(hosts(root, "[data-row]")).toHaveLength(3);
  });
});

describe("the story definition", () => {
  it("accepts a well formed story", () => {
    const story = defineStories({
      title: "Components / Thing",
      variants: {
        One: { title: "One", render: () => {} },
      },
    });
    expect(story.variants.One.title).toBe("One");
  });

  it("fails at load when a variant is missing its title", () => {
    // A story that renders nothing is a story that looks fine and proves
    // nothing, so the shape is checked when the file loads.
    expect(() =>
      defineStories({
        title: "Components / Thing",
        // @ts-expect-error the title is deliberately missing
        variants: { Broken: { render: () => {} } },
      })
    ).toThrow(/has no title/);
  });

  it("fails at load when there are no variants", () => {
    expect(() => defineStories({ title: "Components / Thing", variants: {} })).toThrow(
      /no variants/,
    );
  });

  it("fails at load on an unknown status", () => {
    expect(() =>
      defineStories({
        title: "Components / Thing",
        status: "maybe" as never,
        variants: { One: { title: "One", render: () => {} } },
      })
    ).toThrow(/unknown status/);
  });
});
