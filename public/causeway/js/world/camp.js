import { sounds } from "../core/sound.js";
import { hypot } from "../core/utils.js";
import { emitParticles } from "../game/effects.js";
import { restoreHealth, showHealingText } from "../game/healing.js";
import { completeStage } from "../game/run.js";
import { state } from "../game/state.js";
import { showMessage } from "../ui/hud.js";
import { openShop } from "../ui/shop.js";
/** How far the player has to step away before a station reacts to them again. */
const LEAVING_DISTANCE = 25;
/** Lets the pool, the store and the exit do their work when the player steps onto them. */
export function updateCamp() {
    const { hero, map } = state;
    for (const station of map.stations ?? []) {
        const distance = hypot(hero.x - station.x, hero.y - station.y);
        if (distance > station.radius + LEAVING_DISTANCE) {
            station.isHeroInside = false;
        }
        if (distance < station.radius && !station.isHeroInside) {
            station.isHeroInside = true;
            if (station.kind === 'shop') {
                openShop();
                return;
            }
            drinkFromPool(station);
        }
    }
    if (isHeroAtExit()) {
        completeStage();
    }
}
/** Whether the player stands on the way out of the current map. */
export function isHeroAtExit() {
    const { hero, map } = state;
    const [exitX, exitY] = map.exit;
    return hypot(hero.x - exitX, hero.y - exitY) < 60;
}
function drinkFromPool(pool) {
    const { hero, totals } = state;
    if (pool.isUsed) {
        return;
    }
    if (hero.health >= totals.maxHealth - 0.5) {
        showMessage('You are already at full health');
        return;
    }
    pool.isUsed = true;
    showHealingText(totals.maxHealth - hero.health, 1);
    restoreHealth(Infinity, 'pool');
    emitParticles(hero.x, hero.y, '#9be8ff', 18);
    sounds.item();
    showMessage('The pool runs dry');
}
