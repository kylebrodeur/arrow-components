/**
 * The host helpers.
 *
 * A composed view builds a static shell with empty slots, and the
 * components mount into those slots. Two things make that fiddly, and
 * both of them are mistakes every project has made.
 *
 * THE FIRST: the slot lookup.
 *
 * A query against the document, or against a host that holds every slot
 * on the page, returns the FIRST match. Every view then gets the first
 * view's slot, and the page renders the first view's content in all of
 * them. The lookup is scoped to the component's own root.
 *
 * THE SECOND: getting an element out of a template.
 *
 * An Arrow template called with no parent returns a fragment, not an
 * element. A slot needs an element, so the fragment's child is taken.
 */

/**
 * The element inside a mounted template.
 *
 * A template call with no parent returns a `DocumentFragment`. The host a
 * composed component mounts into has to be an ELEMENT, so the fragment's
 * child is taken.
 *
 * @throws when the fragment holds no element, because a slot with no
 * element is a mount that would silently do nothing.
 */
export function hostElement(fragment: DocumentFragment): HTMLElement {
  const element = fragment.firstElementChild;
  if (!(element instanceof HTMLElement)) {
    throw new Error("Failed to build the host element: the template produced no element");
  }
  return element;
}

/**
 * The slot inside a root, by selector.
 *
 * The query is scoped to `root`. A query against the document returns the
 * first match on the page, so two views on one page share one slot.
 *
 * @throws when the selector matches nothing, naming the selector, because
 * a slot that is missing is a mount that would silently do nothing.
 */
export function host<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Failed to mount the section: no element matches ${selector}`);
  }
  return element;
}

/**
 * Every slot inside a root, by selector, in document order.
 *
 * The query is scoped to `root` for the same reason `host` is.
 */
export function hosts<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}
