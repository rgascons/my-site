import { ACTS } from "../data/acts.js";
import { describeEffect } from "../data/items.js";
import { TILESETS } from "../data/tiles.js";
import { floorPatternOf } from "../draw/tiles.js";
import { startFullRun } from "../game/run.js";
import { state } from "../game/state.js";
import { bank, isActUnlocked } from "../save/bank.js";
import { openClassChoice } from "./classes.js";
import { openDialog } from "./dialog.js";
import { buttonHtml, joinHtml } from "./html.js";
import { openStartScreen } from "./start.js";
/** Suggested the next time. At first that is the newest act the player has. */
let lastAct = null;
function actCardHtml({ name, description, tiles }, number) {
    const tileset = TILESETS[tiles[0]];
    floorPatternOf(tileset); // painting the floor also makes its preview picture
    const background = tileset.previewUrl
        ? `url(${tileset.previewUrl}) 0 0/84px`
        : tileset.groutColor;
    const isUnlocked = isActUnlocked(number);
    return `
    <button class="card route" data-action="${number}" ${isUnlocked ? '' : 'disabled'}>
      <i style="background:${background};border-color:${tileset.waterColors[0]}"></i>
      <span>Act ${number}</span>
      <strong>${name}</strong>
      <div>${isUnlocked ? description : `Beat act ${number - 1} to come here`}</div>
    </button>`;
}
function keptItemHtml(item) {
    return `<p>You begin with the item you kept: <b class="gold">${item.name}</b>. ${describeEffect(item)}.</p>`;
}
function openActChoice() {
    const chooseAct = (number) => {
        lastAct = number;
        openClassChoice((classId) => startFullRun(classId, number), { act: number, isFullRun: true });
    };
    const newestAct = Math.min(ACTS.length, bank.actsBeaten + 1);
    const suggestedAct = lastAct ?? newestAct;
    const actions = {
        g: () => chooseAct(suggestedAct),
        x: openStartScreen,
        p: openStartScreen,
    };
    for (let number = 1; number <= newestAct; number++) {
        actions[number] = () => chooseAct(number);
    }
    openDialog(`<h2>Where to?</h2>
    <div class="cards">${joinHtml(ACTS, (act, index) => actCardHtml(act, index + 1))}</div>
    <p>Every run crosses one act, and starts again at level 1.</p>
    ${bank.keptItem ? keptItemHtml(bank.keptItem) : ''}
    ${buttonHtml('g', `${ACTS[suggestedAct - 1].name} (Enter)`)}
    ${buttonHtml('x', 'Back (X)', { isSecondary: true })}`, actions);
    state.openScreen = 'acts';
}
/** Begins a new run: with an act of the player's choice, if they have more than one, and a class. */
export function openNewRun() {
    if (isActUnlocked(2)) {
        openActChoice();
    }
    else {
        openClassChoice((classId) => startFullRun(classId, 1), { isFullRun: true });
    }
}
