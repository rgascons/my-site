import { sounds } from "../core/sound.js";
import { random } from "../core/utils.js";
import { runProgress, state } from "../game/state.js";
import { TUNING } from "../tuning.js";
import { showMessage } from "../ui/hud.js";
import { findSpawnPoint, spawnPack } from "./spawn.js";
const SECONDS_BETWEEN_DECISIONS = 1;
const MAX_ACTIVE_PACKS = 2;
/** Chance per decision to buy a pack that can be afforded. */
const BUY_CHANCE = 0.35;
const BLUE_CHANCE = 0.62;
/** Whether the player already has enough to deal with. */
function isPlayerBusy() {
    const activePacks = new Set();
    for (const enemy of state.enemies) {
        if (enemy.elite && !enemy.isAsleep) {
            activePacks.add(enemy.pack);
        }
    }
    const isFightingGuards = [...activePacks].some((pack) => pack.gate);
    return isFightingGuards || activePacks.size >= MAX_ACTIVE_PACKS;
}
function modifierCountFor(kind) {
    if (kind === 'blue') {
        return runProgress() > 0.5 ? 2 : 1;
    }
    return runProgress() > 0.4 ? 3 : 2;
}
/** Saves up credits, and sends a roaming pack when there are enough for one. */
export function updateDirector(deltaSeconds) {
    if (state.bossFight) {
        return;
    }
    state.directorCredits += deltaSeconds * TUNING.directorCreditRate(state.bestProgress);
    state.secondsSincePack += deltaSeconds;
    state.directorCooldown -= deltaSeconds;
    if (state.directorCooldown > 0) {
        return;
    }
    state.directorCooldown = SECONDS_BETWEEN_DECISIONS;
    if (state.roamingPacksLeft <= 0 || isPlayerBusy()) {
        return;
    }
    const kind = state.nextPackKind;
    const price = kind === 'blue' ? TUNING.bluePackPrice : TUNING.yellowPackPrice;
    const isOverdue = state.secondsSincePack > TUNING.maxSecondsWithoutPack;
    if (isOverdue || (state.directorCredits >= price && random() < BUY_CHANCE)) {
        sendPack(kind, price);
    }
}
function sendPack(kind, price) {
    const spawnPoint = findSpawnPoint(26);
    if (!spawnPoint) {
        return;
    }
    state.roamingPacksLeft--;
    state.directorCredits = Math.max(0, state.directorCredits - price);
    state.secondsSincePack = 0;
    spawnPack(kind, ...spawnPoint, { modifierCount: modifierCountFor(kind) });
    sounds[kind]();
    showMessage(kind === 'blue' ? 'A blue pack hunts you' : 'A yellow elite hunts you');
    state.nextPackKind = random() < BLUE_CHANCE ? 'blue' : 'yellow';
}
