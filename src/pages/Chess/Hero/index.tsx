import {FormEvent, useLayoutEffect, useRef, useState} from 'react';
import {useDispatch} from 'react-redux';
import {useNavigate, useSearchParams} from 'react-router-dom';
import {
  mdiAccountOutline,
  mdiChessKnight,
  mdiChessPawn,
  mdiChessQueen,
  mdiLaptop,
  mdiPlay,
  mdiShuffleVariant,
  mdiSwordCross,
} from '@mdi/js';
import Icon from '@mdi/react';

import {createChessMatch} from 'api/chess';
import chessCover from 'assets/chess-thumbnail.webp';
import GameInvite from 'components/GameInvite';
import {ChallengeProps} from 'components/withProfileChallenge';
import {getAllUserWallets} from 'dispatchers/wallets';
import {upsertChessMatch} from 'store/chess';
import {AppDispatch} from 'types';
import {ChessColorChoice, ChessDifficulty, ChessMode} from 'types/chess';

import Piece from '../Piece';
import {getChessPool, getErrorMessage, POOL_LABELS} from '../utils';

import * as S from './Styles';

type Option<T> = {icon?: string; label: string; piece?: string; subtitle?: string; value: T};

const COLORS: Option<ChessColorChoice>[] = [
  {label: 'White', piece: 'K', value: 'white'},
  {icon: mdiShuffleVariant, label: 'Random', value: 'random'},
  {label: 'Black', piece: 'k', value: 'black'},
];

const DIFFICULTIES: Option<ChessDifficulty>[] = [
  {icon: mdiChessPawn, label: 'Easy', value: 'easy'},
  {icon: mdiChessKnight, label: 'Normal', value: 'normal'},
  {icon: mdiChessQueen, label: 'Hard', value: 'hard'},
];

const MODES: Option<ChessMode>[] = [
  {icon: mdiLaptop, label: 'Computer', value: 'computer'},
  {icon: mdiAccountOutline, label: 'Challenge a player', value: 'human'},
];

const DIFFICULTY_NOTES: Record<ChessDifficulty, string> = {
  easy: 'Plays loosely and gives pieces away. A good place to learn.',
  hard: 'Looks several moves ahead and punishes mistakes.',
  normal: 'Looks a couple of moves ahead. A fair fight for most players.',
};

const SETUP_KEY = 'thenewboston.chess.setup';
const TIMES = [5, 10, 15, 30].map((minutes) => ({
  label: `${minutes} min`,
  subtitle: POOL_LABELS[getChessPool(minutes * 60)],
  value: minutes * 60,
}));

interface Setup {
  color: ChessColorChoice;
  difficulty: ChessDifficulty;
  time: number;
}

const DEFAULT_SETUP: Setup = {color: 'random', difficulty: 'normal', time: 900};

// The choices from the player's last game on this device, when they are still on offer
const readSetup = (): Setup => {
  try {
    const saved = JSON.parse(localStorage.getItem(SETUP_KEY) ?? '{}');
    return {
      color: COLORS.some(({value}) => value === saved.color) ? saved.color : DEFAULT_SETUP.color,
      difficulty: DIFFICULTIES.some(({value}) => value === saved.difficulty)
        ? saved.difficulty
        : DEFAULT_SETUP.difficulty,
      time: TIMES.some(({value}) => value === saved.time) ? saved.time : DEFAULT_SETUP.time,
    };
  } catch {
    return DEFAULT_SETUP;
  }
};

const saveSetup = (setup: Setup) => {
  try {
    localStorage.setItem(SETUP_KEY, JSON.stringify(setup));
  } catch {
    // A browser that refuses storage simply starts from the usual choices next time
  }
};

interface OptionsProps<T> {
  label: string;
  name: string;
  onChange: (option: T) => void;
  options: Option<T>[];
  value: T;
}

const Options = <T extends string | number>({label, name, onChange, options, value}: OptionsProps<T>) => (
  <S.Fieldset>
    <legend>{label}</legend>
    <S.Choices>
      {options.map((option) => (
        <S.Choice key={option.value}>
          <input
            checked={value === option.value}
            name={name}
            onChange={() => onChange(option.value)}
            type="radio"
            value={option.value}
          />
          <span>
            {option.icon && <Icon aria-hidden path={option.icon} size="20px" />}
            {option.piece && <Piece piece={option.piece} />}
            {option.label}
            {option.subtitle && <small>{option.subtitle}</small>}
          </span>
        </S.Choice>
      ))}
    </S.Choices>
  </S.Fieldset>
);

interface Props extends Partial<ChallengeProps> {
  authenticated: boolean;
  selfId?: number | null;
}

