import {FormEvent, ReactNode, useId, useState} from 'react';
import {AlertCircle, ArrowDownToLine, ArrowUpFromLine, CheckCircle2, Info, MapPin, Minus, Plus} from 'lucide-react';

import {Tribe, TribesAction, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, wholeNumber} from '../common';
import AnimatedNumber from '../components/AnimatedNumber';
import Flag from '../components/Flag';

import {buyOrderEscrow} from './model';
import * as S from './Styles';

type Direction = 'deposit' | 'withdraw';
type Tone = 'error' | 'info' | 'success' | 'warning';

const FAILED = 'No TNB moved. The reason is shown at the bottom of the screen.';

const TONE_ICONS: Record<Tone, ReactNode> = {
  error: <AlertCircle aria-hidden size={15} />,
  info: <Info aria-hidden size={15} />,
  success: <CheckCircle2 aria-hidden size={15} />,
  warning: <AlertCircle aria-hidden size={15} />,
};

// The player's wallet beside their country's treasury, and the form that moves TNB between them. TNB never takes
// storage space, and every citizen can spend or withdraw what is in the treasury. The Inventory page shows it, and so
// does the map when the treasury is opened there, so nothing it says depends on where it stands.
const Coins = ({
  act,
  busy,
  closed,
  go,
  state,
  tribe,
}: {
  act: TribesAction;
  busy: boolean;
  closed: string | null;
  // Opens another part of the game. Given, the card links to the treasury on the map; the map itself leaves it out.
  go?: (section: string) => void;
  state: TribesState;
  tribe?: Tribe;
}) => {
  const [direction, setDirection] = useState<Direction>('deposit');
  const [quantity, setQuantity] = useState('');
  const [result, setResult] = useState<{text: string; tone: Tone} | null>(null);
  const formId = useId();

  const amount = Number(quantity) || 0;
  const amountText = amount ? `${count(amount)} TNB` : 'TNB';
  const deposit = direction === 'deposit';
  const held = buyOrderEscrow(state, tribe);
  const site = tribe?.sites?.treasury;
  const treasury = tribe?.treasury ?? 0;
  const wallet = state.viewer?.wallet_balance ?? 0;
  const source = deposit ? wallet : treasury;

  let ready = false;
  let status: {text: string; tone: Tone};
  if (closed) status = {text: closed, tone: 'warning'};
  else if (!source) status = {text: deposit ? 'Your wallet is empty.' : 'The treasury is empty.', tone: 'warning'};
  else if (amount > source)
    status = {
      text: deposit
        ? `Your wallet holds only ${count(wallet)} TNB.`
        : `The treasury holds only ${count(treasury)} TNB.`,
      tone: 'error',
    };
  else if (!amount)
    status = {
      text: deposit
        ? `Up to ${count(wallet)} TNB. Once deposited, every citizen can spend or withdraw it.`
        : `Up to ${count(treasury)} TNB can come out to your wallet.`,
      tone: 'info',
    };
  else {
    ready = true;
    status = {
      text: deposit
        ? `The treasury will hold ${count(treasury + amount)} TNB.`
        : `Your wallet will hold ${count(wallet + amount)} TNB.`,
      tone: 'info',
    };
  }
  const shown = result ?? status;
  const invalid = !result && status.tone === 'error';

  const handleAmount = (value: string) => {
    setQuantity(value);
    setResult(null);
  };

  const handleDirection = (value: Direction) => {
    setDirection(value);
    setResult(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ready || busy) return;
    const done = deposit
      ? `Deposited ${count(amount)} TNB into the treasury.`
      : `Withdrew ${count(amount)} TNB to your wallet.`;
    const success = await act(deposit ? 'treasury_deposit' : 'treasury_withdraw', {amount});
    setResult(success ? {text: done, tone: 'success'} : {text: FAILED, tone: 'error'});
    if (success) setQuantity('');
  };

  return (
    <S.Card aria-labelledby={`${formId}-title`}>
      <h2 id={`${formId}-title`}>TNB</h2>
      <S.Muted>
        Money never takes storage space. Buy orders hold their TNB until they fill or are cancelled.
        {tribe && ' The treasury is a building on the capital.'}{' '}
        {go && site && (
          <S.TextButton onClick={() => go(`world?plot=${site.plot_id}`)} type="button">
            <MapPin aria-hidden size={14} />
            See it on the map
          </S.TextButton>
        )}
      </S.Muted>
      <S.Coins noValidate onSubmit={handleSubmit}>
        <S.Balances>
          <S.Balance $place="pack">
            <span>
              <ItemIcon item="tnb" size={18} />
              My wallet
            </span>
            <strong>
              <AnimatedNumber value={wallet} />
              <small>TNB</small>
            </strong>
            <small>{held.wallet > 0 ? `+${count(held.wallet)} held in your buy orders` : 'Yours alone'}</small>
          </S.Balance>
          {tribe && (
            <S.Balance $place="warehouse">
              <span>
                <ItemIcon item="treasury" size={18} />
                Treasury
                <Flag code={tribe.country_code} decorative size={16} />
              </span>
              <strong>
                <AnimatedNumber value={treasury} />
                <small>TNB</small>
              </strong>
              <small>
                {held.treasury > 0
                  ? `+${count(held.treasury)} held in ${tribe.name} buy orders`
                  : `Shared by ${tribe.name}`}
              </small>
            </S.Balance>
          )}
        </S.Balances>
        <S.Segmented $adaptive aria-label="Direction" role="radiogroup">
          {(['deposit', 'withdraw'] as const).map((value) => (
            <S.Segment key={value}>
              <input
                checked={direction === value}
                disabled={!!closed}
                name={`${formId}-direction`}
                onChange={() => handleDirection(value)}
                type="radio"
                value={value}
              />
              <span>
                {value === 'deposit' ? (
                  <ArrowDownToLine aria-hidden size={15} />
                ) : (
                  <ArrowUpFromLine aria-hidden size={15} />
                )}
                {value === 'deposit' ? 'Deposit' : 'Withdraw'}
              </span>
            </S.Segment>
          ))}
        </S.Segmented>
        <div>
          <S.GroupLabel as="label" htmlFor={`${formId}-amount`}>
            Amount of TNB
          </S.GroupLabel>
          <S.Stepper $invalid={invalid}>
            <button
              aria-label="One less"
              disabled={!!closed || amount <= 1}
              onClick={() => handleAmount(String(amount - 1))}
              type="button"
            >
              <Minus aria-hidden size={16} />
            </button>
            <input
              aria-describedby={`${formId}-status`}
              aria-invalid={invalid}
              autoComplete="off"
              disabled={!!closed}
              id={`${formId}-amount`}
              inputMode="numeric"
              onChange={(event) => handleAmount(wholeNumber(event.target.value))}
              placeholder={source ? `Up to ${count(source)}` : 'Amount'}
              value={quantity}
            />
            <button
              aria-label="One more"
              disabled={!!closed || amount >= source}
              onClick={() => handleAmount(String(amount + 1))}
              type="button"
            >
              <Plus aria-hidden size={16} />
            </button>
          </S.Stepper>
        </div>
        <S.Picks aria-label="Quick amounts" role="group">
          {[
            {text: 'Half', value: Math.floor(source / 2)},
            {text: source ? `All ${count(source)}` : 'All', value: source},
          ].map((pick) => (
            <S.Pick
              $active={!!amount && amount === pick.value}
              disabled={!!closed || pick.value < 1}
              key={pick.text}
              onClick={() => handleAmount(String(pick.value))}
              type="button"
            >
              {pick.text}
            </S.Pick>
          ))}
        </S.Picks>
        <S.Status $tone={shown.tone} id={`${formId}-status`}>
          {TONE_ICONS[shown.tone]}
          <span>{shown.text}</span>
        </S.Status>
        <S.Button $block disabled={!ready || busy} type="submit">
          {busy && <S.Spinner aria-hidden />}
          {deposit ? `Deposit ${amountText} into the treasury` : `Withdraw ${amountText} to my wallet`}
        </S.Button>
        <S.Reason>
          <Info aria-hidden size={14} />
          Every citizen can spend or withdraw country funds. Whatever is left in the treasury when the tournament ends
          is shared among its citizens at that time.
        </S.Reason>
      </S.Coins>
    </S.Card>
  );
};

export default Coins;
