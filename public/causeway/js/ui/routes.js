import { keysOf, random } from "../core/utils.js";
import { mapIndexOf } from "../data/acts.js";
import { BOONS, CONFLICTING_BOONS, CURSES } from "../data/routes.js";
import { TILESETS } from "../data/tiles.js";
import { floorPatternOf } from "../draw/tiles.js";
import { enterStage } from "../game/run.js";
import { currentAct, state } from "../game/state.js";
import { logEvent, secondsSince } from "../save/log.js";
import { openDialog } from "./dialog.js";
import { joinHtml } from "./html.js";
const ROUTE_COUNT = 3;
/** A copy of the list in random order. */
function shuffle(list) {
    return list
        .map((value) => ({ value, order: random() }))
        .sort((first, second) => first.order - second.order)
        .map(({ value }) => value);
}
/**
 * Different places, new ones first, and never the one just crossed. An act with too few of them
 * offers the same place more than once.
 */
function pickTiles() {
    const lastTile = state.visitedTiles.at(-1);
    const { tiles } = currentAct();
    const otherTiles = tiles.filter((id) => id !== lastTile);
    const candidates = otherTiles.length > 0 ? otherTiles : tiles;
    const newTiles = candidates.filter((id) => !state.visitedTiles.includes(id));
    const knownTiles = candidates.filter((id) => state.visitedTiles.includes(id));
    const sorted = [...shuffle(newTiles), ...shuffle(knownTiles)];
    return Array.from({ length: ROUTE_COUNT }, (_, index) => sorted[index % sorted.length]);
}
/** Every route has its own curse and boon, and no boon simply cancels its curse. */
function generateRoutes() {
    const tiles = pickTiles();
    const curses = shuffle(keysOf(CURSES));
    const boons = shuffle(keysOf(BOONS));
    return tiles.map((tile) => {
        const curse = curses.pop();
        const conflicts = CONFLICTING_BOONS[curse] ?? [];
        const boonIndex = boons.findIndex((boon) => !conflicts.includes(boon));
        const [boon] = boons.splice(boonIndex, 1);
        return { tile, curse, boon };
    });
}
function routeCardHtml({ tile, curse, boon }, key) {
    const tileset = TILESETS[tile];
    floorPatternOf(tileset); // painting the floor also makes its preview picture
    const background = tileset.previewUrl
        ? `url(${tileset.previewUrl}) 0 0/84px`
        : tileset.groutColor;
    return `
    <button class="card route" data-action="${key}">
      <i style="background:${background};border-color:${tileset.waterColors[0]}"></i>
      <strong>${tileset.name}</strong>
      <span>${tileset.description}</span>
      <div class="curse"><b>${CURSES[curse].name}</b><br>${CURSES[curse].description}</div>
      <div class="boon"><b>${BOONS[boon].name}</b><br>${BOONS[boon].description}</div>
    </button>`;
}
/** Offers three routes to the given stage, and enters it by the one that is chosen. */
export function openRouteChoice(stage) {
    const routes = generateRoutes();
    const openedAt = performance.now();
    const mapNumber = mapIndexOf(currentAct(), stage) + 1;
    const actions = {};
    routes.forEach((route, index) => {
        actions[index + 1] = () => {
            logEvent('route', {
                to: mapNumber,
                picked: route,
                offered: routes,
                secondsToChoose: secondsSince(openedAt),
            });
            enterStage(stage, route);
        };
    });
    openDialog(`<h2>Choose the way to map ${mapNumber}</h2>
    <div class="cards">${joinHtml(routes, (route, index) => routeCardHtml(route, index + 1))}</div>
    <p>
      The curse and the boon last for that map only. You have ${Math.ceil(state.hero.health)} of
      ${state.totals.maxHealth} health. Pick one, or press 1, 2 or 3
    </p>`, actions);
    state.routeOffers = routes;
}
