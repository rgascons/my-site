/** The page: looking up elements, and the canvas the game is drawn on. */
/** Finds an element that index.html is known to contain. */
export function getElement(selector) {
    return document.querySelector(selector);
}
/** The canvas the whole game is drawn on. */
export const canvas = getElement('#game-canvas');
export const context = canvas.getContext('2d');
