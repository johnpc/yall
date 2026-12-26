/** How many times a day one host may call the muse, both tools together. */
export const MUSE_DAILY = 50;

/** The one muse error worth showing word for word: the others are the model's problem, not the host's. */
export const MUSE_RESTING = `The muse has made ${MUSE_DAILY} things for you today. Try again tomorrow.`;
