import { sounds } from "../core/sound.js";
import { keysOf, random, takeRandom } from "../core/utils.js";
import { EVOLUTIONS } from "../data/evolutions.js";
import { MAX_POWER_RANK, POWERS } from "../data/powers.js";
import { STATS } from "../data/stats.js";
import { evolve, readyEvolutions } from "../game/evolutions.js";
import { healingMultiplier, healWithText } from "../game/healing.js";
import { startingPickCount } from "../game/run.js";
import { state } from "../game/state.js";
import { recalculateTotals } from "../game/totals.js";
import { logEvent, secondsSince } from "../save/log.js";
import { TUNING } from "../tuning.js";
import { openDialog } from "./dialog.js";
import { joinHtml, powerCardContentHtml } from "./html.js";
import { updateLoadoutBar } from "./hud.js";
const CHOICE_COUNT = 3;
/** At most this many of the choices are evolutions, so there is always an ordinary power too. */
const MAX_EVOLUTION_CHOICES = 2;
const HEAL_KEY = '4';
/** What a level-up gives when every power is already at its highest rank. */
const HEAL_WHEN_MAXED = 20;
/** Opens the choice for the oldest level-up still waiting. */
export function openLevelUp() {
    state.pendingLevelUps--;
    sounds.level();
    const level = state.level - state.pendingLevelUps;
    if (level % 2 === 0) {
        openPowerChoice(level);
    }
    else {
        openStatChoice(level);
    }
}
/** Opens the choice of a power to begin the run with. */
export function openStartingPick() {
    sounds.level();
    openPowerChoice(state.level, true);
}
// ---------- stats ----------
function pickStatChoices() {
    const available = keysOf(STATS).filter((id) => !STATS[id].isRare);
    const choices = Array.from({ length: CHOICE_COUNT }, () => takeRandom(available));
    if (state.totals.maxDodges < TUNING.maxDodges && random() < TUNING.secondDodgeChance) {
        choices[Math.floor(random() * CHOICE_COUNT)] = 'dodge';
    }
    return choices;
}
function takeStat(id) {
    const previousMaxHealth = state.totals.maxHealth;
    state.stats[id] = (state.stats[id] ?? 0) + 1;
    recalculateTotals();
    state.hero.health += state.totals.maxHealth - previousMaxHealth;
}
function statCaption(id) {
    if (STATS[id].isRare) {
        return 'Rare';
    }
    const count = state.stats[id];
    if (!count) {
        return '';
    }
    return `Taken ${count} ${count > 1 ? 'times' : 'time'}`;
}
function statCardHtml(id, key) {
    const { name, description, isRare } = STATS[id];
    return `
    <button class="card ${isRare ? 'yellow' : ''}" data-action="${key}">
      <strong>${name}</strong>
      <div>${description}</div>
      <span>${statCaption(id)}</span>
    </button>`;
}
function openStatChoice(level) {
    const openedAt = performance.now();
    const choices = pickStatChoices();
    const actions = {};
    choices.forEach((id, index) => {
        actions[index + 1] = () => {
            takeStat(id);
            logEvent('stat', {
                level,
                offered: choices,
                picked: id,
                secondsToChoose: secondsSince(openedAt),
            });
        };
    });
    openDialog(`<h2>Level ${level}</h2>
    <div class="cards stat-cards">
      ${joinHtml(choices, (id, index) => statCardHtml(id, index + 1))}
    </div>
    <p>Pick a stat, or press 1, 2 or 3</p>`, actions);
    state.choices = choices;
}
/** A power that is ready to evolve always takes one of the places. */
function pickPowerChoices(isStartingPick) {
    const evolutions = isStartingPick ? [] : readyEvolutions().slice(0, MAX_EVOLUTION_CHOICES);
    const available = keysOf(POWERS).filter((id) => (state.powers[id] ?? 0) < MAX_POWER_RANK);
    const powers = [];
    while (evolutions.length + powers.length < CHOICE_COUNT && available.length > 0) {
        powers.push(takeRandom(available));
    }
    return { evolutions, powers };
}
function evolutionCardHtml(id, key) {
    return `
    <button class="card evolution" data-action="${key}">
      ${POWERS[id].icon}
      <strong>${EVOLUTIONS[id].name}</strong>
      <span>Evolved from ${POWERS[id].name}</span>
      <div>${EVOLUTIONS[id].description}</div>
    </button>`;
}
function powerCardHtml(id, key) {
    return `<button class="card" data-action="${key}">${powerCardContentHtml(id)}</button>`;
}
function healCardHtml(healAmount) {
    const shownAmount = Math.round(healAmount * healingMultiplier());
    return `
    <button class="card heal" data-action="${HEAL_KEY}">
      <strong>Heal ${shownAmount} health instead</strong>
      <span>
        You are at ${Math.ceil(state.hero.health)} of ${state.totals.maxHealth}.
        You give up this power for good.
      </span>
    </button>`;
}
/** Numbers the choices if there are several, so that a second one does not look like a mistake. */
function startingPickTitle() {
    const count = startingPickCount();
    const number = count - state.startingPicks;
    const progress = count > 1 ? ` (${number} of ${count})` : '';
    return `Choose a power to start with${progress}`;
}
function openPowerChoice(level, isStartingPick = false) {
    const openedAt = performance.now();
    const { evolutions, powers } = pickPowerChoices(isStartingPick);
    const choices = [...evolutions.map((id) => `evolution:${id}`), ...powers];
    if (choices.length === 0) {
        state.hero.health = Math.min(state.totals.maxHealth, state.hero.health + HEAL_WHEN_MAXED);
        return;
    }
    const actions = {};
    evolutions.forEach((id, index) => {
        actions[index + 1] = () => {
            evolve(id);
            logEvent('evolve', {
                level,
                offered: choices,
                picked: id,
                secondsToChoose: secondsSince(openedAt),
            });
            updateLoadoutBar();
        };
    });
    const firstPowerKey = evolutions.length + 1;
    powers.forEach((id, index) => {
        actions[firstPowerKey + index] = () => {
            const rank = (state.powers[id] ?? 0) + 1;
            state.powers[id] = rank;
            logEvent('pick', {
                level,
                offered: choices,
                picked: id,
                rank,
                secondsToChoose: secondsSince(openedAt),
            });
            updateLoadoutBar();
        };
    });
    const { hero, totals } = state;
    const canHeal = !isStartingPick && hero.health < totals.maxHealth * TUNING.healOfferBelow;
    const healAmount = Math.round(totals.maxHealth * TUNING.healOfferShare);
    if (canHeal) {
        actions[HEAL_KEY] = () => {
            logEvent('rest', { level, health: Math.round(hero.health), offered: choices });
            healWithText(healAmount, 'rest');
        };
    }
    openDialog(`<h2>${isStartingPick ? startingPickTitle() : `Level ${level}`}</h2>
    <div class="cards">
      ${joinHtml(evolutions, (id, index) => evolutionCardHtml(id, index + 1))}
      ${joinHtml(powers, (id, index) => powerCardHtml(id, firstPowerKey + index))}
    </div>
    ${canHeal ? healCardHtml(healAmount) : ''}
    <p>Click one, or press ${canHeal ? '1 to 4' : '1, 2 or 3'}</p>`, actions);
    state.choices = choices;
}
