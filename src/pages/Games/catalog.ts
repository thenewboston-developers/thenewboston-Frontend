import backgammonThumbnail from 'assets/backgammon-thumbnail.webp';
import blackjackThumbnail from 'assets/blackjack-thumbnail.webp';
import checkersThumbnail from 'assets/checkers-thumbnail.webp';
import chessThumbnail from 'assets/chess-thumbnail.webp';
import cometlineThumbnail from 'assets/cometline-thumbnail.webp';
import connectFiveThumbnail from 'assets/connect-five-classic-thumbnail.webp';
import dotsAndBoxesThumbnail from 'assets/dots-and-boxes-thumbnail.webp';
import hexThumbnail from 'assets/hex-thumbnail.webp';
import lanternFiveThumbnail from 'assets/lantern-five-thumbnail.webp';
import lumenSwitchbackThumbnail from 'assets/lumen-switchback-thumbnail.webp';
import mancalaThumbnail from 'assets/mancala-thumbnail.webp';
import reversiThumbnail from 'assets/reversi-thumbnail.webp';
import rouletteThumbnail from 'assets/roulette-thumbnail.webp';
import shoalSurveyThumbnail from 'assets/shoal-survey-thumbnail.webp';
import slotsThumbnail from 'assets/slots-thumbnail.webp';
import startrailThumbnail from 'assets/startrail-thumbnail.webp';
import texasHoldemThumbnail from 'assets/texas-holdem-thumbnail.webp';
import tribesThumbnail from 'assets/tribes-thumbnail.webp';
import videoPokerThumbnail from 'assets/video-poker-thumbnail.webp';
import {getGameSlug} from 'constants/gameRoutes';
import {GameplayGame} from 'utils/gameplayAnalytics';

export interface CatalogGame {
  // A bright color for this game's own details, readable on the dark page
  accent: string;
  art: string;
  artDescription: string;
  // Covers are 3:2. Hex was drawn larger than the rest.
  artSize: [number, number];
  category: string;
  description: string;
  // The one rule a casino player looks for first
  fact?: string;
  // The name saved matches, analytics and wager receipts use, which the address in the browser may not share
  id: GameplayGame;
  kind: 'adventure' | 'arcade' | 'board' | 'casino' | 'puzzle' | 'tribes';
  name: string;
  path: string;
  // These tables use free chips and have no TNB wagers or payouts
  playChips?: boolean;
  // A casino game a signed-out visitor can try as a free puzzle
  puzzle?: boolean;
  // The dark shade of the cover that the card under it continues
  tint: string;
}

type Entry = Omit<CatalogGame, 'artSize' | 'kind' | 'path'> & Partial<Pick<CatalogGame, 'artSize'>>;

const game = (kind: CatalogGame['kind'], entry: Entry): CatalogGame => ({
  artSize: [900, 600],
  ...entry,
  kind,
  path: kind === 'tribes' ? '/tribes' : `/${getGameSlug(entry.id)}/home`,
});

export const TRIBES = game('tribes', {
  accent: '#8fd694',
  art: tribesThumbnail,
  artDescription:
    'A sunlit stone-and-timber settlement with an open gateway and golden banner overlooking a turquoise river valley',
  category: 'Team strategy tournaments',
  description: 'Gather your people. Build an economy. Choose your allies. Defend your country.',
  id: 'tribes',
  name: 'Tribes',
  tint: '#15301f',
});

export const COMETLINE = game('arcade', {
  accent: '#74dc9f',
  art: cometlineThumbnail,
  artDescription: 'A comet with a bright tail swinging around a glowing star, with a line of green coins leading on',
  artSize: [1200, 800],
  category: 'One-button arcade',
  description: 'Swing around a star. Let go at the right moment. See how far you can fly.',
  id: 'cometline',
  name: 'Cometline',
  tint: '#10163a',
});

