import {useEffect, useState} from 'react';
import {ArrowRight, ChevronLeft, ChevronRight, Crown, LoaderCircle, RefreshCw, Trophy, Users} from 'lucide-react';

import {api} from './api';
import ClaimFortCTA from './ClaimFortCTA';
import {communityError, communityNumber, type CommunityPage, communityWinRate, type PublicProfile} from './community';
import PlayerAvatar from './PlayerAvatar';

import './community.css';

interface LeaderboardPageProps {
  onProfile: (username: string) => void;
  currentUsername?: string;
  onClaimFort?: () => void;
}

export default function LeaderboardPage({onProfile, currentUsername, onClaimFort}: LeaderboardPageProps) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CommunityPage<PublicProfile> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    api<CommunityPage<PublicProfile>>(`leaderboard?page=${page}`)
      .then((result) => {
        if (live) setData(result);
      })
      .catch((reason) => {
        if (live) setError(communityError(reason));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [page, retry]);
  return (
    <div className="community-page leaderboard-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">THE HEARTHFRONT COMMUNITY</span>
          <h1>The hall of forts</h1>
          <p>Meet the keepers, follow their battles, and find your place among them.</p>
        </div>
      </div>
      <section className="leaderboard-intro" aria-label="Leaderboard ranking">
        <div className="leaderboard-medallion" aria-hidden="true">
          <Trophy size={34} strokeWidth={1.25} />
        </div>
        <div>
          <span className="eyebrow">EVERY FORT HAS A STORY</span>
          <h2>Victories earn your place.</h2>
          <p>Ranked by wins, then win rate. Every player appears here, including those yet to battle.</p>
        </div>
        {data && (
          <div className="leaderboard-population">
            <Users size={18} />
            <strong>{communityNumber(data.count)}</strong>
            <span>{data.count === 1 ? 'keeper' : 'keepers'}</span>
          </div>
        )}
      </section>
      <section className="community-panel leaderboard-panel" aria-label="Player rankings" aria-busy={loading}>
        <div className="community-panel-heading">
          <div>
            <span className="eyebrow">THE RANKINGS</span>
            <h2>Keepers of the realm</h2>
          </div>
          {loading && <LoaderCircle className="community-spinner" size={18} aria-label="Loading rankings" />}
        </div>
        {error ? (
          <div className="community-request-error" role="alert">
            <p>{error}</p>
            <button className="button secondary slim" onClick={() => setRetry((value) => value + 1)}>
              <RefreshCw size={14} /> Try again
            </button>
          </div>
        ) : !data ? (
          <div className="community-empty" role="status">
            Gathering the keepers…
          </div>
        ) : data.results.length === 0 ? (
          <div className="community-empty">
            <Users size={26} />
            <h3>The first fort awaits.</h3>
            <p>New keepers will appear here as they join.</p>
          </div>
        ) : (
          <div className="leaderboard-table-wrap">
            <table className="leaderboard-table">
              <caption className="sr-only">All players ranked by wins, then win rate</caption>
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Keeper &amp; fort</th>
                  <th scope="col">Wins</th>
                  <th scope="col">Win rate</th>
                  <th scope="col">Battles</th>
                  <th scope="col">
                    <span className="sr-only">Open profile</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.results.map((player) => (
                  <tr key={player.username} className={player.username === currentUsername ? 'is-current-player' : ''}>
                    <td>
                      <span className={`leaderboard-rank rank-${player.rank}`} aria-label={`Rank ${player.rank}`}>
                        {player.rank <= 3 && <Crown size={14} aria-hidden="true" />}
                        <b>{player.rank}</b>
                      </span>
                    </td>
                    <td>
                      <button className="leaderboard-player" onClick={() => onProfile(player.username)}>
                        <PlayerAvatar username={player.username} src={player.avatar_url} />
                        <span>
                          <strong>
                            {player.username}
                            {player.username === currentUsername && <small>You</small>}
                          </strong>
                          <span>{player.fort_name}</span>
                        </span>
                      </button>
                    </td>
                    <td className="leaderboard-wins">{communityNumber(player.stats.wins)}</td>
                    <td>{communityWinRate(player.stats)}</td>
                    <td>{communityNumber(player.stats.battles)}</td>
                    <td>
                      <button
                        className="community-icon-button"
                        aria-label={`View ${player.username}'s profile`}
                        onClick={() => onProfile(player.username)}
                      >
                        <ArrowRight size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.count > 0 && (
          <nav className="community-pagination" aria-label="Leaderboard pages">
            <p aria-live="polite">
              Page {data.page} of {Math.max(1, data.pages)} <span>· {communityNumber(data.count)} players</span>
            </p>
            <div>
              <button
                aria-label="Previous leaderboard page"
                disabled={loading || page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <button
                aria-label="Next leaderboard page"
                disabled={loading || page >= data.pages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </nav>
        )}
      </section>
      {!currentUsername && onClaimFort && <ClaimFortCTA onClaimFort={onClaimFort} />}
    </div>
  );
}
