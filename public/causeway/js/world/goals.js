import { sounds } from "../core/sound.js";
import { clamp, hypot, random, TAU } from "../core/utils.js";
import { isExitOpen } from "../enemies/boss.js";
import { spawnPack } from "../enemies/spawn.js";
import { completeStage } from "../game/run.js";
import { state } from "../game/state.js";
import { showMessage } from "../ui/hud.js";
import { isHeroAtExit } from "./camp.js";
/** The player has to stand within this distance to charge a shrine. */
export const SHRINE_RADIUS = 62;
/** Seconds the player has to stand on a shrine. */
export const SHRINE_CHARGE_SECONDS = 1.1;
/** Everything that moves the player on: gates, shrines, zones, and the exit. */
export function updateGoals(deltaSeconds) {
    for (const shrine of state.map.shrines) {
        if (!shrine.isUsed) {
            chargeShrine(shrine, deltaSeconds);
        }
    }
    for (const gate of state.map.gates) {
        const change = gate.isOpen ? -1.6 : 3;
        gate.raisedAmount = clamp(gate.raisedAmount + change * deltaSeconds, 0, 1);
    }
    if (isExitOpen() && isHeroAtExit()) {
        completeStage();
    }
}
/** Charges a shrine while the player stands on it, and slowly empties it when they step off. */
function chargeShrine(shrine, deltaSeconds) {
    const { hero } = state;
    if (hypot(hero.x - shrine.x, hero.y - shrine.y) >= SHRINE_RADIUS) {
        shrine.chargeSeconds = Math.max(0, shrine.chargeSeconds - deltaSeconds);
        return;
    }
    shrine.chargeSeconds += deltaSeconds;
    if (shrine.chargeSeconds > SHRINE_CHARGE_SECONDS) {
        shrine.isUsed = true;
        answerShrine(shrine);
    }
}
function answerShrine(shrine) {
    const kind = random() < 0.5 ? 'blue' : 'yellow';
    const angle = random() * TAU;
    spawnPack(kind, shrine.x + Math.cos(angle) * 110, shrine.y + Math.sin(angle) * 110, {
        modifierCount: 2,
        goldMultiplier: 2,
        dropsRareItems: true,
    });
    sounds[kind]();
    showMessage('The shrine answers');
}
