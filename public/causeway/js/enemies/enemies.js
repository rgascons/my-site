import { sounds } from "../core/sound.js";
import { hypot, randomBetween } from "../core/utils.js";
import { MODIFIERS } from "../data/modifiers.js";
import { damageEnemy, damageHero } from "../game/combat.js";
import { emitRing } from "../game/effects.js";
import { hasRouteEffect, state } from "../game/state.js";
import { directionToHero, keepOnGround } from "../world/paths.js";
import { updateAcolyte } from "./acolyte.js";
import { throwUpDirt, tryDigIn, TUNNEL_SPEED } from "./digger.js";
import { lampkeeperMovement, updateLamplight } from "./lamplight.js";
import { tryStartLeap, updateLeap } from "./leaps.js";
import { updateModifiers } from "./modifiers.js";
import { turnShield } from "./shield.js";
import { findSpawnPoint } from "./spawn.js";
/** Sleeping monsters wake when the player is this near. */
const WAKE_DISTANCE = 430;
/** Monsters farther away than this are taken off the map, and may come back later. */
const FORGET_DISTANCE = 1350;
/** Closer than this, monsters walk straight at the player instead of following the path. */
const DIRECT_WALK_DISTANCE = 150;
const BURN_TICK_SECONDS = 0.5;
const CONTACT_COOLDOWN = 0.7;
/** Big monsters are allowed this close to the edge of the path. */
const MAX_EDGE_RADIUS = 20;
/** Moves every monster except the boss, lets it attack, and removes the dead. */
export function updateEnemies(deltaSeconds) {
    state.leapCooldown -= deltaSeconds;
    updateLamplight();
    const crowd = new CrowdGrid(state.enemies);
    // elites call for help while this runs; the newcomers act in the same tick
    for (const enemy of state.enemies) {
        if (enemy.isDead) {
            continue;
        }
        countDownTimers(enemy, deltaSeconds);
        burn(enemy, deltaSeconds);
        if (enemy.isDead || enemy.isBoss) {
            continue;
        }
        updateEnemy(enemy, crowd, deltaSeconds);
        if (state.isOver) {
            return;
        }
    }
    state.enemies = state.enemies.filter((enemy) => !enemy.isDead);
}
function countDownTimers(enemy, deltaSeconds) {
    enemy.flashSeconds -= deltaSeconds;
    enemy.slowSeconds -= deltaSeconds;
    enemy.contactCooldown -= deltaSeconds;
}
function burn(enemy, deltaSeconds) {
    if (enemy.burnSeconds <= 0) {
        return;
    }
    enemy.burnSeconds -= deltaSeconds;
    enemy.burnTickCooldown -= deltaSeconds;
    if (enemy.burnTickCooldown <= 0) {
        enemy.burnTickCooldown = BURN_TICK_SECONDS;
        damageEnemy(enemy, enemy.burnDamage, { isRaw: true, ignoresBonuses: true, source: 'burn' });
    }
}
function updateEnemy(enemy, crowd, deltaSeconds) {
    const { hero } = state;
    const distance = hypot(hero.x - enemy.x, hero.y - enemy.y) || 1;
    if (enemy.isAsleep && distance >= WAKE_DISTANCE) {
        return;
    }
    enemy.isAsleep = false;
    if (distance > FORGET_DISTANCE && forgetEnemy(enemy)) {
        return;
    }
    // the first attack comes after a random wait, so a group does not leap all at once
    const longestWait = enemy.kind === 'powderCarrier' ? 1.2 : 3;
    enemy.abilityCooldown = (enemy.abilityCooldown ?? randomBetween(0.5, longestWait)) - deltaSeconds;
    if (enemy.kind === 'digger') {
        tryDigIn(enemy, distance);
    }
    if (enemy.isBuried) {
        throwUpDirt(enemy, deltaSeconds);
    }
    turnShield(enemy, deltaSeconds);
    tryStartLeap(enemy, distance);
    if (enemy.leap) {
        updateLeap(enemy, enemy.leap, deltaSeconds);
        if (enemy.isDead) {
            return; // a powder carrier does not survive its leap
        }
        keepOnGround(enemy, edgeRadius(enemy));
    }
    else {
        walk(enemy, distance, deltaSeconds);
        crowd.separate(enemy);
        keepOnGround(enemy, edgeRadius(enemy));
        hitOnContact(enemy, distance);
        if (enemy.elite) {
            enemy.pack.startedAt ??= state.time;
        }
    }
    if (enemy.elite && !state.isOver) {
        updateModifiers(enemy, distance, deltaSeconds);
    }
}
function edgeRadius(enemy) {
    return Math.min(enemy.radius, MAX_EDGE_RADIUS);
}
/**
 * Deals with a monster the player has left far behind. Ordinary ones go back into the reserve and
 * roaming elites turn up nearby again. Returns false for gate guards, who simply carry on.
 */
