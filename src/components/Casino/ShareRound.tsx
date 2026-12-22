import ShareResult from 'components/GameShare/ShareResult';
import {CasinoBet} from 'types/casino';

interface Props {
  bet: Pick<CasinoBet, 'game' | 'profit' | 'status'>;
  detail: string;
}

// Keep receipts, seeds, stake and balances private. Only the result and the game's public lobby are shared.
const ShareRound = ({bet, detail}: Props) => {
  if (bet.status !== 'settled') return null;
  let outcome: 'win' | 'loss' | 'draw' = 'draw';
  if (bet.profit > 0) outcome = 'win';
  if (bet.profit < 0) outcome = 'loss';
  return <ShareResult detail={detail} game={bet.game} outcome={outcome} />;
};

export default ShareRound;
