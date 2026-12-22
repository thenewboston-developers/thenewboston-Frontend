import {useState} from 'react';
import {RotateCcw, RotateCw} from 'lucide-react';

import ShareResult from 'components/GameShare/ShareResult';

import {Circuit} from './Board';
import * as S from './Styles';

const TURNS = 8;

// Local puzzle prompts only. Wagered paths always come from the server.
const createPuzzle = () => Array.from({length: TURNS}, () => Math.floor(Math.random() * 2));

const TracePuzzle = () => {
  const [guess, setGuess] = useState<number | null>(null);
  const [path, setPath] = useState(createPuzzle);
  const clockwise = path.reduce((sum, direction) => sum + direction, 0);
  const exit = clockwise + 1;

  const handleNextPuzzle = () => {
    setPath(createPuzzle());
    setGuess(null);
  };

  return (
    <S.Layout>
      <S.Controls as="section">
        <div>
          <S.Eyebrow>Free puzzle</S.Eyebrow>
          <strong>Which exit will light up?</strong>
          <S.Note>
            Follow the beam from the center through eight crystals. Each arrow takes you one ring outward, turning
            clockwise or counterclockwise. The exits run clockwise from 1 at the lower left.
          </S.Note>
          <S.Note>This puzzle runs on your device. No bets, payouts or effect on casino odds.</S.Note>
        </div>
        <div>
          <S.Eyebrow>Read left to right</S.Eyebrow>
          <S.Turns aria-label="Beam turns">
            {path.map((direction, index) => (
              <li key={index}>
                {direction ? (
                  <RotateCw aria-label="Clockwise" role="img" />
                ) : (
                  <RotateCcw aria-label="Counterclockwise" role="img" />
                )}
              </li>
            ))}
          </S.Turns>
        </div>
        <div>
          <S.Eyebrow>Choose an exit</S.Eyebrow>
          <S.Exits>
            {Array.from({length: TURNS + 1}, (_, index) => (
              <S.Button
                aria-label={`Choose exit ${index + 1}`}
                aria-pressed={guess === index + 1}
                disabled={guess !== null}
                key={index}
                onClick={() => setGuess(index + 1)}
                type="button"
              >
                {index + 1}
              </S.Button>
            ))}
          </S.Exits>
        </div>
        <div role="status">
          {guess !== null && (
            <>
              <strong>
                {guess === exit ? 'Correct!' : `You chose exit ${guess}.`} The beam reaches exit {exit}.
              </strong>
              <S.Note>
                Start at exit 1 and add one for each clockwise turn. This path has {clockwise} clockwise{' '}
                {clockwise === 1 ? 'turn' : 'turns'}.
              </S.Note>
            </>
          )}
        </div>
        {guess !== null && (
          <>
            <S.Button onClick={handleNextPuzzle} type="button">
              Next puzzle
            </S.Button>
            <ShareResult detail="Free beam puzzle" game="plinko" outcome={guess === exit ? 'win' : 'loss'} />
          </>
        )}
      </S.Controls>
      <S.BoardColumn>
        <S.Board>
          <Circuit
            label="Eight turns through crystals to nine numbered exits"
            path={guess === null ? undefined : path}
            turns={TURNS}
          />
        </S.Board>
      </S.BoardColumn>
    </S.Layout>
  );
};

export default TracePuzzle;