const Hero = ({authenticated, challengeRef, initialOpponent = null, selfId}: Props) => {
  const [searchParams] = useSearchParams();
  const [setup] = useState(() => {
    const saved = readSetup();
    const pool = authenticated ? searchParams.get('pool') : null;
    const requested = TIMES.find(({value}) => getChessPool(value) === pool);
    // Keep the player's preferred Rapid clock when it fits the link from Progress.
    const time = requested && getChessPool(saved.time) !== pool ? requested.value : saved.time;
    return {...saved, human: !!requested, time};
  });
  const [busy, setBusy] = useState(false);
  const [color, setColor] = useState<ChessColorChoice>(setup.color);
  const [difficulty, setDifficulty] = useState<ChessDifficulty>(setup.difficulty);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<ChessMode>(initialOpponent || setup.human ? 'human' : 'computer');
  const [opponent, setOpponent] = useState(initialOpponent);
  // Left empty for a free game, so a stake is always something the player typed
  const [stake, setStake] = useState('');
  const [time, setTime] = useState(setup.time);
  const dispatch = useDispatch<AppDispatch>();
  const human = mode === 'human';
  const navigate = useNavigate();
  const request = useRef<{id: string; pending: boolean; signature: string} | null>(null);

  useLayoutEffect(
    () => () => {
      // Ignore a late response after leaving the lobby or changing accounts.
      request.current = null;
    },
    [],
  );

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (request.current?.pending || (human && !authenticated)) return;

    const username = new FormData(event.currentTarget).get('opponent');
    if (human && (!opponent || opponent.username !== username || opponent.id === selfId)) {
      setError('Choose another member from the search results.');
      return;
    }

    const options = {
      color,
      difficulty: human ? ('normal' as const) : difficulty,
      mode,
      opponent_id: human ? opponent?.id : undefined,
      stake_amount: human ? Number(stake) : 0,
      time_limit_seconds: time,
    };
    if (!Number.isSafeInteger(options.stake_amount) || options.stake_amount < 0 || options.stake_amount > 1000000000) {
      setError('Enter a whole-number stake from 0 to 1,000,000,000 TNB.');
      return;
    }

    // Keep the creation key after a lost response so retrying cannot lock the same stake twice.
    const signature = JSON.stringify(options);
    const id = request.current?.signature === signature ? request.current.id : '';
    const current = {id, pending: true, signature};
    request.current = current;
    setError('');
    setBusy(true);
    try {
      current.id ||= crypto.randomUUID();
      const match = await createChessMatch({...options, request_id: current.id});
      if (request.current !== current) return;
      saveSetup({color, difficulty, time});
      dispatch(upsertChessMatch(match));
      if (options.stake_amount) dispatch(getAllUserWallets()).catch(() => undefined);
      navigate(`/chess/matches/${match.id}`);
    } catch (createError) {
      if (request.current !== current) return;
      current.pending = false;
      setBusy(false);
      setError(getErrorMessage(createError));
    }
  };

  const handleModeChange = (choice: ChessMode) => {
    setError('');
    setMode(choice);
    setOpponent(null);
    setStake('');
  };

  return (
    <S.Hero
      aria-label={initialOpponent && human ? 'Chess challenge' : 'Chess overview'}
      ref={challengeRef}
      tabIndex={-1}
    >
      <S.Image alt="" fetchPriority="high" height={600} src={chessCover} width={900} />
      <S.Setup>
        <S.Title>Chess</S.Title>
        <S.Tagline>Practice against the computer or play a rated game against another member.</S.Tagline>
        <S.Form onSubmit={handleCreate}>
          <S.Controls disabled={busy}>
            {!initialOpponent && <GameInvite game="chess" />}
            <Options label="Opponent" name="mode" onChange={handleModeChange} options={MODES} value={mode} />
            {human && !authenticated ? (
              <>
                <S.Detail>Sign in to challenge a player. You can play the computer without an account.</S.Detail>
                <S.AuthButtons analyticsSource="game_lobby" />
              </>
            ) : (
              <>
                {human ? (
                  <S.MemberSearch
                    errors={{}}
                    label={opponent ? 'Opponent' : 'Find a member'}
                    name="opponent"
                    onChange={setOpponent}
                    placeholder="Search by username"
                    touched={{}}
                    value={opponent}
                  />
                ) : (
                  <div>
                    <Options
                      label="Difficulty"
                      name="difficulty"
                      onChange={setDifficulty}
                      options={DIFFICULTIES}
                      value={difficulty}
                    />
                    <S.Hint aria-live="polite">{DIFFICULTY_NOTES[difficulty]}</S.Hint>
                  </div>
                )}
                <Options label="Your color" name="color" onChange={setColor} options={COLORS} value={color} />
                <Options
                  label={`Time per player · ${human ? 'Rated' : 'Unrated'}`}
                  name="time_limit_seconds"
                  onChange={setTime}
                  options={TIMES}
                  value={time}
                />
                {human && (
                  <S.Stake>
                    Stake per player (TNB)
                    <input
                      inputMode="numeric"
                      max={1000000000}
                      min={0}
                      name="stake_amount"
                      onChange={(event) => setStake(event.target.value)}
                      placeholder="0 for a free game"
                      step={1}
                      type="number"
                      value={stake}
                    />
                  </S.Stake>
                )}
                {error && <S.Error role="alert">{error}</S.Error>}
                {human ? (
                  <>
                    <S.Detail>
                      {Number(stake) > 0
                        ? `${Number(stake).toLocaleString()} TNB locks when you send the challenge. The winner gets both stakes. Draws and unaccepted challenges are refunded.`
                        : 'Leave the stake empty to play for free. Challenges expire after 5 minutes.'}
                    </S.Detail>
                    <S.PlayButton disabled={busy} type="submit">
                      <Icon aria-hidden path={mdiSwordCross} size="20px" />
                      {busy ? 'Sending…' : 'Send challenge'}
                    </S.PlayButton>
                  </>
                ) : (
                  <>
                    <S.PlayButton disabled={busy} type="submit">
                      <Icon aria-hidden path={mdiPlay} size="22px" />
                      {busy ? 'Setting the board…' : 'Play free'}
                    </S.PlayButton>
                    <S.Note>
                      {authenticated
                        ? 'Checkmate the computer to qualify for a game fund reward.'
                        : 'No account needed to play the computer.'}
                    </S.Note>
                  </>
                )}
              </>
            )}
          </S.Controls>
        </S.Form>
      </S.Setup>
    </S.Hero>
  );
};

export default Hero;
