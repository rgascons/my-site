/** The rank a power needs before it can evolve. */
export const EVOLUTION_RANK = 5;
/** Powers only evolve once the boss of this act has been defeated. */
export const EVOLUTION_UNLOCK_ACT = 1;
export const EVOLUTIONS = {
    bells: {
        partner: 'chain',
        name: 'Storm bells',
        description: 'Every bell that lands sends lightning out to everything around it.',
    },
    scythes: {
        partner: 'smoke',
        name: "Reaper's wheel",
        description: 'Your scythes grow huge, and monsters are dragged into your smoke.',
    },
    bolt: {
        partner: 'burningWake',
        name: 'Comets',
        description: 'Your bolts leave burning ground everywhere they fly.',
    },
    frost: {
        partner: 'bolt',
        name: 'Glass winter',
        description: 'Your pulse freezes monsters solid. Slowed ones shatter into ice shards when they die.',
    },
};
