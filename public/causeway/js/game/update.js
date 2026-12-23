/**
 * One tick of the game. This is the best place to start reading: it runs 60 times a second and
 * calls everything else, in an order that matters.
 */
import { updateBoss } from "../enemies/boss.js";
import { updateDirector } from "../enemies/director.js";
import { updateEnemies } from "../enemies/enemies.js";
import { updateHordeSpawns } from "../enemies/horde.js";
import { recordSample } from "../save/log.js";
import { openItemChoice } from "../ui/item-choice.js";
import { openLevelUp, openStartingPick } from "../ui/levelup.js";
import { updateCamp } from "../world/camp.js";
import { updateGoals } from "../world/goals.js";
import { updateFirePatches, updateTelegraphs } from "../world/hazards.js";
import { updateStreams } from "../world/streams.js";
import { updateHero } from "./hero.js";
import { updateDrops } from "./loot.js";
import { updatePowers } from "./powers.js";
import { updateOrbs, updateShots } from "./projectiles.js";
import { state } from "./state.js";
/** Seconds of game time in one tick. */
export const TICK_SECONDS = 1 / 60;
/** Every stage of a tick on a map. Any of them may end the run, and then the rest is skipped. */
const MAP_UPDATES = [
    updateHordeSpawns,
    updateDirector,
    updatePowers,
    updateBoss,
    runDelayedActions,
    updateEnemies,
    updateTelegraphs,
    updateShots,
    updateOrbs,
    updateFirePatches,
    updateStreams,
    updateDrops,
    updateGoals,
];
/** Opens the next choice that is waiting for the player. Returns whether there was one. */
function openPendingChoice() {
    if (state.startingPicks > 0) {
        state.startingPicks--;
        openStartingPick();
        return true;
    }
    if (state.pendingLevelUps > 0) {
        openLevelUp();
        return true;
    }
    const item = state.pendingItems.shift();
    if (item) {
        openItemChoice(item);
        return true;
    }
    return false;
}
/** Does what was set to happen a moment from now, such as a bell landing. */
function runDelayedActions(deltaSeconds) {
    for (const action of state.delayedActions) {
        action.secondsLeft -= deltaSeconds;
    }
    const dueActions = state.delayedActions.filter((action) => action.secondsLeft <= 0);
    state.delayedActions = state.delayedActions.filter((action) => action.secondsLeft > 0);
    for (const action of dueActions) {
        action.run();
    }
}
/** Moves the game one tick ahead. Does nothing while a dialog is open or after the run. */
export function updateGame(deltaSeconds) {
    if (state.isOver || state.dialogActions || openPendingChoice()) {
        return;
    }
    state.time += deltaSeconds;
    recordSample(deltaSeconds);
    updateHero(deltaSeconds);
    if (state.map.isCamp) {
        updateCamp();
        return;
    }
    for (const update of MAP_UPDATES) {
        update(deltaSeconds);
        if (state.isOver) {
            return;
        }
    }
}
