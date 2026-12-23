/** The pause screen, which also shows the player's stats, items and recipes. */
import { BOONS, CURSES } from "../data/routes.js";
import { finishRun } from "../game/run.js";
import { state } from "../game/state.js";
import { openDialog } from "./dialog.js";
import { buttonHtml, wornItemsHtml } from "./html.js";
import { recipePanelHtml } from "./recipes.js";
import { statPanelHtml } from "./stats.js";
function routeHtml() {
    const { curse, boon } = state.route;
    if (!curse || !boon) {
        return '';
    }
    const curseHtml = `<b class="curse-text">${CURSES[curse].description}.</b>`;
    const boonHtml = `<b class="boon-text">${BOONS[boon].description}.</b>`;
    return `<p>${curseHtml} ${boonHtml}</p>`;
}
/** Pauses the run, and shows the player's build. */
export function openPauseScreen() {
    const hasItems = Object.values(state.items).length > 0;
    const resume = () => { };
    // the buttons come first, because a full build is taller than most windows
    openDialog(`<h2>Paused</h2>
    ${routeHtml()}
    ${buttonHtml('g', 'Resume (P)')}
    ${buttonHtml('e', 'End the run and keep half the gold (E)', { isSecondary: true })}
    ${statPanelHtml()}
    <h3>Items</h3>
    ${hasItems ? `<div class="cards">${wornItemsHtml()}</div>` : '<p>You have no items yet. Elites drop them.</p>'}
    ${recipePanelHtml()}`, { g: resume, p: resume, e: () => finishRun('quit') });
}
