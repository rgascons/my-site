import { openLocalStore } from "./local-store.js";
export let store = null;
/** Uses this store from now on. For tests. */
export function setStore(newStore) {
    store = newStore;
}
/** Finds a store, and calls back once there is one. */
export async function connectStore(onConnected) {
    try {
        store = await openLocalStore();
    }
    catch {
        store = null;
    }
    if (store) {
        onConnected();
    }
}
