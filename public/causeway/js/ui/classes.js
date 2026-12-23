import { sounds } from "../core/sound.js";
import { keysOf } from "../core/utils.js";
import { CLASSES, DEFAULT_CLASS } from "../data/classes.js";
import { EVOLUTIONS } from "../data/evolutions.js";
import { POWERS } from "../data/powers.js";
import { spriteUrl } from "../draw/sprites.js";
import { areEvolutionsUnlocked } from "../game/evolutions.js";
import { startRun } from "../game/run.js";
import { state } from "../game/state.js";
import { bank, canUnlockClass, isClassUnlocked, unlockClass } from "../save/bank.js";
import { openDialog } from "./dialog.js";
import { buttonHtml, joinHtml } from "./html.js";
import { openStartScreen } from "./start.js";
import { bankStatusText } from "./upgrades.js";
/** Suggested the next time, so that playing the same class again takes one key. */
let lastClass = DEFAULT_CLASS;
/** What the open choice does once a class is chosen. */
let beginWithClass = (id) => startRun(id);
function classCardHtml(id, key) {
    const { name, description, startingPower, price } = CLASSES[id];
    const evolution = EVOLUTIONS[startingPower];
    const canEvolve = areEvolutionsUnlocked();
    const isLocked = !isClassUnlocked(id);
    const isDisabled = isLocked && !canUnlockClass(id);
    return `
    <button
      class="card class ${isLocked ? 'is-locked' : ''}"
      data-action="${key}"
      ${isDisabled ? 'disabled' : ''}
    >
      <i style="background-image:url(${spriteUrl(id)})"></i>
      <strong>${name}</strong>
      <span>${description}</span>
      <div class="starting-power">${POWERS[startingPower].icon} ${POWERS[startingPower].name}</div>
      ${canEvolve ? `<em class="hint">With ${POWERS[evolution.partner].name}: ${evolution.name}</em>` : ''}
      ${isLocked ? `<b class="cost">Unlock for ${price} gold (${key})</b>` : ''}
    </button>`;
}
function chooseClass(id) {
    lastClass = id;
    beginWithClass(id);
}
/** Buys the class and stays on the screen, so that a slip of the key cannot also start a run. */
function buyClass(id) {
    unlockClass(id);
    lastClass = id;
    sounds.gold();
    refreshClassChoice();
}
/** Shows the class choice again, after the bank has changed. */
export function refreshClassChoice() {
    const classIds = keysOf(CLASSES);
    const actions = {
        g: () => chooseClass(lastClass),
        x: openStartScreen,
        p: openStartScreen,
    };
    classIds.forEach((id, index) => {
        if (isClassUnlocked(id)) {
            actions[index + 1] = () => chooseClass(id);
        }
        else if (canUnlockClass(id)) {
            actions[index + 1] = () => buyClass(id);
        }
    });
    const hasLockedClasses = classIds.some((id) => !isClassUnlocked(id));
    openDialog(`<h2>Who crosses the causeway?</h2>
    ${hasLockedClasses ? `<p><b class="gold">${bank.gold} gold.</b> ${bankStatusText()}</p>` : ''}
    <div class="cards class-cards">
      ${joinHtml(classIds, (id, index) => classCardHtml(id, index + 1))}
    </div>
    <p>Click one, or press 1 to ${classIds.length}. Unlocked classes are yours for good.</p>
    ${buttonHtml('g', `${CLASSES[lastClass].name} (Enter)`)}
    ${buttonHtml('x', 'Back (X)', { isSecondary: true })}`, actions);
    state.openScreen = 'classes';
}
/** Offers the classes, and begins with the one that is chosen. */
export function openClassChoice(begin) {
    beginWithClass = begin;
    refreshClassChoice();
}
/** Begins a new run with a class of the player's choice. */
export function openNewRun() {
    openClassChoice(startRun);
}
