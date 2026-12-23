import { clamp, hypot } from "../core/utils.js";
/**
 * The point of a line that is closest to (x, y), and how far along the line it is: 0 at the start
 * and 1 at the end.
 */
export function closestPointOnLine(startX, startY, endX, endY, x, y) {
    const dx = endX - startX;
    const dy = endY - startY;
    const lengthSquared = dx * dx + dy * dy;
    const fraction = lengthSquared
        ? clamp(((x - startX) * dx + (y - startY) * dy) / lengthSquared, 0, 1)
        : 0;
    return { x: startX + dx * fraction, y: startY + dy * fraction, fraction };
}
/** The point on a capsule's middle line that is closest to (x, y). */
export function closestPointInCapsule(capsule, x, y) {
    const { startX, startY, endX, endY } = capsule;
    return closestPointOnLine(startX, startY, endX, endY, x, y);
}
/** The distance to the edge of a capsule: negative inside it, positive outside. */
export function distanceToCapsule(capsule, x, y) {
    const point = closestPointInCapsule(capsule, x, y);
    return hypot(x - point.x, y - point.y) - capsule.radius;
}
/** The distance to the edge of all the ground together. */
export function distanceToGround(ground, x, y) {
    let closest = Infinity;
    for (const capsule of ground) {
        closest = Math.min(closest, distanceToCapsule(capsule, x, y));
    }
    return closest;
}
