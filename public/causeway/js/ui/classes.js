import { sounds } from "../core/sound.js";
import { keysOf } from "../core/utils.js";
import { canPlayAct, CLASSES, DEFAULT_CLASS } from "../data/classes.js";
import { BELLRINGER } from "../data/boss.js";
import { findEvolutionWith } from "../data/evolutions.js";
import { POWERS } from "../data/powers.js";
import { spriteUrl } from "../draw/sprites.js";
import { areEvolutionsUnlocked } from "../game/evolutions.js";
import { startRun } from "../game/run.js";
import { state } from "../game/state.js";
import { bank, canBuyAnything, canUnlockClass, isActUnlocked, isClassUnlocked, unlockClass, } from "../save/bank.js";
import { openDialog } from "./dialog.js";
import { buttonHtml, joinHtml } from "./html.js";
import { openStartScreen } from "./start.js";
import { bankStatusText, openUpgradeScreen } from "./upgrades.js";
/** Suggested the next time, so that playing the same class again takes one key. */
let lastClass = DEFAULT_CLASS;
/** What the open choice does once a class is chosen, and whether that costs unspent gold. */
let beginWithClass = (id) => startRun(id);
let losesGold = false;
let chosenAct = 1;
let isPractice = false;
/** Whether a class can be chosen now. In practice that is all of them, bought or not. */
function isPlayable(id) {
    return isPractice || isClassUnlocked(id);
}
function classCardHtml(id, key) {
    const { name, description, startingPower, price } = CLASSES[id];
    const evolution = areEvolutionsUnlocked() ? findEvolutionWith(startingPower) : null;
    const isLocked = !isPlayable(id);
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
      ${evolution ? `<em class="hint">With ${POWERS[evolution.otherPower].name}: ${evolution.name}</em>` : ''}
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
/** The last warning before unspent gold is lost. */
function unspentGoldHtml() {
    if (!losesGold || bank.gold === 0) {
        return '';
    }
    if (!canBuyAnything()) {
        return `<p>Your last ${bank.gold} gold buys nothing more, and is lost when the run begins.</p>`;
    }
    return `
    <div class="warning">
      <span><b class="gold">You still have ${bank.gold} gold to spend.</b> It is lost when the run begins.</span>
      ${buttonHtml('u', 'Spend it (U)')}
    </div>`;
}
/** Where to find the classes that are not on this screen. */
function othersText() {
    return isActUnlocked(2)
        ? 'Others wait in the mines, and only go down from there.'
        : `Others will join you once you defeat ${BELLRINGER.nameInText}.`;
}
/** Shows the class choice again, after the bank has changed. */
export function refreshClassChoice() {
    const classIds = keysOf(CLASSES).filter((id) => canPlayAct(id, chosenAct));
    const suggestedClass = classIds.includes(lastClass) ? lastClass : DEFAULT_CLASS;
    const areAllHere = classIds.length === keysOf(CLASSES).length;
    const actions = {
        g: () => chooseClass(suggestedClass),
        x: openStartScreen,
        p: openStartScreen,
        u: openUpgradeScreen,
    };
    classIds.forEach((id, index) => {
        if (isPlayable(id)) {
            actions[index + 1] = () => chooseClass(id);
        }
        else if (canUnlockClass(id)) {
            actions[index + 1] = () => buyClass(id);
        }
    });
    const hasLockedClasses = classIds.some((id) => !isPlayable(id));
    openDialog(`<h2>Who are you this time?</h2>
    ${unspentGoldHtml()}
    ${hasLockedClasses && !losesGold ? `<p><b class="gold">${bank.gold} gold.</b> ${bankStatusText()}</p>` : ''}
    <div class="cards class-cards ${areAllHere ? 'is-crowded' : ''}">
      ${joinHtml(classIds, (id, index) => classCardHtml(id, index + 1))}
    </div>
    <p>
      Click one, or press 1 to ${classIds.length}. ${isPractice ? 'In practice you can play them all.' : 'Unlocked classes are yours for good.'}
      ${areAllHere ? '' : othersText()}
    </p>
    ${buttonHtml('g', `${CLASSES[suggestedClass].name} (Enter)`)}
    ${buttonHtml('x', 'Back (X)', { isSecondary: true })}`, actions);
    state.openScreen = 'classes';
}
/** Offers the classes, and begins with the one that is chosen. */
export function openClassChoice(begin, { act = 1, isFullRun = false, isPractice: isForPractice = false } = {}) {
    beginWithClass = begin;
    chosenAct = act;
    losesGold = isFullRun;
    isPractice = isForPractice;
    refreshClassChoice();
}
