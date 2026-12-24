/** The original fortress crest, with the new Hearthfront wordmark. */
export default function Logo() {
  return (
    <span className="battle-brand" role="img" aria-label="Hearthfront">
      <img
        className="battle-brand-crest"
        src="/static/hearthfront/images/brand/hearthfront-crest.svg"
        width="48"
        height="48"
        alt=""
        aria-hidden="true"
      />
      <span className="battle-brand-wordmark" aria-hidden="true">
        <span className="battle-brand-battle">Hearthfront</span>
      </span>
    </span>
  );
}
