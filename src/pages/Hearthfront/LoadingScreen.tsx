import './loading-screen.css';

/** Reserve a full first screen while the account and its artwork are loading. */
export default function LoadingScreen() {
  return (
    <main className="main-content startup-loading" aria-busy="true">
      <p className="startup-loading-status" role="status">
        Opening the gates…
      </p>
      <div className="startup-loading-heading" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="startup-loading-hero" aria-hidden="true">
        <div>
          <span />
          <span />
          <span />
        </div>
      </div>
      <div className="startup-loading-tiles" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </main>
  );
}
