import { sounds } from "../core/sound.js";
import { hypot } from "../core/utils.js";
import { damageHero, explode, killEnemy } from "../game/combat.js";
import { emitParticles, shakeScreen } from "../game/effects.js";
import { enemyHealthScale, state } from "../game/state.js";
import { shakeLamp } from "./foreman.js";
export const POWDER_COLOR = '#ff8a2e';
/** Enough to kill most ordinary monsters, but not shieldbearers and brutes. */
const FULL_BLAST = {
    radius: 115,
    fuseSeconds: 0.4,
    damage: 26,
    heroDamageMultiplier: 2.2,
    shake: 8,
};
/** Hurts, but does not even kill a healthy grunt. */
const SMALL_BLAST = {
    radius: 70,
    fuseSeconds: 0.6,
    damage: 8,
    heroDamageMultiplier: 1,
    shake: 2,
};
function blastOf(carrier) {
    return carrier.hasLandedLeap ? FULL_BLAST : SMALL_BLAST;
}
/** Ends a powder carrier's leap: it gives its life for the full blast. */
export function landWithPowder(carrier) {
    carrier.leap = null;
    carrier.hasLandedLeap = true;
    killEnemy(carrier, { source: 'powder' });
}
/** Marks where a powder carrier that just died is about to blow up. */
export function lightFuse(carrier) {
    const { radius, fuseSeconds } = blastOf(carrier);
    state.telegraphs.push({
        kind: 'powder',
        enemy: carrier,
        x: carrier.x,
        y: carrier.y,
        radius,
        secondsLeft: fuseSeconds,
        totalSeconds: fuseSeconds,
    });
    sounds.fuse();
}
/** Blows up. */
export function explodePowder({ enemy: carrier, x, y, radius }) {
    const { damage, heroDamageMultiplier, shake } = blastOf(carrier);
    sounds.blast();
    shakeScreen(shake);
    emitParticles(x, y, POWDER_COLOR, carrier.hasLandedLeap ? 20 : 6);
    const { blastproof = 0 } = state.totals;
    const monsterDamage = damage * enemyHealthScale() * (1 + blastproof);
    explode(x, y, radius, monsterDamage, POWDER_COLOR, {
        isRaw: true,
        ignoresBonuses: true,
        source: 'powder',
        pushForce: 320,
    });
    shakeLamp(x, y);
    if (blastproof < 1 && hypot(state.hero.x - x, state.hero.y - y) < radius) {
        damageHero(carrier.damage * heroDamageMultiplier * (1 - blastproof), 'powder blast');
    }
}