function forgetEnemy(enemy) {
    if (!enemy.elite) {
        enemy.isDead = true;
        if (!enemy.isDrowned) {
            state.reserves++;
        }
        return true;
    }
    if (enemy.pack.gate) {
        return false;
    }
    const spawnPoint = findSpawnPoint();
    if (spawnPoint) {
        [enemy.x, enemy.y] = spawnPoint;
    }
    return true;
}
function directionFor(enemy, distance) {
    const { hero } = state;
    const straight = [(hero.x - enemy.x) / distance, (hero.y - enemy.y) / distance];
    if (distance <= DIRECT_WALK_DISTANCE) {
        return straight;
    }
    return directionToHero(enemy) ?? straight;
}
/** Most monsters walk at the player. Acolytes and lampkeepers keep their distance. */
function chooseMovement(enemy, distance, deltaSeconds) {
    switch (enemy.kind) {
        case 'acolyte':
            return updateAcolyte(enemy, distance, deltaSeconds);
        case 'lampkeeper':
            return lampkeeperMovement(distance);
        default:
            return 'approach';
    }
}
function walk(enemy, distance, deltaSeconds) {
    const { hero } = state;
    let [directionX, directionY] = directionFor(enemy, distance);
    let speed = enemy.speed;
    speed *= enemy.slowSeconds > 0 ? 0.5 : 1;
    speed *= hasRouteEffect('swift') ? 1.2 : 1;
    speed *= enemy.isBuried ? TUNNEL_SPEED : 1;
    const movement = chooseMovement(enemy, distance, deltaSeconds);
    if (movement === 'retreat') {
        directionX = -(hero.x - enemy.x) / distance;
        directionY = -(hero.y - enemy.y) / distance;
    }
    else if (movement === 'stand') {
        speed = 0;
    }
    if (enemy.stunSeconds > 0) {
        enemy.stunSeconds -= deltaSeconds;
        speed = 0;
    }
    if (distance < enemy.radius + 13) {
        speed = 0;
    }
    enemy.x += directionX * speed * deltaSeconds + enemy.knockbackX * deltaSeconds;
    enemy.y += directionY * speed * deltaSeconds + enemy.knockbackY * deltaSeconds;
    enemy.knockbackX *= 0.86;
    enemy.knockbackY *= 0.86;
    enemy.walkCycle += deltaSeconds * speed * 0.09;
}
/** What the run log calls a hit by touching this monster, such as "blue grunt". */
function contactName(enemy) {
    if (enemy.elite) {
        return `${enemy.elite} ${enemy.kind}`;
    }
    return enemy.isDrowned ? `drowned ${enemy.kind}` : enemy.kind;
}
function hitOnContact(enemy, distance) {
    const canHit = enemy.contactCooldown <= 0 && enemy.stunSeconds <= 0 && !enemy.isBuried;
    if (!canHit || distance >= enemy.radius + 20) {
        return;
    }
    enemy.contactCooldown = CONTACT_COOLDOWN;
    const hasHurt = damageHero(enemy.damage, contactName(enemy), enemy);
    if (hasHurt && enemy.elite && enemy.modifiers.includes('leeching')) {
        leech(enemy);
    }
}
/** Leeching elites heal when they hurt the player. */
function leech(enemy) {
    const share = enemy.elite === 'yellow' ? 0.08 : 0.25;
    enemy.health = Math.min(enemy.maxHealth, enemy.health + enemy.maxHealth * share);
    sounds.leeching();
    emitRing(enemy.x, enemy.y, 60, 0.4, MODIFIERS.leeching.color);
    state.floatingTexts.push({
        x: enemy.x,
        y: enemy.y,
        height: 70,
        text: 'healed',
        secondsLeft: 0.8,
        isCritical: true,
    });
}
/** Monsters sorted into squares, so that each only has to look at its neighbours. */
class CrowdGrid {
    static SQUARE_SIZE = 44;
    /** A prime larger than any row, so that no two squares nearby share a key. */
    static ROW_STRIDE = 7919;
    squares = new Map();
    constructor(enemies) {
        for (const enemy of enemies) {
            const key = CrowdGrid.keyOf(...CrowdGrid.squareOf(enemy));
            const square = this.squares.get(key);
            if (square) {
                square.push(enemy);
            }
            else {
                this.squares.set(key, [enemy]);
            }
        }
    }
    static squareOf(enemy) {
        return [
            Math.trunc(enemy.x / CrowdGrid.SQUARE_SIZE),
            Math.trunc(enemy.y / CrowdGrid.SQUARE_SIZE),
        ];
    }
    static keyOf(squareX, squareY) {
        return squareX * CrowdGrid.ROW_STRIDE + squareY;
    }
    /** Pushes a monster away from those it overlaps, so that they do not stack up. */
    separate(enemy) {
        const [squareX, squareY] = CrowdGrid.squareOf(enemy);
        for (let offsetX = -1; offsetX <= 1; offsetX++) {
            for (let offsetY = -1; offsetY <= 1; offsetY++) {
                const square = this.squares.get(CrowdGrid.keyOf(squareX + offsetX, squareY + offsetY));
                for (const other of square ?? []) {
                    if (other !== enemy) {
                        CrowdGrid.pushApart(enemy, other);
                    }
                }
            }
        }
    }
    static pushApart(enemy, other) {
        const dx = enemy.x - other.x;
        const dy = enemy.y - other.y;
        const minDistance = (enemy.radius + other.radius) * 0.85;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared >= minDistance * minDistance || distanceSquared <= 0.01) {
            return;
        }
        const distance = Math.sqrt(distanceSquared);
        // big monsters push small ones harder than the other way round
        const push = (minDistance - distance) * 0.25 * (other.radius > enemy.radius ? 1.4 : 0.6);
        enemy.x += (dx / distance) * push;
        enemy.y += (dy / distance) * push;
    }
}
