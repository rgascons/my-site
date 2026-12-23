export const ACTS = [{ mapCount: 4, mapsBeforeCamp: 3 }];
/** The act being played, counting from 1. There is only one so far. */
export const CURRENT_ACT = 1;
const { mapCount, mapsBeforeCamp } = ACTS[CURRENT_ACT - 1];
export const MAP_COUNT = mapCount;
export const CAMP_STAGE = mapsBeforeCamp;
/** The camp is a stage too, so this is one more than the index of the last map. */
export const LAST_STAGE = mapCount;
/** The map at a stage, counting from 0 and leaving out the camp. */
export function mapIndexOf(stage) {
    return stage > CAMP_STAGE ? stage - 1 : stage;
}
/** What the player sees, such as "Map 4". */
export function stageName(stage) {
    return stage === CAMP_STAGE ? 'Camp' : `Map ${mapIndexOf(stage) + 1}`;
}
