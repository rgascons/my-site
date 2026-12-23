import { entriesOf, keysOf } from "../core/utils.js";
import { CLASSES } from "../data/classes.js";
import { AFFIXES, ITEM_SLOTS, SPECIAL_EFFECTS } from "../data/items.js";
import { UPGRADES, upgradeRankPrice } from "../data/upgrades.js";
import { state } from "../game/state.js";
import { refreshClassChoice } from "../ui/classes.js";
import { openStartScreen } from "../ui/start.js";
import { openUpgradeScreen } from "../ui/upgrades.js";
import { store } from "./store.js";
const RETRY_MILLISECONDS = 3000;
/** The names upgrades have in stored documents. Never change these: existing saves use them. */
const STORED_UPGRADE_NAMES = {
    damage: 'dmg',
    health: 'hp',
    cooldown: 'cd',
    area: 'area',
    speed: 'spd',
    regeneration: 'regen',
    gold: 'gold',
    xp: 'xp',
    headStart: 'head',
    secondWind: 'wind',
};
/** The names classes have in stored documents. Never change these either. */
const STORED_CLASS_NAMES = {
    lamplighter: 'lamplighter',
    reaper: 'reaper',
    winterling: 'winterling',
    ringer: 'ringer',
    sapper: 'sapper',
    delver: 'delver',
    canary: 'canary',
};
/** The bank of someone who has never played. */
export function createEmptyBank() {
    return { gold: 0, upgrades: {}, unlockedClasses: [], actsBeaten: 0 };
}
export let bank = createEmptyBank();
/** Whether the stored bank has been read. Until then nothing may be bought or saved. */
export let isBankLoaded = false;
/** Whether the last attempt to save failed. */
export let hasBankSaveFailed = false;
let isSaving = false;
let shouldSaveAgain = false;
/** Replaces the bank on this page without saving it. For tests and bots. */
export function replaceBank(newBank) {
    bank = newBank;
}
/** The price of the next rank of an upgrade. */
export function nextRankPrice(id) {
    return upgradeRankPrice(id, (bank.upgrades[id] ?? 0) + 1);
}
/** Whether gold may be spent: not before the stored bank has been read. */
export function canSpendGold() {
    return !store || isBankLoaded;
}
/** Whether the player could buy the next rank of an upgrade right now. */
export function canBuyUpgrade(id) {
    const hasRanksLeft = (bank.upgrades[id] ?? 0) < UPGRADES[id].maxRank;
    return canSpendGold() && hasRanksLeft && bank.gold >= nextRankPrice(id);
}
/** Whether there is anything at all the player could buy right now. */
export function canBuyAnything() {
    return keysOf(UPGRADES).some(canBuyUpgrade) || keysOf(CLASSES).some(canUnlockClass);
}
/**
 * Takes away all gold that was not spent, which happens when a new run begins. Saving it up over
 * many short runs would be as good as one long one otherwise.
 */
