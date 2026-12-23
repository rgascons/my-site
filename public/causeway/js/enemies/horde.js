import { clamp, random, randomBetween } from "../core/utils.js";
import { MONSTERS } from "../data/monsters.js";
import { currentMapIndex, hasRouteEffect, healthScaleAt, state } from "../game/state.js";
import { TUNING } from "../tuning.js";
import { showMessage } from "../ui/hud.js";
import { findSpawnPoint, setMaxHealth, spawnNear } from "./spawn.js";
const SPAWN_INTERVAL = 0.55;
/** Progress along the map that counts as moving on. */
const LINGER_PROGRESS = 0.012;
const MAX_DROWNED = 70;
const SECONDS_BETWEEN_WARNINGS = 40;
/** Runners stay away for this long at the start of a run. */
const SECONDS_BEFORE_RUNNERS = 15;
/** Health scale of the pack that guards a gate. */
export function guardHealthLevel(mapIndex, gateIndex, kind) {
    if (mapIndex === 0) {
        return TUNING.firstMapGuardLevels[gateIndex];
    }
    const scale = TUNING.enemyHealthScale(mapIndex + (gateIndex + 1) * 0.24);
    return scale * (kind === 'blue' ? 1.3 : 1) * TUNING.guardHealthShare;
}
/** The point on the middle of the path at a given distance from its start. */
function pointAlongPath(distance) {
    const { corners, cornerDistances } = state.map;
    const nextCorner = cornerDistances.findIndex((cornerDistance) => cornerDistance > distance);
    const segment = clamp(nextCorner - 1, 0, corners.length - 2);
    const segmentLength = cornerDistances[segment + 1] - cornerDistances[segment];
    const fraction = (distance - cornerDistances[segment]) / segmentLength;
    const [startX, startY] = corners[segment];
    const [endX, endY] = corners[segment + 1];
    return [startX + (endX - startX) * fraction, startY + (endY - startY) * fraction];
}
/** Zones counted over the whole act, so later zones are always harder. */
function overallZone(zone) {
    return zone + currentMapIndex();
}
/** Stocks a zone with its waiting groups and its reserve. */
export function populateZone(zone) {
    const { map } = state;
    const start = zone > 0 ? map.gates[zone - 1].distanceAlongPath + 260 : 520;
    const end = (map.gates[zone]?.distanceAlongPath ?? map.length) - 230;
    state.zone = zone;
    state.reserves = TUNING.ambushEnemies(overallZone(zone));
    state.roamingPacksLeft = TUNING.roamingPacksPerZone;
    state.lingerSeconds = 0;
    let remaining = TUNING.waitingEnemies(overallZone(zone));
    while (remaining > 0) {
        const distance = randomBetween(start, end);
        const groupSize = Math.min(remaining, Math.floor(randomBetween(5, 10)));
        remaining -= groupSize;
        placeWaitingGroup(zone, distance, groupSize);
    }
}
function pickWaitingKind(zone) {
    const roll = random();
    if (overallZone(zone) > 0 && roll < 0.16) {
        return 'brute';
    }
    return roll < 0.42 ? 'runner' : 'grunt';
}
/** Puts a sleeping group on the path, sometimes with acolytes behind it. */
function placeWaitingGroup(zone, distance, groupSize) {
    const kind = pickWaitingKind(zone);
    const [pathX, pathY] = pointAlongPath(distance);
    const x = pathX + randomBetween(-110, 110);
    const y = pathY + randomBetween(-110, 110);
    const healthScale = healthScaleAt(distance / state.map.length + currentMapIndex());
    const placeEnemy = (enemyKind) => {
        const enemy = spawnNear(enemyKind, x, y, 60, { isAsleep: true });
        setMaxHealth(enemy, MONSTERS[enemyKind].health * healthScale);
    };
    const count = kind === 'brute' ? Math.ceil(groupSize / 3) : groupSize;
    for (let index = 0; index < count; index++) {
        placeEnemy(kind);
    }
    if (overallZone(zone) === 0) {
        return;
    }
    const hasChoir = hasRouteEffect('choir');
    for (let index = 0; index < (hasChoir ? 3 : 1); index++) {
        if (random() < (hasChoir ? 0.6 : 0.35)) {
            placeEnemy('acolyte');
        }
    }
}
/** Counts how long the player has gone without progress. */
function updateLingering(deltaSeconds) {
    if (state.bestProgress > state.lingerMark + LINGER_PROGRESS) {
        state.lingerMark = state.bestProgress;
        state.lingerSeconds = 0;
    }
    else {
        state.lingerSeconds += deltaSeconds;
    }
}
/** Sends ambushes from the reserve, and the drowned after a player who lingers. */
export function updateHordeSpawns(deltaSeconds) {
    updateLingering(deltaSeconds);
    if (state.bossFight) {
        return;
    }
    state.spawnCooldown -= deltaSeconds;
    if (state.spawnCooldown > 0) {
        return;
    }
    state.spawnCooldown = SPAWN_INTERVAL;
    const awake = state.enemies.filter((enemy) => !enemy.elite && !enemy.isAsleep);
    const drownedCount = awake.filter((enemy) => enemy.isDrowned).length;
    sendAmbush(awake.length - drownedCount);
    raiseDrownedBehind(drownedCount);
}
function pickAmbushKind() {
    const isPastTheStart = overallZone(state.zone) > 0;
    const roll = random();
    if (isPastTheStart && roll < 0.12) {
        return 'brute';
    }
    if (isPastTheStart && roll > 0.9) {
        return 'acolyte';
    }
    return state.time > SECONDS_BEFORE_RUNNERS && roll < 0.42 ? 'runner' : 'grunt';
}
function sendAmbush(awakeCount) {
    const progress = state.bestProgress + currentMapIndex() * 0.4;
    const wantedCount = Math.min(TUNING.maxHorde, TUNING.hordeSize(progress));
    if (state.reserves <= 0 || awakeCount >= wantedCount) {
        return;
    }
    const spawnPoint = findSpawnPoint(28, random() < 0.75 ? 1 : -1);
    if (!spawnPoint) {
        return;
    }
    const groupSize = Math.floor(Math.min(state.reserves, wantedCount - awakeCount, randomBetween(4, 9)));
    const kind = pickAmbushKind();
    const isHeavy = kind === 'brute' || kind === 'acolyte';
    const count = isHeavy ? Math.min(2, groupSize) : groupSize;
    state.reserves -= count;
    for (let index = 0; index < count; index++) {
        spawnNear(kind, ...spawnPoint, 45);
    }
}
function raiseDrownedBehind(drownedCount) {
    const secondsOverLimit = state.lingerSeconds - TUNING.lingerLimit;
    const wantedCount = Math.min(MAX_DROWNED, 6 + secondsOverLimit * 1.1);
    if (secondsOverLimit <= 0 || drownedCount >= wantedCount) {
        return;
    }
    if (state.lingerWarnedAt === 0 || state.time - state.lingerWarnedAt > SECONDS_BETWEEN_WARNINGS) {
        state.lingerWarnedAt = state.time;
        showMessage('The drowned are rising. Move on');
    }
    const spawnPoint = findSpawnPoint(24, -1);
    if (!spawnPoint) {
        return;
    }
    for (let index = 0; index < 4; index++) {
        const kind = random() < 0.4 ? 'runner' : 'grunt';
        const enemy = spawnNear(kind, ...spawnPoint, 45, { xp: 0, isDrowned: true });
        setMaxHealth(enemy, enemy.maxHealth * (1 + secondsOverLimit / 25));
        enemy.damage *= 1 + secondsOverLimit / 60;
    }
}
