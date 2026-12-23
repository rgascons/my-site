import { hypot } from "../core/utils.js";
import { MODIFIERS } from "../data/modifiers.js";
import { explodePowder } from "../enemies/powder.js";
import { canBeHit, damageEnemy, damageHero } from "../game/combat.js";
import { emitParticles, emitRing } from "../game/effects.js";
import { enemyDamageScale, state } from "../game/state.js";
import { TUNING } from "../tuning.js";
import { keepOnGround } from "./paths.js";
const FREEZING_BURST_DAMAGE = 17;
const BLINK_DAMAGE = 13;
const FIRE_DAMAGE = 12;
/** Seconds between two burns from the player's own fire: for a patch, and for one enemy. */
const PATCH_TICK_SECONDS = 0.4;
const ENEMY_BURN_INTERVAL = 0.38;
function isHeroWithin(spot) {
    return hypot(state.hero.x - spot.x, state.hero.y - spot.y) < spot.radius;
}
/** Blinks and freezing bursts, from elites and from the boss, and powder that blows up. */
export function updateTelegraphs(deltaSeconds) {
    for (const telegraph of state.telegraphs) {
        const { enemy } = telegraph;
        telegraph.secondsLeft -= deltaSeconds;
        if (telegraph.kind === 'frost' && !enemy.isDead) {
            telegraph.x = enemy.x;
            telegraph.y = enemy.y;
        }
        if (telegraph.secondsLeft > 0) {
            continue;
        }
        if (telegraph.kind === 'frost') {
            burstWithFrost(telegraph);
        }
        else if (telegraph.kind === 'powder') {
            explodePowder(telegraph);
        }
        else if (!enemy.isDead) {
            finishBlink(telegraph);
        }
        if (state.isOver) {
            return;
        }
    }
    state.telegraphs = state.telegraphs.filter((telegraph) => telegraph.secondsLeft > 0);
}
function burstWithFrost(telegraph) {
    emitRing(telegraph.x, telegraph.y, telegraph.radius, 0.3, '#9be8ff', true);
    if (!isHeroWithin(telegraph)) {
        return;
    }
    if (damageHero(FREEZING_BURST_DAMAGE * enemyDamageScale(), 'freezing burst')) {
        state.hero.slowSeconds = 1.6;
    }
}
/** Moves the enemy to the marked spot, and hits the player if they are still there. */
function finishBlink(telegraph) {
    const { enemy, x, y, radius } = telegraph;
    const { color } = MODIFIERS.blinking;
    emitParticles(enemy.x, enemy.y, color, 8);
    enemy.x = x;
    enemy.y = y;
    keepOnGround(enemy, 20);
    emitParticles(x, y, color, 8);
    emitRing(x, y, radius, 0.25, color, true);
    if (isHeroWithin(telegraph)) {
        damageHero(BLINK_DAMAGE * enemyDamageScale(), 'blink strike');
    }
}
/** Fire on the ground. The player's own burns monsters, and any other burns the player. */
export function updateFirePatches(deltaSeconds) {
    for (const patch of state.firePatches) {
        patch.secondsLeft -= deltaSeconds;
        if (patch.isFriendly) {
            burnEnemies(patch, deltaSeconds);
        }
        else {
            burnHero(patch);
        }
        if (state.isOver) {
            return;
        }
    }
    state.firePatches = state.firePatches.filter((patch) => patch.secondsLeft > 0);
}
function burnEnemies(patch, deltaSeconds) {
    patch.tickCooldown = (patch.tickCooldown ?? 0) - deltaSeconds;
    if (patch.tickCooldown > 0) {
        return;
    }
    patch.tickCooldown = PATCH_TICK_SECONDS;
    for (const enemy of state.enemies) {
        const distance = hypot(enemy.x - patch.x, enemy.y - patch.y);
        const isBurning = distance < patch.radius + enemy.radius * 0.6;
        if (isBurning && canBeHit(enemy) && enemy.nextFireHitAt < state.time) {
            enemy.nextFireHitAt = state.time + ENEMY_BURN_INTERVAL;
            damageEnemy(enemy, (patch.damage ?? 0) * PATCH_TICK_SECONDS, {
                isRaw: true,
                source: patch.source ?? 'burningWake',
            });
        }
    }
}
function burnHero(patch) {
    const { hero } = state;
    if (!isHeroWithin(patch) || state.time <= hero.nextFireHitAt) {
        return;
    }
    if (damageHero(FIRE_DAMAGE * enemyDamageScale(), 'burning ground')) {
        hero.nextFireHitAt = state.time + TUNING.burnInterval;
    }
}
