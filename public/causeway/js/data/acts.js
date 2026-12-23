export const ACTS = [
    {
        name: 'The drowned causeway',
        description: 'Ruins in the water, and the bell ringer who drowned there',
        tiles: ['causeway', 'church', 'foundry', 'salt', 'orchard'],
        monsters: 'drowned',
        mapCount: 4,
        mapsBeforeCamp: 3,
        boss: 'bellringer',
        startProgress: 0,
        lingerWarning: 'The drowned are rising. Move on',
    },
    {
        name: 'The mines',
        description: 'Tunnels under the causeway, where the metal for the bells was dug',
        tiles: ['mine', 'shaft', 'cavern', 'smelter'],
        monsters: 'miners',
        mapCount: 4,
        mapsBeforeCamp: 2,
        boss: 'foreman',
        powerLimit: 5,
        startProgress: 0.2,
        lingerWarning: 'Something stirs in the dark behind you. Move on',
    },
];
/** The stage of an act that is its camp. */
export function campStageOf(act) {
    return act.mapsBeforeCamp;
}
/** The stage of an act's last map. The camp is a stage too, so this is the number of maps. */
export function lastStageOf(act) {
    return act.mapCount;
}
/** The map at a stage, counting from 0 and leaving out the camp. */
export function mapIndexOf(act, stage) {
    return stage > campStageOf(act) ? stage - 1 : stage;
}
/** What the player sees, such as "Map 4". */
export function stageName(act, stage) {
    return stage === campStageOf(act) ? 'Camp' : `Map ${mapIndexOf(act, stage) + 1}`;
}
