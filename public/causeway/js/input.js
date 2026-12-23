import { canvas, getElement } from "./core/dom.js";
import { toggleMute, wakeAudio } from "./core/sound.js";
import { hypot } from "./core/utils.js";
import { toScreen } from "./draw/view.js";
import { startDodge } from "./game/dodge.js";
import { input, state } from "./game/state.js";
import { chooseAction, dialogElement } from "./ui/dialog.js";
import { openPauseScreen } from "./ui/pause.js";
const KEY_DIRECTIONS = {
    w: [0, -1],
    arrowup: [0, -1],
    s: [0, 1],
    arrowdown: [0, 1],
    a: [-1, 0],
    arrowleft: [-1, 0],
    d: [1, 0],
    arrowright: [1, 0],
};
/** A pull with the mouse or a finger has to be this many pixels long to count. */
const MIN_PULL = 10;
const heldKeys = new Set();
export let pointerStick = null;
/** Forgets everything that is held down, so nothing keeps moving when a dialog closes. */
export function clearInput() {
    heldKeys.clear();
    pointerStick = null;
    input.x = 0;
    input.y = 0;
}
function pauseIfPlaying() {
    if (!state.dialogActions && !state.isOver) {
        openPauseScreen();
    }
}
function dodgeNow() {
    readInput();
    startDodge();
}
// ---------- keyboard ----------
function handleKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) {
        return; // leave the browser's own shortcuts alone
    }
    wakeAudio();
    const key = event.key.toLowerCase();
    if (KEY_DIRECTIONS[key]) {
        heldKeys.add(key);
        event.preventDefault();
    }
    if (key === ' ' && !state.dialogActions) {
        event.preventDefault();
        if (!event.repeat) {
            dodgeNow();
        }
        return;
    }
    if (event.repeat) {
        return;
    }
    if (key === 'm') {
        toggleMute();
    }
    else if (state.dialogActions) {
        handleDialogKey(event, key);
    }
    else if (key === 'p' || key === 'escape') {
        pauseIfPlaying();
    }
}
function handleDialogKey(event, key) {
    const isConfirming = key === 'enter' || key === ' ';
    if (isConfirming && !dialogElement.contains(document.activeElement)) {
        event.preventDefault();
        chooseAction('g');
    }
    else {
        chooseAction(key === 'escape' ? 'p' : key);
    }
}
// ---------- mouse and touch ----------
function handlePointerDown(event) {
    wakeAudio();
    canvas.setPointerCapture(event.pointerId);
    pointerStick = {
        pointerId: event.pointerId,
        isTouch: event.pointerType !== 'mouse',
        startX: event.clientX,
        startY: event.clientY,
        x: event.clientX,
        y: event.clientY,
    };
}
function handlePointerMove(event) {
    if (pointerStick?.pointerId === event.pointerId) {
        pointerStick.x = event.clientX;
        pointerStick.y = event.clientY;
    }
}
function releasePointer() {
    pointerStick = null;
}
/** Starts listening. Called once, when the page has loaded. */
export function bindInput() {
    addEventListener('keydown', handleKeyDown);
    addEventListener('keyup', (event) => heldKeys.delete(event.key.toLowerCase()));
    addEventListener('blur', () => {
        heldKeys.clear();
        releasePointer();
    });
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', releasePointer);
    canvas.addEventListener('pointercancel', releasePointer);
    dialogElement.addEventListener('pointerdown', wakeAudio);
    getElement('#dodge-button').addEventListener('pointerdown', (event) => {
        event.preventDefault();
        wakeAudio();
        dodgeNow();
    });
    const pauseButton = getElement('#pause-button');
    pauseButton.addEventListener('click', () => {
        pauseButton.blur();
        pauseIfPlaying();
    });
}
/** The pull of the mouse or finger. A mouse pulls from the player, and a finger from its start. */
function readPointer(stick) {
    const [originX, originY] = stick.isTouch
        ? [stick.startX, stick.startY]
        : toScreen(state.hero.x, state.hero.y);
    const x = stick.x - originX;
    const y = stick.y - originY;
    return hypot(x, y) < MIN_PULL ? [0, 0] : [x, y];
}
/** Works out the direction the player is pressing. Held keys go before the mouse. */
export function readInput() {
    let x = 0;
    let y = 0;
    for (const key of heldKeys) {
        const [keyX, keyY] = KEY_DIRECTIONS[key];
        x += keyX;
        y += keyY;
    }
    if (x === 0 && y === 0 && pointerStick) {
        [x, y] = readPointer(pointerStick);
    }
    input.x = x;
    input.y = y;
}
