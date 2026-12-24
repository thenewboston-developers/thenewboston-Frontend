// These public URLs can change independently of saved matches, analytics and signed wager receipts.
const gameSlugs = new Map([
  ['battleship', 'shoal-survey'],
  ['let_it_ride', 'lantern-five'],
  ['plinko', 'lumen-switchback'],
]);

const gameIds = new Map(Array.from(gameSlugs, ([id, slug]) => [slug, id]));

export const getGameId = (slug: string) => gameIds.get(slug) ?? slug.replace(/-/g, '_');
export const getGameSlug = (id: string) => gameSlugs.get(id) ?? id.replace(/_/g, '-');

// Connect Five invitations become matches only when accepted. Poker keeps its table address between hands.
export const getMatchPath = (game: string, id: number | string, pending: boolean) => {
  if (game === 'hearthfront') return '/hearthfront#battle';
  const slug = getGameSlug(game);
  if (game === 'texas_holdem') return `/${slug}/table/${id}`;
  if (game === 'connect_five' && pending) return `/${slug}/challenges/${id}`;
  return `/${slug}/matches/${id}`;
};
