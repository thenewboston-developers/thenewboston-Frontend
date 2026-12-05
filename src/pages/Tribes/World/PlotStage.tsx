// Holds a plot map and what is said over it while its plot is read: that another plot is opening, or that the reading
// failed. The map stays on show under both, so nothing on the page moves.

import {ReactNode, Ref} from 'react';
import {LoaderCircle, RefreshCw} from 'lucide-react';

import {prefersReducedMotion} from '../IsoMap/support';
import * as S from '../Styles';

import * as W from './Styles';

// The bar along the top of the page, which hides what scrolls under it
const HEADER = 88;

// Something was picked to be placed on the plot map. The keyboard moves it with the arrow keys, so the map takes the
// focus, and the map comes into view unless most of it already is.
export const revealStage = (stage: HTMLElement | null, input: string) => {
  if (!stage) return;
  if (input === 'key') stage.querySelector<HTMLElement>('[role="application"]')?.focus({preventScroll: true});
  const box = stage.getBoundingClientRect();
  const seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, HEADER);
  if (seen < box.height * 0.8) {
    stage.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest'});
  }
};

const PlotStage = ({
  alertRef,
  children,
  error,
  loading,
  name,
  onRetry,
  stageRef,
  stale,
}: {
  // The error's box, whose Retry button goes away with it
  alertRef?: Ref<HTMLDivElement>;
  // The plot map
  children: ReactNode;
  error: string;
  loading: boolean;
  // The plot being opened
  name: string;
  onRetry: () => void;
  stageRef?: Ref<HTMLDivElement>;
  // The map still shows the plot that was open before, so it is faded and out of reach
  stale: boolean;
}) => (
  <W.MapStage ref={stageRef}>
    {/* First in the page's order, as it sits over the map's top left, so Tab reaches Retry first */}
    {error && !loading && (
      <W.LoadError ref={alertRef} role="alert">
        {error}
        <S.Button $size="small" onClick={onRetry}>
          <RefreshCw size={14} /> Retry
        </S.Button>
      </W.LoadError>
    )}
    <W.MapSurface $stale={stale} aria-busy={stale} inert={stale}>
      {children}
    </W.MapSurface>
    {stale && loading && (
      <W.Opening role="status">
        <S.Spinner aria-hidden>
          <LoaderCircle size={14} />
        </S.Spinner>
        Opening {name}…
      </W.Opening>
    )}
  </W.MapStage>
);

export default PlotStage;
