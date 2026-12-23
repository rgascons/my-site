/** Draws one frame, from the ground up. */
import { context } from "../core/dom.js";
import { hypot, randomBetween, TAU } from "../core/utils.js";
import { TILESETS } from "../data/tiles.js";
import { SECOND_WIND_SECONDS } from "../game/effects.js";
import { state } from "../game/state.js";
import { pointerStick } from "../input.js";
import { drawActors } from "./actors.js";
import { drawAir, drawNight } from "./air.js";
import { drawGround } from "./ground.js";
import { drawLabels } from "./labels.js";
import { fillCircle } from "./shapes.js";
import { camera, useScreenTransform, viewHeight, viewWidth } from "./view.js";
const STICK_RADIUS = 44;
/** The edges of the screen turn red below this share of health. */
const LOW_HEALTH = 0.3;
function drawBackground() {
    const [topColor, bottomColor] = TILESETS[state.route.tile].waterColors;
    const gradient = context.createLinearGradient(0, 0, 0, viewHeight);
    gradient.addColorStop(0, topColor);
    gradient.addColorStop(1, bottomColor);
    context.fillStyle = gradient;
    context.fillRect(0, 0, viewWidth, viewHeight);
}
/** Colors the screen from its edges inwards. */
function drawVignette(color, opacity) {
    const x = viewWidth / 2;
    const y = viewHeight / 2;
    const innerRadius = Math.min(viewWidth, viewHeight) * 0.35;
    const outerRadius = Math.max(viewWidth, viewHeight) * 0.65;
    const gradient = context.createRadialGradient(x, y, innerRadius, x, y, outerRadius);
    gradient.addColorStop(0, `${color}00`);
    gradient.addColorStop(1, color);
    context.globalAlpha = opacity;
    context.fillStyle = gradient;
    context.fillRect(0, 0, viewWidth, viewHeight);
    context.globalAlpha = 1;
}
function drawLowHealthWarning() {
    if (state.hero.health < state.totals.maxHealth * LOW_HEALTH && !state.isOver) {
        drawVignette('#c02010', 0.67);
    }
}
/** A golden glow that fades while the game picks up speed again after a second wind. */
function drawSecondWindGlow() {
    if (state.slowMotionSeconds > 0) {
        drawVignette('#ffc02e', Math.min(1, state.slowMotionSeconds / SECOND_WIND_SECONDS));
    }
}
/** On touch screens, shows where the finger went down and which way it pulls. */
function drawTouchStick() {
    if (!pointerStick?.isTouch) {
        return;
    }
    const { startX, startY, x, y } = pointerStick;
    const length = hypot(x - startX, y - startY) || 1;
    const pull = Math.min(length, STICK_RADIUS);
    context.globalAlpha = 0.4;
    context.strokeStyle = '#fff';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(startX, startY, STICK_RADIUS, 0, TAU);
    context.stroke();
    const knobX = startX + ((x - startX) / length) * pull;
    const knobY = startY + ((y - startY) / length) * pull;
    fillCircle(knobX, knobY, 20, '#fff');
    context.globalAlpha = 1;
}
/** Draws the current state. `now` is in milliseconds, and drives small animations. */
export function draw(now) {
    useScreenTransform();
    context.globalAlpha = 1;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    drawBackground();
    // the shake moves the camera for this frame only
    const cameraX = camera.x;
    if (state.screenShake > 0 && !state.dialogActions) {
        camera.x += randomBetween(-state.screenShake, state.screenShake) * 0.6;
    }
    drawGround(now);
    drawActors(now);
    drawAir(now);
    drawNight();
    drawLabels();
    drawLowHealthWarning();
    drawSecondWindGlow();
    drawTouchStick();
    camera.x = cameraX;
}
