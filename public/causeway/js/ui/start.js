import { isPracticeEnabled } from "../core/flags.js";
import { keysOf } from "../core/utils.js";
import { CAMP_STAGE, MAP_COUNT } from "../data/acts.js";
import { BOSS } from "../data/boss.js";
import { areEvolutionsUnlocked } from "../game/evolutions.js";
import { createBustedBuild, createSampleBuild, startPractice } from "../game/practice.js";
import { state } from "../game/state.js";
import { bank } from "../save/bank.js";
import { openClassChoice, openNewRun } from "./classes.js";
import { openDialog } from "./dialog.js";
import { buttonHtml } from "./html.js";
import { bankStatusText, openUpgradeScreen } from "./upgrades.js";
/** How to play. What evolving means is only explained once it is unlocked. */
function introductionHtml() {
    const evolutionText = areEvolutionsUnlocked()
        ? 'A power at rank 5 can evolve if you also own its partner: pause to see the recipes.'
        : `Defeat ${BOSS.nameInText} to learn how powers evolve.`;
    return `
  <p>
    Cross ${MAP_COUNT} maps, each harder than the last, with a camp after map ${CAMP_STAGE} and a
    boss at the end.
    Attacks fire on their own, so your job is where to stand and when to move. Between maps you
    choose the way on: a place, a curse and a boon. ${evolutionText}
  </p>
  <p>
    <b>WASD, arrow keys, or hold and drag</b> to move. <b>Space</b> dodges: you can't be hurt while
    dashing, then it needs 2.5 seconds. <b>P</b> pauses, <b>M</b> mutes.
  </p>
  <p>
    Kill the elites at a gate to open it and gain a level. Stand on a shrine to call an elite that
    carries double gold. Gold you bring back buys permanent upgrades and unlocks classes. Dying costs half of it. Your
    runs are recorded privately for tuning.
  </p>`;
}
const PRACTICE_ACTIONS = {
    c: () => openClassChoice((id) => startPractice(createSampleBuild(false, id))),
    b: () => openClassChoice((id) => startPractice(createSampleBuild(true, id), true)),
    x: () => openClassChoice((id) => startPractice(createBustedBuild(id), true)),
};
function practiceButtonsHtml() {
    return `
    <h3>Practice</h3>
    ${buttonHtml('c', 'Start at the camp (C)', { isSecondary: true })}
    ${buttonHtml('b', 'Fight the boss (B)', { isSecondary: true })}
    ${buttonHtml('x', 'Fight him with a busted build (X)', { isSecondary: true })}`;
}
/** The first screen: how to play, and where to begin. */
export function openStartScreen() {
    const hasProgress = bank.gold > 0 || keysOf(bank.upgrades).length > 0 || bank.unlockedClasses.length > 0;
    openDialog(`<h1>Causeway</h1>
    ${introductionHtml()}
    ${hasProgress ? `<p><b class="gold">${bank.gold} gold banked</b></p>` : ''}
    <p>${bankStatusText()}</p>
    ${buttonHtml('g', 'Start (Enter)')}
    ${hasProgress ? buttonHtml('u', 'Upgrades (U)', { isSecondary: true }) : ''}
    ${isPracticeEnabled() ? practiceButtonsHtml() : ''}`, {
        g: openNewRun,
        u: openUpgradeScreen,
        ...(isPracticeEnabled() ? PRACTICE_ACTIONS : {}),
    });
    state.openScreen = 'start';
}
