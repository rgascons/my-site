/** Starts the game and runs its loop. */
import { getElement } from "./core/dom.js";
import { BOSS } from "./data/boss.js";
import { draw } from "./draw/draw.js";
import { camera, resizeCanvas } from "./draw/view.js";
import { toGameSeconds, updateEffects } from "./game/effects.js";
import { startRun } from "./game/run.js";
import { state } from "./game/state.js";
import { TICK_SECONDS, updateGame } from "./game/update.js";
import { bindInput, readInput } from "./input.js";
import { loadBank } from "./save/bank.js";
import { saveRun } from "./save/log.js";
import { connectStore } from "./save/store.js";
import { showPageWithFonts } from "./ui/fonts.js";
import { updateHud } from "./ui/hud.js";
import { openPauseScreen } from "./ui/pause.js";
import { openStartScreen } from "./ui/start.js";
/** After a longer pause than this, the game slows down instead of catching up. */
const MAX_FRAME_SECONDS = 0.1;
const SECONDS_BETWEEN_HUD_UPDATES = 0.1;
/** How quickly the camera follows the player. */
const CAMERA_SPEED = 9;
let previousFrameTime = 0;
let secondsToSimulate = 0;
let hudCooldown = 0;
function followHero(deltaSeconds) {
    const share = 1 - Math.exp(-deltaSeconds * CAMERA_SPEED);
    camera.x += (state.hero.x - camera.x) * share;
    camera.y += (state.hero.y - camera.y) * share;
}
/** The game moves in ticks of a fixed length, so it plays the same on slow and fast screens. */
function runFrame(now) {
    const realSeconds = Math.min(MAX_FRAME_SECONDS, (now - previousFrameTime) / 1000);
    const deltaSeconds = toGameSeconds(realSeconds);
    previousFrameTime = now;
    readInput();
    secondsToSimulate += deltaSeconds;
    while (secondsToSimulate >= TICK_SECONDS) {
        updateGame(TICK_SECONDS);
        secondsToSimulate -= TICK_SECONDS;
    }
    updateEffects(deltaSeconds);
    followHero(deltaSeconds);
    draw(now);
    hudCooldown -= realSeconds;
    if (hudCooldown < 0) {
        hudCooldown = SECONDS_BETWEEN_HUD_UPDATES;
        updateHud();
    }
    requestAnimationFrame(runFrame);
}
/** Saves and pauses when the player looks at another tab. */
function handleVisibilityChange() {
    const hasStarted = state.time > 0;
    if (!document.hidden || state.isOver || !hasStarted) {
        return;
    }
    void saveRun();
    if (!state.dialogActions) {
        openPauseScreen();
    }
}
getElement('#boss-bar b').textContent = BOSS.name;
document.addEventListener('visibilitychange', handleVisibilityChange);
addEventListener('resize', resizeCanvas);
bindInput();
resizeCanvas();
startRun();
openStartScreen();
updateHud();
void showPageWithFonts();
void connectStore(loadBank);
requestAnimationFrame((now) => {
    previousFrameTime = now;
    runFrame(now);
});
