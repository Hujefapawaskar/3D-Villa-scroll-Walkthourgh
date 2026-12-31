/** The page-transition veil. The component registers; navigation calls it. */
let veil = null;
export const setVeil = (api) => (veil = api);
export const coverPage = () => veil?.cover() ?? Promise.resolve();
/** Without the movement, for a page that is changing already. */
export const shutPage = () => veil?.shut();
export const revealPage = () => veil?.reveal() ?? Promise.resolve();
