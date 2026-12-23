import { hypot } from "../core/utils.js";
import { killEnemy } from "../game/combat.js";
import { emitParticles, emitRing } from "../game/effects.js";
import { state } from "../game/state.js";
import { distanceToGround } from "../world/geometry.js";
import { refreshWalkable } from "../world/map.js";
import { getArena } from "./arena.js";
export const HOLE_RADIUS = 62;
/** With this many holes, the oldest is filled before a new one opens. */
const MAX_HOLES = 6;
/** From middle to middle. This leaves a way between any two that everyone fits through. */
const MIN_HOLE_DISTANCE = 235;
const DUST_COLOR = '#8a735c';
/** All holes, the oldest first. */
export function findHoles() {
    return state.map.obstacles.filter(({ kind }) => kind === 'hole');
}
/** Opens a hole, unless it would be too close to another. Returns whether it did. */
export function openHole({ x, y }) {
    const { map } = state;
    const holes = findHoles();
    if (holes.some((hole) => hypot(hole.x - x, hole.y - y) < MIN_HOLE_DISTANCE)) {
        return false;
    }
    if (holes.length >= MAX_HOLES) {
        fillHole(holes[0]);
    }
    map.obstacles.push({ x, y, radius: HOLE_RADIUS, kind: 'hole' });
    updateFloorAround({ x, y }, HOLE_RADIUS + 120);
    return true;
}
/** Fills a hole with rubble, so that the floor there can be walked on again. */
export function fillHole(hole) {
    const { map } = state;
    map.obstacles = map.obstacles.filter((obstacle) => obstacle !== hole);
    emitParticles(hole.x, hole.y, DUST_COLOR, 14);
    updateFloorAround(hole, HOLE_RADIUS + 120);
}
function updateFloorAround(place, radius) {
    refreshWalkable(state.map, place, radius);
    state.pathfindingCooldown = 0;
}
/**
 * Makes the ground of the arena as small as the arena now is. The path that led here falls as
 * well, and so does every monster that stands on what is gone. Drops fly to the player instead.
 */
export function shrinkGround(previousRadius) {
    const { map } = state;
    const arena = getArena();
    const wayIn = map.ground[map.corners.length - 2];
    const floor = map.ground.find(({ startX, startY, endX, endY, radius }) => startX === endX && startY === endY && startX === arena.x && radius >= previousRadius);
    if (floor) {
        floor.radius = arena.radius;
    }
    shortenWayIn(wayIn, previousRadius);
    for (const hole of findHoles()) {
        if (hypot(hole.x - arena.x, hole.y - arena.y) > arena.radius - HOLE_RADIUS / 2) {
            fillHole(hole);
        }
    }
    updateFloorAround(arena, previousRadius + 200);
    const isGone = ({ x, y }) => distanceToGround(map.ground, x, y) > 0;
    for (const enemy of state.enemies) {
        if (!enemy.isDead && !enemy.isBoss && isGone(enemy)) {
            killEnemy(enemy, { source: 'fall' });
        }
    }
    for (const drop of state.drops) {
        drop.isPulled ||= isGone(drop);
    }
    for (let index = 0; index < 24; index++) {
        const angle = (index / 24) * Math.PI * 2;
        const distance = arena.radius + 30;
        const x = arena.x + Math.cos(angle) * distance;
        const y = arena.y + Math.sin(angle) * distance;
        emitParticles(x, y, DUST_COLOR, 4);
    }
    emitRing(arena.x, arena.y, previousRadius, 0.5, DUST_COLOR);
}
/** The path leads to the middle of the arena. Now it ends outside, behind the gate. */
function shortenWayIn(wayIn, arenaRadius) {
    const arena = getArena();
    const length = hypot(arena.x - wayIn.startX, arena.y - wayIn.startY);
    const isAlreadyShort = wayIn.endX !== arena.x || wayIn.endY !== arena.y;
    if (isAlreadyShort) {
        return;
    }
    const share = (length - arenaRadius - wayIn.radius) / length;
    wayIn.endX = wayIn.startX + (arena.x - wayIn.startX) * share;
    wayIn.endY = wayIn.startY + (arena.y - wayIn.startY) * share;
}
