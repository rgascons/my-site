import { bank, saveBank } from "../save/bank.js";
import { logEvent, summarizeItem } from "../save/log.js";
import { equipItem } from "./loot.js";
import { isPracticeRun, state } from "./state.js";
/** Defeating the boss of this act unlocks it. */
export const ITEM_KEEPING_ACT = 2;
/** The items the player may choose from after losing this run. */
export function keepableItems() {
    if (bank.actsBeaten < ITEM_KEEPING_ACT || isPracticeRun() || state.record.result === 'won') {
        return [];
    }
    return Object.values(state.items).filter((item) => !item.wasKept);
}
/** Sets an item aside for the next run, in place of any chosen before. */
export function keepItem(item) {
    bank.keptItem = item;
    void saveBank();
}
/** Puts on the item that was kept. This uses it up, even if the run ends right away. */
export function wearKeptItem() {
    const { keptItem } = bank;
    if (!keptItem) {
        return;
    }
    bank.keptItem = undefined;
    void saveBank();
    equipItem({ ...keptItem, wasKept: true });
    state.hero.health = state.totals.maxHealth;
    logEvent('item', { ...summarizeItem(keptItem), action: 'kept' });
}
