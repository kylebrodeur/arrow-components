/**
 * The Arrow component contract.
 *
 * The one interface every Arrow component that other code owns returns.
 * It is small on purpose: a component takes props, hands back an update
 * and a dispose, and nothing else.
 *
 * WHY IT IS IN A PACKAGE RATHER THAN IN EACH PROJECT.
 *
 * Every Arrow project writes this interface, and every project writes it
 * slightly differently: some call it a handle, some return a disposer and
 * an update separately, some guard the dispose with a flag and some do
 * not. A project that writes its own gets its own bugs.
 *
 * The two rules that matter, and that the type cannot enforce:
 *
 *   1. `dispose` releases everything the component owns: timers, observers,
 *      listeners, watch stops. A dispose that misses one leaves a leak
 *      that survives the mount.
 *   2. `update` after `dispose` is a no-op, and an async that resolves
 *      after `dispose` touches nothing.
 */

/**
 * A component that other code mounts, updates and disposes.
 *
 * @typeParam T - The props the component takes.
 */
export interface ComponentHandle<T> {
  /**
   * Take the next props.
   *
   * Calling this after `dispose` is a no-op rather than an error: a
   * parent that is tearing down and a child that is still updating is an
   * ordinary race, not a mistake.
   */
  update(next: T): void;

  /**
   * Release everything the component owns and empty its root.
   *
   * Calling this twice is safe.
   */
  dispose(): void;
}

/**
 * The simpler contract: a component that never changes.
 *
 * It hands back the disposer alone, so a caller that does not need to
 * update it does not have to pretend it might.
 */
export type Disposer = () => void;

/**
 * A component that mounts and hands back its disposer.
 */
export type Mount<T> = (root: Element, initial: T) => Disposer;

/**
 * A component that mounts and hands back the full handle.
 */
export type MountWithHandle<T> = (root: Element, initial: T) => ComponentHandle<T>;