export const STARTRAIL = game('puzzle', {
  accent: '#64e8d2',
  art: startrailThumbnail,
  artDescription: 'A glowing turquoise trail collecting golden stars on a floating board, leading to a violet portal',
  artSize: [1536, 1024],
  category: 'Daily route puzzle',
  description: 'Collect the stars. Make every move count. Find your way to the portal.',
  fact: 'Daily + unlimited practice',
  id: 'startrail',
  name: 'Startrail',
  tint: '#092333',
});

export const BOARD_GAMES: CatalogGame[] = [
  {
    accent: '#e8b17a',
    art: connectFiveThumbnail,
    artDescription: 'Black and ivory stones on a honey-wood Connect Five board',
    category: 'Five in a row',
    description: 'Simple rules. Brilliant rivalries. Find your winning line.',
    id: 'connect_five' as const,
    name: 'Connect Five',
    tint: '#2b1a0f',
  },
  {
    accent: '#7ea8ff',
    art: dotsAndBoxesThumbnail,
    artDescription: 'Porcelain pegs and blue and coral rods forming claimed boxes in a playful geometric scene',
    category: 'Pen-and-paper classic',
    description: 'Draw a line. Close a box. Go again. Simple to start, sneaky to master.',
    id: 'dots_and_boxes' as const,
    name: 'Dots and Boxes',
    tint: '#11264d',
  },
  {
    accent: '#ff8d6e',
    art: backgammonThumbnail,
    artDescription: 'A refined teal and brass backgammon board with polished checkers and ivory dice',
    category: 'Dice & strategy',
    description: 'A little luck. A lot of strategy. Race your checkers home.',
    id: 'backgammon' as const,
    name: 'Backgammon',
    tint: '#0b2b29',
  },
  {
    accent: '#a5e07f',
    art: checkersThumbnail,
    artDescription: 'Charcoal and ivory checkers on a classic green and ivory board',
    category: 'Classic board strategy',
    description: 'Plan your jumps. Find your opening. Crown your next king.',
    id: 'checkers' as const,
    name: 'Checkers',
    tint: '#16301c',
  },
  {
    accent: '#3fe0c5',
    art: shoalSurveyThumbnail,
    artDescription: 'Five orange fish swimming over coral and a tiled reef',
    category: 'Ocean exploration',
    description: 'Find five hidden shoals. Every fifth scan counts nearby fish.',
    id: 'battleship' as const,
    name: 'Shoal Survey',
    tint: '#062f2e',
  },
  {
    accent: '#3ddc84',
    art: reversiThumbnail,
    artDescription: 'Black and ivory Reversi disks on a classic green felt board',
    category: 'Classic disk strategy',
    description: 'One move. The whole board turns. Outflank, flip, and take the corners.',
    id: 'reversi' as const,
    name: 'Reversi',
    tint: '#06301a',
  },
  {
    accent: '#ff7386',
    art: hexThumbnail,
    artDescription:
      'Ruby and cobalt glass stones centered on a crisp ivory honeycomb in a sleek close-up Hex composition',
    artSize: [1200, 800] as [number, number],
    category: 'Connection strategy',
    description: 'One chain. Two edges. Block their path while you build yours. No draws, ever.',
    id: 'hex' as const,
    name: 'Hex',
    tint: '#1d2046',
  },
  {
    accent: '#ffa27d',
    art: mancalaThumbnail,
    artDescription: 'A sculptural Mancala board and jewel-colored glass stones in a warm coral scene',
    category: 'Count & capture',
    description: 'Sow your stones. Steal a turn. Capture what they leave open.',
    id: 'mancala' as const,
    name: 'Mancala',
    tint: '#3a1b12',
  },
  {
    accent: '#f4cc7a',
    art: chessThumbnail,
    artDescription: 'An ivory knight facing a black king on a teal and ivory chessboard',
    category: 'Classic strategy',
    description: 'Take the center. Protect your king. Find a path to checkmate.',
    id: 'chess' as const,
    name: 'Chess',
    tint: '#10353b',
  },
].map((entry) => game('board', entry));

