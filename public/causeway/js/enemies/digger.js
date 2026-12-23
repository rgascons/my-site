import { sounds } from "../core/sound.js";
import { random } from "../core/utils.js";
import { emitParticles } from "../game/effects.js";
/** How much faster a digger is under the ground. */
export const TUNNEL_SPEED = 2.2;
const DIRT_COLOR = '#8a735c';
/** Closer than this it stays up and fights. */
const MIN_DIG_DISTANCE = 60;
/** Seconds under the ground before it may burst out. */
const MIN_TUNNEL_SECONDS = 0.6;
/** Goes under the ground once it has rested for long enough. */
export function tryDigIn(digger, distance) {
    const isReady = !digger.leap && digger.stunSeconds <= 0 && (digger.abilityCooldown ?? 0) <= 0;
    if (digger.isBuried || !isReady || distance < MIN_DIG_DISTANCE) {
        return;
    }
    digger.isBuried = true;
    digger.abilityCooldown = MIN_TUNNEL_SECONDS;
    digger.burnSeconds = 0;
    emitParticles(digger.x, digger.y, DIRT_COLOR, 8);
    sounds.dig();
}
/** Throws up some dirt along the tunnel, so that the player sees it coming. */
export function throwUpDirt(digger, deltaSeconds) {
    if (random() < deltaSeconds * 7) {
        emitParticles(digger.x, digger.y, DIRT_COLOR, 1);
    }
}
/** During the wind-up it is still under the ground, on its way to the marked spot. */
export function tunnelToBurst(digger, leap, deltaSeconds) {
    const share = Math.min(1, deltaSeconds / Math.max(deltaSeconds, leap.secondsLeft));
    digger.x += (leap.x - digger.x) * share;
    digger.y += (leap.y - digger.y) * share;
}
/** Comes out of the ground. From here on it can be hit again. */
export function burstOut(digger) {
    digger.isBuried = false;
    emitParticles(digger.x, digger.y, DIRT_COLOR, 14);
    sounds.burst();
}
