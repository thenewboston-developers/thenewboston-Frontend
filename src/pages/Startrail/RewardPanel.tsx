import {Check, Coins, RefreshCw, Wallet} from 'lucide-react';

import {StartrailRewardOffer, StartrailRewardReceipt} from 'types/startrail';

import * as S from './Styles';

interface Props {
  eligible: boolean;
  error: string;
  onClaim(): void;
  pending: boolean;
  receipt: StartrailRewardReceipt | null;
  reward: StartrailRewardOffer | null;
}

const RewardPanel = ({eligible, error, onClaim, pending, receipt, reward}: Props) => {
  if (!reward && !receipt) return null;
  let title = 'An eight-star flight can earn coins';
  let message =
    'Collect all eight stars, then save your daily result while signed in. One TNB reward per account for each daily board, while the community game fund has coins.';
  let amount = reward?.available && !reward.claimed && eligible ? reward.amount : null;
  let amountLabel = 'Available daily reward';
  const paid = receipt?.status === 'paid';
  const claimed = paid || !!reward?.claimed;
  const canClaim = eligible && !!reward?.can_claim && !claimed;

  if (!eligible) {
    title = 'Free practice';
    message =
      'This archived board no longer qualifies for coins. Daily rewards can be claimed for today’s or yesterday’s board, through the end of the following UTC day.';
    amount = null;
  } else if (!reward?.available) {
    title = 'Rewards are unavailable right now';
    message =
      'The community game fund cannot currently cover a reward. Playing is free, and you can still save a perfect result and retry a claim before this board’s claim window ends.';
  }
  if (canClaim) {
    title = reward?.available ? 'Your saved flight qualifies' : 'Your perfect result is saved';
    message = reward?.available
      ? 'Your saved eight-star daily result is ready to claim. Rewards depend on the fund’s balance when claimed.'
      : 'Your eight-star daily result is saved. If the fund is replenished, you can retry below until the end of the following UTC day.';
  }
  if (receipt?.status === 'retry' && eligible) {
    title = 'Your score is saved. Retry the reward.';
    message =
      'The coin payment could not be completed. Retry the claim below; the same daily result can only be paid once.';
    amount = null;
  }
  if (claimed) {
    title = 'Daily reward already claimed';
    message =
      'This account has already received the reward for this daily board. More attempts are free and can improve your score.';
    amount = null;
  }
  if (paid && !receipt.already_claimed) {
    title = 'Your constellation paid off.';
    message =
      'The community game fund credited this reward to your TNB wallet. This daily board has now paid its one reward to your account.';
    amount = receipt.amount;
    amountLabel = 'Payment confirmed';
  }

  const claimLabel =
    reward?.available && !receipt ? `Claim ${reward.amount.toLocaleString()} TNB` : 'Retry reward claim';

  return (
    <S.Panel aria-labelledby="startrail-reward-heading">
      <S.Eyebrow>
        <Coins aria-hidden size={14} /> The daily TNB reward
      </S.Eyebrow>
      <h2 id="startrail-reward-heading">{title}</h2>
      {amount !== null && (
        <S.RewardAmount>
          <span>{amountLabel}</span>
          <strong>
            {paid && !receipt.already_claimed ? '+' : ''}
            {amount.toLocaleString()} <small>TNB</small>
          </strong>
        </S.RewardAmount>
      )}
      <S.Note role={receipt ? 'status' : undefined}>{message}</S.Note>
      {eligible && !claimed && (
        <S.Hint>
          Today’s and yesterday’s daily boards are eligible. Practice boards do not pay rewards. Each daily board can
          pay your account once.
        </S.Hint>
      )}
      {canClaim && (
        <S.Actions>
          <S.Button $primary disabled={pending} onClick={onClaim} type="button">
            <RefreshCw aria-hidden size={15} />
            {pending ? 'Checking reward…' : claimLabel}
          </S.Button>
        </S.Actions>
      )}
      {claimed && (
        <S.Note>
          <Check aria-hidden size={14} /> One daily reward per account
        </S.Note>
      )}
      {paid && (
        <S.Back to="/wallets/home">
          <Wallet aria-hidden size={15} /> View your wallet
        </S.Back>
      )}
      {error && (
        <S.Note $error role="alert">
          {error}
        </S.Note>
      )}
    </S.Panel>
  );
};

export default RewardPanel;
