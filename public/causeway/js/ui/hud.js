/** What is always on screen: health, level, gold, the player's build, and messages. */
import { getElement } from "../core/dom.js";
import { entriesOf, formatTime, keysOf } from "../core/utils.js";
import { ITEM_SLOTS } from "../data/items.js";
import { POWERS } from "../data/powers.js";
import { campStageOf, stageName } from "../data/acts.js";
import { BOONS, CURSES } from "../data/routes.js";
import { bossHealthShare, isBossFightActive, isBossProtected } from "../enemies/boss.js";
import { hasEvolved } from "../game/evolutions.js";
import { freePowerSlots } from "../game/power-pool.js";
import { currentAct, currentBoss, state } from "../game/state.js";
import { joinHtml } from "./html.js";
function toPercent(share) {
    return `${share * 100}%`;
}
/** Shows a message over the game for a few seconds, longer if it has a subtitle. */
export function showMessage(title, subtitle = '') {
    const element = getElement('#message');
    element.innerHTML = title + (subtitle ? `<span>${subtitle}</span>` : '');
    element.style.opacity = '1';
    state.messageSeconds = subtitle ? 5 : 2.4;
}
function stageHtml() {
    const { level, stage, route } = state;
    const act = currentAct();
    const mapCount = stage === campStageOf(act) ? '' : ` of ${act.mapCount}`;
    const place = stageName(act, stage).toLowerCase() + mapCount;
    const effects = route.curse && route.boon
        ? `<div class="curse-text">${CURSES[route.curse].name}</div>
        <div class="boon-text">${BOONS[route.boon].name}</div>`
        : '';
    return `Level ${level}, ${place}${effects}`;
}
/** Refreshes everything that changes all the time. */
export function updateHud() {
    const { hero, totals } = state;
    getElement('#xp-bar i').style.width = toPercent(state.xp / state.xpNeeded);
    getElement('.health-bar i').style.width = toPercent(hero.health / totals.maxHealth);
    getElement('.health-bar b').textContent = `${Math.ceil(hero.health)} / ${totals.maxHealth}`;
    getElement('#stage-info').innerHTML = stageHtml();
    getElement('#run-info').innerHTML =
        `${formatTime(state.time)}<br><span class="gold">${state.gold} gold</span>`;
    getElement('#progress-bar em').style.left = toPercent(state.progress);
    const isFighting = isBossFightActive();
    getElement('#boss-bar').hidden = !isFighting;
    if (isFighting) {
        const isProtected = isBossProtected();
        const note = isProtected ? ': protected by his lamp' : '';
        getElement('#boss-bar b').textContent = currentBoss().name + note;
        getElement('#boss-bar').classList.toggle('is-protected', isProtected);
        getElement('#boss-bar i').style.width = toPercent(bossHealthShare());
    }
}
function gateMarkerHtml(gate) {
    const kind = gate.isBossGate ? 'boss' : gate.isOpen && 'open';
    const left = toPercent(gate.distanceAlongPath / state.map.length);
    return `<span class="${kind || ''}" style="left:${left}"></span>`;
}
/** Redraws the line at the top that shows the map's gates. Call this when one opens. */
export function updateProgressBar() {
    // the last element marks the player, and updateHud moves it
    getElement('#progress-bar').innerHTML = `${joinHtml(state.map.gates, gateMarkerHtml)}<em></em>`;
}
function powerIconHtml([id, rank]) {
    const evolvedClass = hasEvolved(id) ? 'evolved' : '';
    return `<div class="icon ${evolvedClass}">${POWERS[id].icon}<small>${rank}</small></div>`;
}
function slotIconHtml(slot) {
    const item = state.items[slot];
    const wornClass = item?.isRare ? 'yellow' : 'blue';
    return `<div class="icon ${item ? wornClass : 'empty'}">${ITEM_SLOTS[slot].icon}</div>`;
}
/** Redraws the row of powers and items. Call this when any of them changes. */
export function updateLoadoutBar() {
    const { powerLimit } = currentAct();
    const freeSlots = powerLimit ? freePowerSlots() : 0;
    getElement('#power-icons').innerHTML =
        joinHtml(entriesOf(state.powers), powerIconHtml) +
            '<div class="icon free"></div>'.repeat(freeSlots);
    getElement('#item-icons').innerHTML = joinHtml(keysOf(ITEM_SLOTS), slotIconHtml);
}
