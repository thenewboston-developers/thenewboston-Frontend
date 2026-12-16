// These public URLs can change independently of saved matches, analytics and signed wager receipts.
const gameSlugs = new Map([
  ['battleship', 'shoal-survey'],
  ['let_it_ride', 'lantern-five'],
  ['plinko', 'lumen-switchback'],
]);

const gameIds = new Map(Array.from(gameSlugs, ([id, slug]) => [slug, id]));

export const getGameId = (slug: string) => gameIds.get(slug) ?? slug.replace(/-/g, '_');
export const getGameSlug = (id: string) => gameSlugs.get(id) ?? id.replace(/_/g, '-');
