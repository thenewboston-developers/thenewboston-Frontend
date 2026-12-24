import backgammonThumbnail from 'assets/backgammon-thumbnail.webp';
import blackjackThumbnail from 'assets/blackjack-thumbnail.webp';
import checkersThumbnail from 'assets/checkers-thumbnail.webp';
import chessThumbnail from 'assets/chess-thumbnail.webp';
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
import videoPokerThumbnail from 'assets/video-poker-thumbnail.webp';
import {GamingStanding, GamingTournament, UserGaming} from 'types';

export interface GameInfo {
  art?: string;
  canChallenge?: boolean;
  name: string;
  // Where the game is played
  path?: string;
}

// The games a record can name, by the key the server gives them
const GAMES: Record<string, GameInfo> = {
  backgammon: {art: backgammonThumbnail, canChallenge: true, name: 'Backgammon', path: '/backgammon/home'},
  battleship: {art: shoalSurveyThumbnail, canChallenge: true, name: 'Shoal Survey', path: '/shoal-survey/home'},
  blackjack: {art: blackjackThumbnail, name: 'Blackjack', path: '/blackjack/home'},
  checkers: {art: checkersThumbnail, canChallenge: true, name: 'Checkers', path: '/checkers/home'},
  chess: {art: chessThumbnail, canChallenge: true, name: 'Chess', path: '/chess/home'},
  connect_five: {art: connectFiveThumbnail, canChallenge: true, name: 'Connect Five', path: '/connect-five/home'},
  dots_and_boxes: {
    art: dotsAndBoxesThumbnail,
    canChallenge: true,
    name: 'Dots and Boxes',
    path: '/dots-and-boxes/home',
  },
  hex: {art: hexThumbnail, canChallenge: true, name: 'Hex', path: '/hex/home'},
  let_it_ride: {art: lanternFiveThumbnail, name: 'Lantern Five', path: '/lantern-five/home'},
  mancala: {art: mancalaThumbnail, canChallenge: true, name: 'Mancala', path: '/mancala/home'},
  plinko: {art: lumenSwitchbackThumbnail, name: 'Lumen Switchback', path: '/lumen-switchback/home'},
  reversi: {art: reversiThumbnail, canChallenge: true, name: 'Reversi', path: '/reversi/home'},
  roulette: {art: rouletteThumbnail, name: 'Roulette', path: '/roulette/home'},
  slots: {art: slotsThumbnail, name: 'Slots', path: '/slots/home'},
  startrail: {art: startrailThumbnail, name: 'Startrail', path: '/startrail/home'},
  texas_holdem: {art: texasHoldemThumbnail, name: "Texas Hold'em", path: '/texas-holdem/home'},
  video_poker: {art: videoPokerThumbnail, name: 'Video Poker', path: '/video-poker/home'},
};

const ORDINAL_RULES = new Intl.PluralRules('en', {type: 'ordinal'});
const ORDINAL_SUFFIXES: Record<string, string> = {few: 'rd', one: 'st', other: 'th', two: 'nd'};

// "3 matches", "1 match"
export const countOf = (value: number, noun: string, plural = `${noun}s`) =>
  `${value.toLocaleString()} ${value === 1 ? noun : plural}`;

// A game the page has no name for yet is still listed, under the name its key spells
export const gameInfo = (key: string): GameInfo =>
  GAMES[key] ?? {name: key.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase())};

// Every finished board game match of the record
export const matchesPlayed = (gaming: UserGaming) => gaming.games.reduce((sum, game) => sum + game.played, 0);

export const ordinal = (value: number) => `${value.toLocaleString()}${ORDINAL_SUFFIXES[ORDINAL_RULES.select(value)]}`;

// Whether the record holds anything at all
export const hasPlayed = (gaming: UserGaming) =>
  gaming.tribes.tournaments.length > 0 ||
  gaming.games.length > 0 ||
  gaming.casino.length > 0 ||
  !!gaming.puzzles?.length;

// "1st of 4", or "Tied 1st of 4" when other countries have the same war score
export const standingText = (standing: GamingStanding) =>
  `${standing.tied ? 'Tied ' : ''}${ordinal(standing.rank)} of ${standing.countries.toLocaleString()}`;

// The tournament a member is in the middle of, or else the next one they have joined
export const currentTournament = (tournaments: GamingTournament[]) =>
  tournaments.find((tournament) => tournament.status === 'active') ??
  [...tournaments].reverse().find((tournament) => tournament.status === 'upcoming');

// Reserve 0% and 100% for records that actually have no wins or only wins.
export const formatWinRate = (won: number, played: number) => {
  if (!played || !won) return '0%';
  if (won === played) return '100%';

  const percent = Math.round((100 * won) / played);
  if (percent === 0) return '<1%';
  if (percent === 100) return '>99%';
  return `${percent}%`;
};
