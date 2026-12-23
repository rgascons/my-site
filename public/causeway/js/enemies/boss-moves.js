import { sounds } from "../core/sound.js";
import { hypot, random, randomBetween } from "../core/utils.js";
import { damageHero } from "../game/combat.js";
import { emitRing, shakeScreen } from "../game/effects.js";
import { currentBoss, enemyDamageScale, hasRouteEffect, state } from "../game/state.js";
import { directionToHero, keepOnGround } from "../world/paths.js";
import { clampToArena, getArena } from "./arena.js";
/** His feet need this much room at the edge and around columns. */
export const FOOT_RADIUS = 34;
/** The line he will charge along stops following the player this long before he goes. */
const CHARGE_LOCK_SECONDS = 0.35;
export function setBossState(fight, newState, seconds) {
    fight.state = newState;
    fight.stateSeconds = seconds;
}
/** Leaves him stuck where he is, open to attack. */
export function getStuck(fight) {
    setBossState(fight, 'stuck', currentBoss().stuckSeconds[fight.phase]);
}
/** Lets him walk after the player until his next attack. */
export function startWalking(fight) {
    setBossState(fight, 'walk', currentBoss().walkSeconds[fight.phase]);
}
/** Counts the repeat that just ended, and returns whether another should follow. */
export function hasRepeatsLeft(fight) {
    fight.repeatsLeft--;
    return fight.repeatsLeft > 0;
}
/** Where to aim: at the player, or by the given chance at where they are heading. */
export function pickTarget(leadSeconds, leadChance = 0.5) {
    const { hero } = state;
    const lookAhead = random() < leadChance ? leadSeconds * randomBetween(0.7, 1) : 0;
    const target = {
        x: hero.x + hero.velocityX * lookAhead,
        y: hero.y + hero.velocityY * lookAhead,
    };
    clampToArena(target, getArena().radius - 60);
    return target;
}
/**
 * Picks an attack. Every one comes once before any comes again, and never the same one twice in a
 * row. `available` is only used when all have been through.
 */
export function pickNextAttack(fight, available) {
    if (fight.attackBag.length === 0) {
        fight.attackBag = available.sort(() => random() - 0.5);
        if (fight.attackBag.at(-1) === fight.lastAttack) {
            fight.attackBag.reverse();
        }
    }
    const attack = fight.attackBag.pop();
    fight.lastAttack = attack;
    return attack;
}
export function walkTowardsHero(boss, fight, deltaSeconds) {
    const { hero } = state;
    const dx = hero.x - boss.x;
    const dy = hero.y - boss.y;
    const distance = hypot(dx, dy) || 1;
    if (distance <= boss.radius + 22) {
        return;
    }
    const way = distance > 150 ? directionToHero(boss) : null;
    const [directionX, directionY] = way ?? [dx / distance, dy / distance];
    const phaseFactor = 1 + 0.12 * fight.phase;
    const slowFactor = boss.slowSeconds > 0 ? 0.75 : 1;
    const curseFactor = hasRouteEffect('swift') ? 1.2 : 1;
    const speed = currentBoss().speed * phaseFactor * slowFactor * curseFactor;
    boss.x += directionX * speed * deltaSeconds;
    boss.y += directionY * speed * deltaSeconds;
    boss.walkCycle += deltaSeconds * speed * 0.05;
    keepOnGround(boss, FOOT_RADIUS);
    clampToArena(boss, getArena().radius - 30);
}
/** The line follows the player at first, and then holds still just before he goes. */
export function updateAim(boss, fight) {
    if (fight.stateSeconds > CHARGE_LOCK_SECONDS || fight.chargeAngle === null) {
        fight.chargeAngle = Math.atan2(state.hero.y - boss.y, state.hero.x - boss.x);
    }
    if (fight.stateSeconds <= 0) {
        setBossState(fight, 'charge', 2);
        fight.hasChargeHit = false;
        sounds.dash();
    }
}
/** Rushes along the line, and hits the player at most once on the way. */
export function rushAlongLine(boss, fight, { speed, damage }, deltaSeconds) {
    const { hero } = state;
    const angle = fight.chargeAngle ?? 0;
    boss.x += Math.cos(angle) * speed * deltaSeconds;
    boss.y += Math.sin(angle) * speed * deltaSeconds;
    shakeScreen(3);
    const isTouchingHero = hypot(hero.x - boss.x, hero.y - boss.y) < boss.radius + 16;
    if (isTouchingHero && !fight.hasChargeHit) {
        fight.hasChargeHit = damageHero(damage * enemyDamageScale(), 'boss charge', boss);
    }
}
/** Ends a charge that hit nothing. Another one may follow. */
export function endCharge(fight) {
    fight.chargeAngle = null;
    state.screenShake = 8;
    sounds.slam();
    if (hasRepeatsLeft(fight)) {
        setBossState(fight, 'aim', 0.8);
    }
    else {
        getStuck(fight);
    }
}
/** Lets things land on their marked spots. */
export function updateHazards(fight, deltaSeconds) {
    const { hero } = state;
    for (const hazard of fight.hazards) {
        hazard.secondsLeft -= deltaSeconds;
        if (hazard.secondsLeft > 0) {
            continue;
        }
        sounds.slam();
        shakeScreen(hazard.kind ? 3 : 12);
        emitRing(hazard.x, hazard.y, hazard.radius, 0.25, '#fff3e0', true);
        if (hypot(hero.x - hazard.x, hero.y - hazard.y) < hazard.radius + 6) {
            damageHero(hazard.damage * enemyDamageScale(), hazard.name);
        }
        if (state.isOver) {
            return;
        }
    }
    fight.hazards = fight.hazards.filter((hazard) => hazard.secondsLeft > 0);
}
