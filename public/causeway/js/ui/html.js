import { capitalize, keysOf } from "../core/utils.js";
import { describeItem, ITEM_SLOTS } from "../data/items.js";
import { POWERS } from "../data/powers.js";
import { evolutionHint } from "../game/evolutions.js";
import { freePowerSlots } from "../game/power-pool.js";
import { currentAct, state } from "../game/state.js";
/** A button that does the dialog's action with the given key. */
export function buttonHtml(action, label, options = {}) {
    const classes = options.isSecondary ? 'button secondary' : 'button';
    const disabled = options.isDisabled ? 'disabled' : '';
    return `<button class="${classes}" data-action="${action}" ${disabled}>${label}</button>`;
}
/** One HTML string for a whole list. */
export function joinHtml(items, toHtml) {
    return items.map(toHtml).join('');
}
/** A card that describes an item. */
export function itemCardHtml(item, caption, { action, isChosen = false } = {}) {
    const classes = `card ${item.isRare ? 'yellow' : 'blue'} ${isChosen ? 'is-chosen' : ''}`;
    const [openingTag, closingTag] = action === undefined
        ? [`<div class="${classes}">`, '</div>']
        : [`<button class="${classes}" data-action="${action}">`, '</button>'];
    return `
    ${openingTag}
      ${ITEM_SLOTS[item.slot].icon}
      <span>${caption}</span>
      <strong>${item.name}</strong>
      <div>${describeItem(item).join('<br>')}</div>
    ${closingTag}`;
}
/** Cards for everything the player wears. */
export function wornItemsHtml() {
    return joinHtml(Object.values(state.items), (item) => itemCardHtml(item, capitalize(item.slot)));
}
/** What a power's card says: its name, the rank it would reach, and what that brings. */
export function powerCardContentHtml(id, rankCaption = nextRankCaption(id)) {
    const power = POWERS[id];
    const rank = state.powers[id] ?? 0;
    const hint = evolutionHint(id);
    return `
    ${power.icon}
    <strong>${power.name}</strong>
    <span>${rankCaption}</span>
    <div>${rank ? power.rankText(rank + 1) : power.firstText}</div>
    ${hint ? `<em class="hint">${hint}</em>` : ''}`;
}
/** How many powers the player carries, in acts that have a limit. */
export function powerLimitText() {
    const { powerLimit } = currentAct();
    if (!powerLimit) {
        return '';
    }
    return freePowerSlots() > 0
        ? `You carry ${keysOf(state.powers).length} of ${powerLimit} powers.`
        : `You carry ${powerLimit} powers, which is the most you can, so only those are offered.`;
}
function nextRankCaption(id) {
    const rank = state.powers[id] ?? 0;
    return rank ? `Rank ${rank} to ${rank + 1}` : 'New power';
}
