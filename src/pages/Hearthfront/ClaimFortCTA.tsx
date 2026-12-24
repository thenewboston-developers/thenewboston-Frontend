import {useId} from 'react';
import {Flag, ShieldCheck} from 'lucide-react';

import './claim-fort-cta.css';

export default function ClaimFortCTA({
  onClaimFort,
  compact = false,
  heading = 'Your fort is waiting.',
}: {
  onClaimFort: () => void;
  compact?: boolean;
  heading?: string;
}) {
  const headingId = useId();

  return (
    <section className={`claim-fort-cta${compact ? ' is-compact' : ''}`} aria-labelledby={headingId}>
      <img
        className="claim-fort-crest"
        src="/static/hearthfront/images/brand/hearthfront-crest.svg"
        width="104"
        height="104"
        alt=""
        loading="lazy"
      />
      <div className="claim-fort-content">
        <span className="claim-fort-eyebrow">A LITTLE COURAGE GOES A LONG WAY</span>
        <h2 className="claim-fort-heading" id={headingId}>
          {heading}
        </h2>
        <p className="claim-fort-copy">
          Start free with a ready-to-play deck of 24 characters and some very questionable companions.
        </p>
        <ul className="claim-fort-benefits">
          <li>
            <ShieldCheck size={18} aria-hidden="true" /> Defend your fort
          </li>
          <li>
            <Flag size={18} aria-hidden="true" /> Explore new chapters
          </li>
        </ul>
      </div>
      <button className="claim-fort-button" type="button" onClick={onClaimFort}>
        <img src="/static/hearthfront/images/brand/hearthfront-crest.svg" width="25" height="25" alt="" />
        Claim your fort
      </button>
    </section>
  );
}
