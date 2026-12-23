import { ACTS, mapIndexOf } from "../data/acts.js";
import { BOSSES } from "../data/boss.js";
import { TUNING } from "../tuning.js";
export let state;
/** Replaces the whole run. Only for `startRun`. */
export function setState(newState) {
    state = newState;
}
/** The direction the player is pressing, in screen space. Zero when standing still. */
export const input = { x: 0, y: 0 };
/** Whether the current map has this curse or boon. */
export function hasRouteEffect(id) {
    return state.route.curse === id || state.route.boon === id;
}
/** Whether this run is only for practice, and so earns and unlocks nothing. */
export function isPracticeRun() {
    return state.record.startedFrom !== 'start';
}
/** The act this run crosses. */
export function currentAct() {
    return ACTS[state.act - 1];
}
/** The boss of the act this run crosses. */
export function currentBoss() {
    return BOSSES[currentAct().boss];
}
/** The current map, counting from 0 and leaving out the camp. */
export function currentMapIndex() {
    return mapIndexOf(currentAct(), state.stage);
}
/** How far into the act the player has come, in maps: 0 at the start, 4 at the end. */
export function runProgress() {
    return state.bestProgress + currentMapIndex();
}
/** What enemy damage is multiplied by at this point in the run. */
export function enemyDamageScale() {
    return TUNING.enemyDamageScale(runProgress() + currentAct().startProgress);
}
/** What enemy health is multiplied by at a given point in the act. */
export function healthScaleAt(progress) {
    const scale = TUNING.enemyHealthScale(progress + currentAct().startProgress);
    return scale * (hasRouteEffect('tough') ? 1.3 : 1);
}
/** What enemy health is multiplied by at this point in the run. */
export function enemyHealthScale() {
    return healthScaleAt(runProgress());
}
/** Adds one to a named count, or more if asked. */
export function addToTally(tally, name, amount = 1) {
    tally[name] = (tally[name] ?? 0) + amount;
}
