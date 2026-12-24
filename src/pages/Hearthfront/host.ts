/** The shared site scrolls its main panel, rather than document.body. */
export const gameScrollElement = (): HTMLElement => document.getElementById('main-scrollable-area') ?? document.body;
export const scrollGameToTop = () => gameScrollElement().scrollTo({top: 0, left: 0});
