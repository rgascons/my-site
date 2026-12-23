import { openBrowserStore } from "./browser-store.js";
import { openLocalStore } from "./local-store.js";
export let store = null;
/** Whether the search for a store is over. Until then, not having one means nothing. */
export let hasLookedForStore = false;
/** Uses this store from now on. For tests. */
export function setStore(newStore) {
    store = newStore;
    hasLookedForStore = true;
}
/** Whether logs of runs are kept. They are only for whoever works on the game. */
export function keepsRunLogs() {
    return store?.kind === 'files';
}
/** Finds a store, and calls back when the search is over, even if there is none. */
export async function connectStore(onFinished) {
    setStore((await openLocalStore()) ?? openBrowserStore());
    onFinished();
}
