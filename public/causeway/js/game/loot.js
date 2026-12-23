import { sounds } from "../core/sound.js";
import { hypot, random, randomBetween, TAU } from "../core/utils.js";
import { describeEffect } from "../data/items.js";
import { logEvent, summarizeItem } from "../save/log.js";
import { TUNING } from "../tuning.js";
import { showMessage, updateLoadoutBar } from "../ui/hud.js";
import { keepOnGround } from "../world/paths.js";
import { healWithText } from "./healing.js";
import { gainXp } from "./levels.js";
import { state } from "./state.js";
import { recalculateTotals } from "./totals.js";
/** With more drops than this on the ground, new XP is added to a gem that is already there. */
const MAX_DROPS = 260;
/** Seconds before a drop can be picked up, so the player sees it. */
const PICKUP_DELAY = 0.35;
/** Throws something onto the ground at the given place. */
export function spawnDrop(contents, x, y) {
    if (contents.kind === 'xp' && state.drops.length > MAX_DROPS) {
        for (const drop of state.drops) {
            if (drop.kind === 'xp') {
                drop.amount += contents.amount;
                return;
            }
        }
    }
    const angle = random() * TAU;
    const speed = contents.kind === 'xp' ? randomBetween(0, 40) : randomBetween(60, 150);
    state.drops.push({
        ...contents,
        x,
        y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        age: 0,
    });
}
/** Gives the player what is in a drop. */
export function collectDrop(drop) {
    switch (drop.kind) {
        case 'xp':
            gainXp(drop.amount);
            sounds.gem();
            break;
        case 'gold':
            state.gold += drop.amount;
            sounds.gold();
            break;
        case 'heal':
            healWithText(drop.amount, 'elite drop');
            break;
        case 'item':
            sounds.item();
            collectItem(drop.item);
            break;
    }
}
/** Puts an item on if its slot is empty; otherwise the player is asked which one to keep. */
function collectItem(item) {
    if (state.items[item.slot]) {
        state.pendingItems.push(item);
        return;
    }
    equipItem(item);
    logEvent('item', { ...summarizeItem(item), action: 'auto' });
    showMessage(item.name, describeEffect(item));
}
/** Wears an item. Extra maximum health also counts as health gained. */
export function equipItem(item) {
    const { hero } = state;
    const previousMaxHealth = state.totals.maxHealth;
    state.items[item.slot] = item;
    recalculateTotals();
    const { maxHealth } = state.totals;
    hero.health = Math.min(maxHealth, hero.health + Math.max(0, maxHealth - previousMaxHealth));
    updateLoadoutBar();
}
/** Lets drops slide to a stop, and pulls in those near the player. */
export function updateDrops(deltaSeconds) {
    for (const drop of state.drops) {
        drop.age += deltaSeconds;
        const distance = hypot(state.hero.x - drop.x, state.hero.y - drop.y) || 1;
        const isNear = drop.isPulled || distance < TUNING.pickupRadius;
        if (drop.age > PICKUP_DELAY && isNear) {
            pullDrop(drop, distance, deltaSeconds);
        }
        else {
            slideDrop(drop, deltaSeconds);
        }
    }
    state.drops = state.drops.filter((drop) => !drop.isCollected);
}
function pullDrop(drop, distance, deltaSeconds) {
    const { hero } = state;
    drop.isPulled = true;
    const speed = 300 + drop.age * 160;
    drop.x += ((hero.x - drop.x) / distance) * speed * deltaSeconds;
    drop.y += ((hero.y - drop.y) / distance) * speed * deltaSeconds;
    if (distance < 20 + speed * deltaSeconds) {
        drop.isCollected = true;
        collectDrop(drop);
    }
}
function slideDrop(drop, deltaSeconds) {
    drop.x += drop.velocityX * deltaSeconds;
    drop.y += drop.velocityY * deltaSeconds;
    drop.velocityX *= 0.9;
    drop.velocityY *= 0.9;
    keepOnGround(drop, 8);
}
