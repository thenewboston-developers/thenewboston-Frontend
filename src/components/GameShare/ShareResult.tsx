import {lazy, Suspense, useState} from 'react';
import {Share2} from 'lucide-react';

import type {GameResultOutcome} from 'components/GameResultPanel';
import {captureAnalyticsEvent} from 'utils/analytics';

import * as S from './Styles';

const ResultDialog = lazy(() => import('./ResultDialog'));

export interface Props {
  detail?: string;
  game: string;
  matchPath?: string;
  outcome: GameResultOutcome;
}

interface TriggerProps extends Props {
  className?: string;
  compact?: boolean;
  visible?: boolean;
}

const ShareResult = ({className, compact, visible = true, ...props}: TriggerProps) => {
  // A new hand may be dealt while this dialog is open. Keep the result the player chose.
  const [result, setResult] = useState<Props | null>(null);

  return (
    <>
      {visible && (
        <S.Trigger
          $compact={compact}
          aria-haspopup="dialog"
          aria-label={compact ? 'Share result' : undefined}
          className={className}
          onClick={() => {
            setResult(props);
            if (props.game === 'startrail') captureAnalyticsEvent('startrail_share_opened', {game: 'startrail'});
          }}
          title={compact ? 'Share result' : undefined}
          type="button"
        >
          <Share2 aria-hidden size={16} />
          {!compact && 'Share result'}
        </S.Trigger>
      )}
      {result && (
        <Suspense fallback={<span role="status">Opening…</span>}>
          <ResultDialog {...result} onClose={() => setResult(null)} />
        </Suspense>
      )}
    </>
  );
};

export default ShareResult;
