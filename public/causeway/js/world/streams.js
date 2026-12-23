import { hypot } from "../core/utils.js";
import { canBeHit, damageEnemy, damageHero } from "../game/combat.js";
import { emitParticles } from "../game/effects.js";
import { enemyDamageScale, enemyHealthScale, state } from "../game/state.js";
import { TUNING } from "../tuning.js";
import { closestPointInCapsule } from "./geometry.js";
const DRY_SECONDS = 3.2;
const WARNING_SECONDS = 1.1;
const FLOWING_SECONDS = 2.2;
/** How long it takes until a stream does the same thing again. */
export const STREAM_CYCLE_SECONDS = DRY_SECONDS + WARNING_SECONDS + FLOWING_SECONDS;
const HERO_DAMAGE = 11;
/** Each time, before the health scale. A grunt lives through one, but not through two. */
const MONSTER_DAMAGE = 11;
const SECONDS_BETWEEN_BURNS = 0.4;
/** What a stream is doing, and how far along it is with that, from 0 to 1. */
export function streamState({ offsetSeconds }) {
    const moment = (state.time + offsetSeconds) % STREAM_CYCLE_SECONDS;
    if (moment < DRY_SECONDS) {
        return { phase: 'dry', fraction: moment / DRY_SECONDS };
    }
    if (moment < DRY_SECONDS + WARNING_SECONDS) {
        return { phase: 'warning', fraction: (moment - DRY_SECONDS) / WARNING_SECONDS };
    }
    const flowingFor = moment - DRY_SECONDS - WARNING_SECONDS;
    return { phase: 'flowing', fraction: flowingFor / FLOWING_SECONDS };
}
/** How far a place is from a stream: negative inside it. */
export function distanceToStream(stream, { x, y }) {
    const point = closestPointInCapsule(stream, x, y);
    return hypot(x - point.x, y - point.y) - stream.radius;
}
/** Burns everyone who stands in flowing metal. */
export function updateStreams(deltaSeconds) {
    for (const stream of state.map.streams) {
        stream.burnCooldown -= deltaSeconds;
        if (streamState(stream).phase !== 'flowing') {
            continue;
        }
        burnHero(stream);
        if (state.isOver) {
            return;
        }
        if (stream.burnCooldown <= 0) {
            stream.burnCooldown = SECONDS_BETWEEN_BURNS;
            burnMonsters(stream);
        }
    }
}
function burnHero(stream) {
    const { hero } = state;
    if (state.time <= hero.nextFireHitAt || distanceToStream(stream, hero) > 0) {
        return;
    }
    if (damageHero(HERO_DAMAGE * enemyDamageScale(), 'molten metal')) {
        hero.nextFireHitAt = state.time + TUNING.burnInterval;
    }
}
function burnMonsters(stream) {
    for (const enemy of state.enemies) {
        if (canBeHit(enemy) && distanceToStream(stream, enemy) < enemy.radius * 0.4) {
            emitParticles(enemy.x, enemy.y, '#ffb04a', 2);
            damageEnemy(enemy, MONSTER_DAMAGE * enemyHealthScale(), {
                isRaw: true,
                ignoresBonuses: true,
                source: 'molten metal',
            });
        }
    }
}