export function forfeitGold() {
    bank.gold = 0;
    void saveBank();
}
/** Whether the player may play a class. */
export function isClassUnlocked(id) {
    return CLASSES[id].price === 0 || bank.unlockedClasses.includes(id);
}
/** Whether the player could unlock a class right now. */
export function canUnlockClass(id) {
    const isForSale = isActUnlocked(CLASSES[id].firstAct ?? 1) && !isClassUnlocked(id);
    return canSpendGold() && isForSale && bank.gold >= CLASSES[id].price;
}
/** Buys a class for good. */
export function unlockClass(id) {
    if (!canUnlockClass(id)) {
        return;
    }
    bank.gold -= CLASSES[id].price;
    bank.unlockedClasses.push(id);
    void saveBank();
}
/** Whether the player may play an act: the first, and any after one they have beaten. */
export function isActUnlocked(act) {
    return act <= bank.actsBeaten + 1;
}
/** Notes that the boss of an act was defeated. Returns whether that is new. */
export function recordActWin(act) {
    if (act <= bank.actsBeaten) {
        return false;
    }
    bank.actsBeaten = act;
    void saveBank();
    return true;
}
function toNumber(value) {
    return Number(value) || 0;
}
/** Checks a stored item, so that a damaged one is left out instead of breaking a run. */
function readStoredItem(stored) {
    const { slot, effect, strength, name, isRare, bonuses = {} } = stored ?? {};
    const isKnown = slot && slot in ITEM_SLOTS && effect && effect in SPECIAL_EFFECTS;
    if (!isKnown || typeof strength !== 'number' || typeof name !== 'string') {
        return undefined;
    }
    const knownBonuses = entriesOf(bonuses).filter(([id, amount]) => id in AFFIXES && typeof amount === 'number');
    return {
        slot,
        effect,
        strength,
        name,
        isRare: Boolean(isRare),
        bonuses: Object.fromEntries(knownBonuses),
    };
}
/** Adds what is stored to anything already earned on this page. */
function mergeStoredBank(stored, payment) {
    bank.gold += toNumber(stored.gold);
    for (const id of keysOf(UPGRADES)) {
        const storedRank = toNumber(stored.up?.[STORED_UPGRADE_NAMES[id]]);
        const rank = Math.max(bank.upgrades[id] ?? 0, Math.min(UPGRADES[id].maxRank, storedRank));
        if (rank > 0) {
            bank.upgrades[id] = rank;
        }
    }
    for (const id of keysOf(CLASSES)) {
        if (stored.classes?.includes(STORED_CLASS_NAMES[id]) && !isClassUnlocked(id)) {
            bank.unlockedClasses.push(id);
        }
    }
    bank.actsBeaten = Math.max(bank.actsBeaten, toNumber(stored.acts));
    bank.keptItem ??= readStoredItem(stored.kept);
    bank.lastPaymentId = String(stored.got ?? '');
    if (payment.id && payment.id !== bank.lastPaymentId) {
        bank.gold += toNumber(payment.gold);
        bank.lastPaymentId = String(payment.id);
    }
}
function toStoredBank() {
    const ranks = {};
    for (const id of keysOf(bank.upgrades)) {
        ranks[STORED_UPGRADE_NAMES[id]] = bank.upgrades[id];
    }
    return {
        gold: bank.gold,
        up: ranks,
        classes: bank.unlockedClasses.map((id) => STORED_CLASS_NAMES[id]),
        acts: bank.actsBeaten,
        ...(bank.keptItem && { kept: bank.keptItem }),
        got: bank.lastPaymentId ?? '',
        at: Date.now(),
    };
}
/** Shows the loaded gold if a screen that mentions it is already open. */
function refreshOpenScreen() {
    if (state.openScreen === 'start') {
        openStartScreen();
    }
    else if (state.openScreen === 'upgrades') {
        openUpgradeScreen();
    }
    else if (state.openScreen === 'classes') {
        refreshClassChoice();
    }
}
/** Reads the stored bank, and keeps trying until that succeeds. */
export async function loadBank() {
    if (!store) {
        refreshOpenScreen(); // it has to say that nothing will be saved
        return;
    }
    if (isBankLoaded) {
        return;
    }
    try {
        const storedBank = await store.doc('save/bank').get();
        const storedPayment = await store.doc('save/owed').get();
        const stored = (storedBank.exists ? storedBank.data() : {});
        mergeStoredBank(stored, (storedPayment.exists ? storedPayment.data() : {}));
        isBankLoaded = true;
        if (!storedBank.exists || bank.gold !== stored.gold) {
            void saveBank();
        }
        refreshOpenScreen();
    }
    catch {
        setTimeout(loadBank, RETRY_MILLISECONDS);
    }
}
/** Saves the bank. A save asked for while another is running happens right after it. */
export async function saveBank() {
    if (!store || !isBankLoaded) {
        return;
    }
    if (isSaving) {
        shouldSaveAgain = true;
        return;
    }
    isSaving = true;
    try {
        await store.doc('save/bank').set(toStoredBank());
        hasBankSaveFailed = false;
    }
    catch {
        hasBankSaveFailed = true;
    }
    isSaving = false;
    if (shouldSaveAgain) {
        shouldSaveAgain = false;
        await saveBank();
    }
}
