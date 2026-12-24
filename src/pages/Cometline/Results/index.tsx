import {useEffect, useRef, useState} from 'react';
import {RotateCcw, Share2} from 'lucide-react';

import {CometlineToday} from 'types/cometline';

import {Landing} from '../game/Game';
import {drawConstellation} from '../game/paint';
import {CoinDot, PrimaryButton, QuietButton} from '../Styles';
import {COMETS} from '../theme';
import {Outcome} from '../useCometline';
import {count, getCoinNote, getOrdinal} from '../words';

import * as S from './Styles';

interface ResultsProps {
  // The best score of the day before this flight
  best: number;
  landing: Landing;
  onAgain(): void;
  onShare(): void;
  onSignIn(): void;
  outcome: Outcome;
  today: CometlineToday;
}

// How many flights the leaderboard lists, so a guest can be told their place among them
const LISTED = 10;
const SIZE = 210;
const DRAWING_MS = 900;

const Results = ({best, landing, onAgain, onShare, onSignIn, outcome, today}: ResultsProps) => {
  const [shown, setShown] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const look = COMETS[today.hangar.flying] ?? COMETS.first_light;
  const isBest = landing.score > best;
  const {you} = today;
  const coinNote = getCoinNote(landing, outcome, today.coins);

  // The constellation draws itself star by star while the score counts up
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas) {
      canvas.width = SIZE * ratio;
      canvas.height = SIZE * ratio;
    }
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const share = still ? 1 : Math.min(1, Math.max(0, now - start) / DRAWING_MS);
      const eased = 1 - (1 - share) ** 3;
      setShown(Math.round(landing.score * eased));
      if (context) {
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, SIZE, SIZE);
        drawConstellation(context, SIZE, landing.path, look, eased);
      }
      if (share < 1) frame = requestAnimationFrame(draw);
    };
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [landing, look]);

  const getStanding = () => {
    if (outcome.message) return outcome.message;
    if (outcome.state === 'saving') return ' ';
    if (!you) {
      if (best > landing.score) return `Your best today is ${best.toLocaleString()}`;
      const guestPlace = today.board.filter(({score}) => score >= landing.score).length + 1;
      return guestPlace <= LISTED ? `Good enough for ${getOrdinal(guestPlace)} place today` : 'Your best flight today';
    }
    const place = `${getOrdinal(you.rank)} of ${count(today.players, 'player')} today`;
    if (!today.rival) return you.rank === 1 ? `${place}. You lead!` : place;
    const gap = today.rival.score - you.score;
    if (!gap) return `${place}, level with ${today.rival.user.username}`;
    return `${place}, ${count(gap, 'point')} behind ${today.rival.user.username}`;
  };

  return (
    <S.Backdrop>
      <S.Card aria-label="Your flight" data-overlay="" role="region">
        <S.Picture aria-label="The constellation your flight drew" ref={canvasRef} role="img" />
        <S.Tag $on={isBest}>{best ? 'New best today' : 'First flight in this sky'}</S.Tag>
        <S.Score aria-label={count(landing.score, 'point')}>{shown.toLocaleString()}</S.Score>
        <S.Facts>
          <span>{count(landing.stars, 'star')}</span>
          <span>Chain of {landing.bestChain}</span>
          <span>{count(landing.coins, 'coin')}</span>
        </S.Facts>
        <S.Standing aria-live="polite">{getStanding()}</S.Standing>
        <S.Coins $good={coinNote.tone === 'good'} aria-live="polite">
          <CoinDot />
          {outcome.state === 'guest' ? (
            <button onClick={onSignIn} type="button">
              {coinNote.text}
            </button>
          ) : (
            <span>{coinNote.text}</span>
          )}
        </S.Coins>
        <S.Actions>
          <PrimaryButton onClick={onAgain} type="button">
            <RotateCcw aria-hidden="true" size={18} strokeWidth={2.5} />
            Fly again
          </PrimaryButton>
          <QuietButton onClick={onShare} type="button">
            <Share2 aria-hidden="true" size={16} />
            Share
          </QuietButton>
        </S.Actions>
      </S.Card>
    </S.Backdrop>
  );
};

export default Results;
