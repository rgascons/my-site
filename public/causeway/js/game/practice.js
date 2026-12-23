import { keysOf, pickRandom, random, takeRandom } from "../core/utils.js";
import { CLASSES, DEFAULT_CLASS } from "../data/classes.js";
import { ITEM_SLOTS, SPECIAL_EFFECTS } from "../data/items.js";
import { MAX_POWER_RANK } from "../data/powers.js";
import { campStageOf, lastStageOf } from "../data/acts.js";
import { camera } from "../draw/view.js";
import { TUNING } from "../tuning.js";
import { updateProgressBar } from "../ui/hud.js";
import { progressAt, updatePathfinding } from "../world/paths.js";
import { readyEvolutions } from "./evolutions.js";
import { makeItem } from "./items.js";
import { evolutionsOfAct, powersOfAct } from "./power-pool.js";
import { enterStage, startRun } from "./run.js";
import { currentAct, state } from "./state.js";
import { recalculateTotals } from "./totals.js";
/** How far in front of the boss's gate the player starts. */
const DISTANCE_FROM_BOSS_GATE = 330;
/** Invents a middling build, as it would be at the camp or at the boss. */
export function createSampleBuild(atBoss = false, classId = DEFAULT_CLASS, act = 1) {
    const { startingPower } = CLASSES[classId];
    const powers = { [startingPower]: 1 };
    const availablePowers = powersOfAct(act).filter((id) => id !== startingPower);
    const chosenPowers = [startingPower];
    while (chosenPowers.length < 4) {
        chosenPowers.push(takeRandom(availablePowers));
    }
    const ranksToSpend = atBoss ? 18 : 13;
    for (let spent = 0; spent < ranksToSpend; spent++) {
        const id = pickRandom(chosenPowers);
        powers[id] = Math.min(MAX_POWER_RANK, (powers[id] ?? 0) + 1);
    }
    const items = {};
    const itemCount = atBoss ? 4 : 3;
    while (keysOf(items).length < itemCount) {
        const slot = pickRandom(keysOf(ITEM_SLOTS).filter((candidate) => !items[candidate]));
        items[slot] = makeItem(random() < 0.4, slot, act);
    }
    if (atBoss) {
        const stats = { damage: 4, health: 3, cooldown: 3, area: 3, armor: 2, critical: 2 };
        return { classId, level: 35, gold: 0, powers, items, health: 999, stats };
    }
    const stats = { damage: 3, health: 3, cooldown: 3, area: 2, armor: 2 };
    return { classId, level: 27, gold: 2500, powers, items, health: 90, stats };
}
/** A yellow item with the given effect at full strength. */
function makeBustedItem(slot, effect, bonuses) {
    const { prefix, strengths } = SPECIAL_EFFECTS[effect];
    const noun = ITEM_SLOTS[slot].nouns[0].toLowerCase();
    return { slot, effect, bonuses, name: `${prefix} ${noun}`, isRare: true, strength: strengths[1] };
}
/**
 * Everything an act has at once: every power at its highest rank, however many a player could
 * carry, every evolution, and matching items.
 */
export function createBustedBuild(classId = DEFAULT_CLASS, act = 1) {
    const powers = Object.fromEntries(powersOfAct(act).map((id) => [id, MAX_POWER_RANK]));
    return {
        classId,
        level: 60,
        gold: 0,
        powers,
        evolutions: evolutionsOfAct(act),
        items: {
            weapon: makeBustedItem('weapon', 'echo', { damage: 13, critical: 10 }),
            ring: makeBustedItem('ring', 'ignite', { damage: 13, cooldown: 10 }),
            amulet: makeBustedItem('amulet', 'brittle', { cooldown: 10, area: 18 }),
            armor: makeBustedItem('armor', 'pall', { health: 29, armor: 3 }),
        },
        health: Infinity,
        stats: { damage: 8, cooldown: 6, health: 6, area: 4, armor: 3, critical: 4, dodge: 1 },
        isBusted: true,
    };
}
/** Starts a run with the given build, at the camp of an act or just before its boss. */
export function startPractice(build, atBoss = false, actNumber = 1) {
    startRun(build.classId, actNumber);
    state.gold = build.gold;
    state.startingPicks = 0;
    state.level = build.level;
    state.xpNeeded = TUNING.xpNeeded(build.level);
    state.powers = build.powers;
    state.items = build.items;
    state.stats = build.stats;
    for (const id of build.evolutions ?? readyEvolutions()) {
        state.evolutions[id] = true;
    }
    recalculateTotals();
    state.hero.health = Math.min(build.health, state.totals.maxHealth);
    const startingPoint = atBoss ? 'boss' : 'practice';
    state.record.startedFrom = build.isBusted ? 'busted' : startingPoint;
    const act = currentAct();
    if (atBoss) {
        enterStage(lastStageOf(act), { tile: pickRandom(act.tiles) });
        skipToBoss();
    }
    else {
        enterStage(campStageOf(act));
    }
}
/** Empties the last map and puts the player right outside the arena. */
function skipToBoss() {
    const { map, hero } = state;
    for (const gate of map.gates) {
        gate.isOpen = true;
        gate.raisedAmount = 0;
    }
    state.enemies = [];
    state.reserves = 0;
    state.roamingPacksLeft = 0;
    state.zone = map.gates.length - 1;
    const bossGate = map.gates.at(-1);
    hero.x = bossGate.x - bossGate.directionX * DISTANCE_FROM_BOSS_GATE;
    hero.y = bossGate.y - bossGate.directionY * DISTANCE_FROM_BOSS_GATE;
    hero.health = state.totals.maxHealth;
    camera.x = hero.x;
    camera.y = hero.y;
    state.progress = progressAt();
    state.bestProgress = state.progress;
    state.lingerMark = state.progress;
    updateProgressBar();
    updatePathfinding();
}
