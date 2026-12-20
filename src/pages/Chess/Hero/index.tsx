import {FormEvent, useLayoutEffect, useRef, useState} from 'react';
import {useDispatch} from 'react-redux';
import {useNavigate} from 'react-router-dom';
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
import {getAllUserWallets} from 'dispatchers/wallets';
import {upsertChessMatch} from 'store/chess';
import {AppDispatch, UserReadSerializer} from 'types';
import {ChessColorChoice, ChessDifficulty, ChessMode} from 'types/chess';

import Piece from '../Piece';
import {getErrorMessage} from '../utils';

import * as S from './Styles';

type Option<T> = {icon?: string; label: string; piece?: string; value: T};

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

const TIMES = [5, 10, 15, 30].map((minutes) => ({label: `${minutes} min`, value: minutes * 60}));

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
          </span>
        </S.Choice>
      ))}
    </S.Choices>
  </S.Fieldset>
);

interface Props {
  authenticated: boolean;
  selfId?: number | null;
}

const Hero = ({authenticated, selfId}: Props) => {
  const [busy, setBusy] = useState(false);
  const [color, setColor] = useState<ChessColorChoice>('random');
  const [difficulty, setDifficulty] = useState<ChessDifficulty>('normal');
  const [error, setError] = useState('');
  const [mode, setMode] = useState<ChessMode>('computer');
  const [opponent, setOpponent] = useState<UserReadSerializer | null>(null);
  const [stake, setStake] = useState('0');
  const [time, setTime] = useState(900);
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

    // UserSearchInput retains the last selection while the player types another name.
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
    setStake('0');
  };

  return (
    <S.Hero aria-label="Chess overview">
      <S.Image alt="" fetchPriority="high" height={600} src={chessCover} width={900} />
      <S.Setup>
        <S.Title>Chess</S.Title>
        <S.Form onSubmit={handleCreate}>
          <S.Controls disabled={busy}>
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
                    label="Find a member"
                    name="opponent"
                    onChange={setOpponent}
                    placeholder="Search by username"
                    touched={{}}
                    value={opponent}
                  />
                ) : (
                  <Options
                    label="Difficulty"
                    name="difficulty"
                    onChange={setDifficulty}
                    options={DIFFICULTIES}
                    value={difficulty}
                  />
                )}
                <Options label="Your color" name="color" onChange={setColor} options={COLORS} value={color} />
                <Options
                  label="Time per player"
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
                      required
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
                        : 'Set the stake to 0 to play for free. Challenges expire after 5 minutes.'}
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
