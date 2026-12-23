import { equipItem } from "../game/loot.js";
import { state } from "../game/state.js";
import { logEvent, summarizeItem } from "../save/log.js";
import { openDialog } from "./dialog.js";
import { buttonHtml, itemCardHtml } from "./html.js";
const SALVAGE_GOLD = { blue: 12, yellow: 25 };
/** Asks whether to wear the item. `onDone` runs after either answer. */
export function openItemChoice(item, onDone = () => { }) {
    const wornItem = state.items[item.slot];
    const salvageGold = item.isRare ? SALVAGE_GOLD.yellow : SALVAGE_GOLD.blue;
    const equip = () => {
        logEvent('item', {
            ...summarizeItem(item),
            action: 'equip',
            replaced: summarizeItem(wornItem),
        });
        equipItem(item);
        onDone();
    };
    const salvage = () => {
        logEvent('item', { ...summarizeItem(item), action: 'salvage', kept: summarizeItem(wornItem) });
        state.gold += salvageGold;
        onDone();
    };
    openDialog(`<h2>New ${item.slot}</h2>
    <div class="cards">${itemCardHtml(wornItem, 'Wearing')}${itemCardHtml(item, 'Found')}</div>
    ${buttonHtml('e', 'Equip (E)')}
    ${buttonHtml('q', `Salvage for ${salvageGold} gold (Q)`, { isSecondary: true })}`, { e: equip, q: salvage });
}
