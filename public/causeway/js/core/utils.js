/** Small maths and random helpers used everywhere. */
/** A full turn, in radians. */
export const TAU = Math.PI * 2;
/** How the isometric view squashes the ground: horizontal and vertical scale on screen. */
export const ISO_SCALE_X = 0.7071;
export const ISO_SCALE_Y = 0.35355;
/** The length of a vector. */
export const hypot = Math.hypot;
/** A number from 0 up to 1. Looks up Math.random on every call, so tests can replace it. */
export function random() {
    return Math.random();
}
/** A random number from `min` up to `max`. */
export function randomBetween(min, max) {
    return min + random() * (max - min);
}
/** A random entry of a list, which stays as it is. */
export function pickRandom(items) {
    return items[Math.floor(random() * items.length)];
}
/** Removes a random entry from the list and returns it. */
export function takeRandom(items) {
    return items.splice(Math.floor(random() * items.length), 1)[0];
}
/** The number closest to `value` that is within the limits. */
export function clamp(value, min, max) {
    if (value < min) {
        return min;
    }
    return value > max ? max : value;
}
/** The signed angle from the second direction to the first, between -PI and PI. */
export function angleDifference(first, second) {
    return Math.atan2(Math.sin(first - second), Math.cos(first - second));
}
/** Object.keys, but keeping the exact type of the keys. */
export function keysOf(object) {
    return Object.keys(object);
}
/** Object.entries, but keeping the exact type of the keys. */
export function entriesOf(object) {
    return Object.entries(object);
}
/** Makes the first letter a capital. */
export function capitalize(text) {
    return text[0].toUpperCase() + text.slice(1);
}
/** Seconds as minutes and seconds, such as 4:07. */
export function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}
