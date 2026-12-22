import {useState} from 'react';

import ShareResult from 'components/GameShare/ShareResult';
import {LetItRideHand} from 'types/casino';

import lantern from '../lantern.svg';
import {describeCard, formatCard, getHandLabel, isRedCard} from '../utils';

import {FINISHES, strongestFinish} from './finishes';
import * as S from './Styles';

// Practice is local and independent of all deals, balances, and casino commitments.
const PRACTICE = [
  ['TH', 'JH', 'QH', 'KC'],
  ['4D', '4H', '2C', '2H'],
  ['3C', '4D', '7C', '9S'],
  ['AC', '2C', '3C', '8C'],
  ['KD', 'TS', '3H', '6S'],
];

interface PuzzleProps {
  cards: string[];
  isTurning: boolean;
}

type Answer = ReturnType<typeof strongestFinish> & {correct: boolean};

const Puzzle = ({cards, isTurning}: PuzzleProps) => {
  const [answers, setAnswers] = useState<Partial<Record<number, Answer>>>({});
  const [practice, setPractice] = useState(cards.length === 0 || cards.length === 5);
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const visible = practice ? PRACTICE[practiceIndex].slice(0, revealed ? 4 : 3) : cards;
  const answer = answers[visible.length];
  const score = Object.values(answers).filter((item) => item?.correct).length;

  const handleCheck = (guess: LetItRideHand) => {
    if (answer || isTurning || visible.length > 4) return;
    const result = strongestFinish(visible);
    setAnswers({...answers, [visible.length]: {...result, correct: result.hand === guess}});
  };

  const handlePractice = () => {
    if (!practice) {
      setAnswers({});
      setPractice(true);
      return;
    }
    if (revealed) {
      setAnswers({});
      setPracticeIndex((practiceIndex + 1) % PRACTICE.length);
    }
    setRevealed(!revealed);
  };

  const renderChallenge = () => {
    if (isTurning) return <p>Revealing cards…</p>;
    if (visible.length === 5) {
      return (
        <div>
          Hand complete. You lit {score} of 2 lanterns.
          <S.Next onClick={handlePractice} type="button">
            Free practice
          </S.Next>
        </div>
      );
    }
    return (
      <>
        <S.Cards>
          {visible.map((card) => (
            <S.Card $red={isRedCard(card)} aria-label={describeCard(card)} key={card} role="img">
              {formatCard(card)}
            </S.Card>
          ))}
          <span>{5 - visible.length} to come</span>
        </S.Cards>
        <p>What is the strongest finish still possible? Each correct answer lights one lantern.</p>
        {answer ? (
          <div role="status">
            <strong>
              {answer.correct ? 'Correct!' : 'The strongest finish is'} {getHandLabel(answer.hand)}.
            </strong>{' '}
            {answer.count} of {answer.total.toLocaleString()} possible draws.
            {answer.hand !== 'no_win' && ` One way to finish is ${answer.example.map(formatCard).join(' ')}.`}
            {practice && (
              <S.Next onClick={handlePractice} type="button">
                {revealed ? 'New puzzle' : 'Reveal fourth card'}
              </S.Next>
            )}
          </div>
        ) : (
          <S.Options aria-label="Strongest finish" role="group">
            {FINISHES.map((hand) => (
              <button key={hand} onClick={() => handleCheck(hand)} type="button">
                {getHandLabel(hand)}
              </button>
            ))}
          </S.Options>
        )}
      </>
    );
  };

  return (
    <S.Puzzle>
      <summary>
        Light the lanterns
        <S.Score aria-live="polite">
          {[3, 4].map((stage) => (
            <S.Lantern $lit={!!answers[stage]?.correct} alt="" key={stage} src={lantern} />
          ))}
          {score} of 2 lit
        </S.Score>
      </summary>
      <p>{practice ? 'Free practice · No wager' : 'Free puzzle · Your answers never affect your bet or payout.'}</p>
      {renderChallenge()}
      {practice && revealed && answer && (
        <ShareResult
          detail={`Free puzzle · ${score} of 2 lanterns lit`}
          game="let_it_ride"
          outcome={score === 2 ? 'win' : 'complete'}
        />
      )}
    </S.Puzzle>
  );
};

export default Puzzle;