export const CASINO_GAMES: CatalogGame[] = [
  {
    accent: '#c9a2ff',
    art: lumenSwitchbackThumbnail,
    artDescription: 'A golden beam zigzagging through rings of cyan and violet prisms',
    category: 'Crystal maze',
    description: 'Trace a beam through crystal rings. Can you predict its exit?',
    fact: 'Path puzzle',
    id: 'plinko' as const,
    name: 'Lumen Switchback',
    puzzle: true,
    tint: '#23134b',
  },
  {
    accent: '#ffb07a',
    art: lanternFiveThumbnail,
    artDescription: 'Two aces and a stack of chips lit by a brass lantern',
    category: 'Casino poker',
    description: 'Spot the best possible hand in a puzzle, or play five-card poker.',
    fact: 'Hand puzzle',
    id: 'let_it_ride' as const,
    name: 'Lantern Five',
    puzzle: true,
    tint: '#35101c',
  },
  {
    accent: '#56dba3',
    art: blackjackThumbnail,
    artDescription: 'An ace of spades and king of hearts on a green Blackjack table',
    category: 'Classic casino cards',
    description: 'Get closer to 21. Take another card, hold, or double down.',
    fact: 'Blackjack pays 3:2',
    id: 'blackjack' as const,
    name: 'Blackjack',
    tint: '#0a2e1d',
  },
  {
    accent: '#63dcb0',
    art: rouletteThumbnail,
    artDescription: 'A polished walnut and brass roulette wheel on an emerald green table',
    category: 'Classic casino wheel',
    description: 'Pick a number, color, or group. Let the wheel decide.',
    fact: 'Single-zero wheel',
    id: 'roulette' as const,
    name: 'Roulette',
    tint: '#0a2c20',
  },
  {
    accent: '#ff8585',
    art: slotsThumbnail,
    artDescription: 'A cream, walnut, and brass slot machine against a rich burgundy backdrop',
    category: 'Classic casino reels',
    description: 'Choose your wager. Spin the reels. See your result in a moment.',
    fact: 'Returns up to 100×',
    id: 'slots' as const,
    name: 'Slots',
    tint: '#3b0f15',
  },
  {
    accent: '#8aa4ff',
    art: videoPokerThumbnail,
    artDescription: 'A royal flush in spades on a royal-blue video poker cabinet with a red marquee and yellow lights',
    category: 'Classic draw poker',
    description: 'Five cards. One draw. Hold the right ones and chase the royal flush.',
    fact: 'Jacks or better',
    id: 'video_poker' as const,
    name: 'Video Poker',
    tint: '#0d1a56',
  },
  {
    accent: '#f4cf7b',
    art: texasHoldemThumbnail,
    artDescription: 'Aces of spades and hearts beside blue and gold chips with a brass star on teal felt',
    category: 'No-limit poker',
    description: 'Join a table, invite friends to a private game, or take on the computer.',
    fact: '2–6 players',
    id: 'texas_holdem' as const,
    name: "Texas Hold'em",
    playChips: true,
    tint: '#08292b',
  },
].map((entry) => game('casino', entry));

export const HEARTHFRONT: CatalogGame = {
  accent: '#efc87d',
  art: '/static/hearthfront/images/world/responsive/woodland-keep-hero-c006f52b6ee4-640.webp',
  artDescription: 'A welcoming woodland fortress with warm windows, timber walls and colorful banners',
  artSize: [640, 360],
  category: 'Collectible card adventure',
  description: 'Build your deck. Defend your keep. Explore chapters, craft gear, and rally an alliance.',
  fact: 'Campaigns & alliance wars',
  id: 'hearthfront',
  kind: 'adventure',
  name: 'Hearthfront',
  path: '/hearthfront',
  tint: '#183a2e',
};

export const ADVENTURE_GAMES = [HEARTHFRONT, TRIBES];
export const ALL_GAMES = [...ADVENTURE_GAMES, COMETLINE, STARTRAIL, ...BOARD_GAMES, ...CASINO_GAMES];

const BY_ID = new Map(ALL_GAMES.map((entry) => [entry.id as string, entry]));

export const findGame = (id: string): CatalogGame | undefined => BY_ID.get(id);
