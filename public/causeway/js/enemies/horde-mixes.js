export const HORDE_MIXES = {
    drowned: {
        pickWaiting: (roll, isLate) => {
            if (isLate && roll < 0.16) {
                return 'brute';
            }
            return roll < 0.42 ? 'runner' : 'grunt';
        },
        pickAmbush: (roll, isLate) => {
            if (isLate && roll < 0.12) {
                return 'brute';
            }
            if (isLate && roll > 0.9) {
                return 'acolyte';
            }
            return roll < 0.42 ? 'runner' : 'grunt';
        },
        companions: [['acolyte', 0.35]],
        blueElites: (isLate) => (isLate ? ['grunt', 'runner', 'acolyte'] : ['grunt', 'runner']),
    },
    miners: {
        pickWaiting: (roll, isLate) => {
            if (!isLate) {
                return pickByShare(roll, [
                    ['digger', 0.25],
                    ['powderCarrier', 0.2],
                    ['runner', 0.15],
                ]);
            }
            return pickByShare(roll, [
                ['shieldbearer', 0.22],
                ['digger', 0.18],
                ['powderCarrier', 0.18],
                ['runner', 0.12],
                ['brute', 0.06],
            ]);
        },
        pickAmbush: (roll, isLate) => {
            if (!isLate) {
                return pickByShare(roll, [
                    ['digger', 0.2],
                    ['runner', 0.2],
                ]);
            }
            return pickByShare(roll, [
                ['digger', 0.22],
                ['powderCarrier', 0.12],
                ['shieldbearer', 0.06],
                ['brute', 0.05],
                ['runner', 0.15],
            ]);
        },
        companions: [
            ['lampkeeper', 0.35],
            ['acolyte', 0.12],
        ],
        blueElites: (isLate) => (isLate ? ['grunt', 'digger', 'shieldbearer'] : ['grunt', 'digger']),
    },
};
/** The kind whose share the roll falls into, or a grunt if it falls into none. */
function pickByShare(roll, shares) {
    let limit = 0;
    for (const [kind, share] of shares) {
        limit += share;
        if (roll < limit) {
            return kind;
        }
    }
    return 'grunt';
}
