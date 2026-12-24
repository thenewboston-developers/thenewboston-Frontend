import {useEffect, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Flag,
  Heart,
  Layers3,
  Shield,
  Skull,
  Swords,
  Trophy,
} from 'lucide-react';

import {api, type CardData, type Match, type Side} from './api';
import {CharacterArt} from './Art';
import {ElementIcon} from './Card';
import CombatHistory from './CombatHistory';
import {communityDate, communityError} from './community';
import PlayerAvatar from './PlayerAvatar';

import './battle-review.css';

type PublicSide = Omit<Side, 'hand'>;
interface PublicBattleReview extends Omit<Match, 'sides'> {
  read_only: true;
  created_at: string;
  finished_at: string | null;
  player: {
    username: string;
    fort_name: string;
    avatar_url: string | null;
    fort_image_url: string | null;
  };
  sides: {player: PublicSide; opponent: PublicSide};
}

function ReviewCard({card}: {card: CardData}) {
  return (
    <article className={`review-card review-element-${card.element?.toLowerCase() || 'item'}`}>
      <div className="review-card-art">
        <CharacterArt name={card.name} element={card.element} item={card.type === 'item'} />
        <span className="review-card-element">
          <ElementIcon element={card.element} />
          <span className="sr-only">{card.element || 'Item'}</span>
        </span>
        {card.type === 'character' && <span className="review-card-level">LV {card.level}</span>}
      </div>
      <div className="review-card-info">
        <h4>{card.name}</h4>
        {card.type === 'character' ? (
          <div className="review-card-stats">
            <span title="Attack">
              <Swords size={12} aria-hidden="true" />
              {card.effective_attack ?? card.attack}
              <span className="sr-only"> attack</span>
            </span>
            <span title="Health">
              <Heart size={12} aria-hidden="true" />
              {Math.max(0, card.health)}/{card.max_health}
              <span className="sr-only"> health</span>
            </span>
          </div>
        ) : (
          <p>Used {card.item_type || 'item'}</p>
        )}
      </div>
    </article>
  );
}

function ReviewFort({
  name,
  owner,
  side,
  board,
  image,
}: {
  name: string;
  owner: string;
  side: 'player' | 'opponent';
  board: PublicSide;
  image?: string | null;
}) {
  return (
    <section className={`review-fort review-fort-${side}`}>
      <img
        className="review-fort-image"
        src={image || `/static/hearthfront/images/world/${side === 'player' ? 'player' : 'enemy'}-fort.png`}
        alt=""
      />
      <div className="review-fort-info">
        <span>{owner}</span>
        <h3>{name}</h3>
        <p>
          <Heart size={13} aria-hidden="true" />
          <strong>{Math.max(0, board.fort)}</strong> fort HP remaining
        </p>
      </div>
      <div className="review-fort-counts">
        <span>
          <Layers3 size={12} aria-hidden="true" /> {board.deck_count} in deck
        </span>
        <span>{board.hand_count || 0} in hand</span>
      </div>
    </section>
  );
}

function ReviewReserves({board, name}: {board: PublicSide; name: string}) {
  const zones = [
    {label: 'Retreated', cards: board.bench, Icon: Flag},
    {label: 'Fallen', cards: board.fallen || [], Icon: Skull},
    {label: 'Items used', cards: board.spent, Icon: Layers3},
  ];
  const count = zones.reduce((sum, zone) => sum + zone.cards.length, 0);
  return (
    <details className="review-reserves">
      <summary>
        <span>{name} · Battle record</span>
        <span>
          {count} card{count === 1 ? '' : 's'}
        </span>
      </summary>
      <div className="review-reserve-content">
        {zones.map(({label, cards, Icon}) => (
          <section key={label}>
            <h4>
              <Icon size={14} aria-hidden="true" /> {label} <span>{cards.length}</span>
            </h4>
            {cards.length ? (
              <div className="review-reserve-cards">
                {cards.map((card) => (
                  <ReviewCard key={card.id} card={card} />
                ))}
              </div>
            ) : (
              <p className="review-zone-empty">None in this battle.</p>
            )}
          </section>
        ))}
      </div>
    </details>
  );
}

export function BattleReview({battle, onProfile}: {battle: PublicBattleReview; onProfile: (username: string) => void}) {
  const {username} = battle.player;
  const opponent = battle.opponent_name || 'The woodland outpost';
  const outcome = battle.winner === 'player' ? 'victory' : battle.winner === 'opponent' ? 'defeat' : 'draw';
  const OutcomeIcon = outcome === 'victory' ? Trophy : outcome === 'defeat' ? Shield : Flag;
  const attacks = battle.log.filter((event) => event.type === 'attack').length;
  // CombatHistory indexes played cards only. Empty arrays satisfy its own-match
  // shape without fetching or claiming access to either player's hidden hand.
  const history: Match = {
    ...battle,
    sides: {
      player: {...battle.sides.player, hand: []},
      opponent: {...battle.sides.opponent, hand: []},
    },
  };
  return (
    <div className="battle-review-page">
      <div className="review-navigation">
        <button type="button" className="text-button" onClick={() => onProfile(username)}>
          <ArrowLeft size={15} /> {username}'s profile
        </button>
        <span>
          <BookOpen size={13} /> Past battle · Read only
        </span>
      </div>

      <header className={`review-hero review-${outcome}`}>
        <div className="review-outcome-icon">
          <OutcomeIcon size={30} strokeWidth={1.4} />
        </div>
        <div className="review-hero-copy">
          <span className="review-eyebrow">BATTLE ARCHIVE</span>
          <h1>{outcome === 'victory' ? 'Victory' : outcome === 'defeat' ? 'Defeat' : 'A hard-fought draw'}</h1>
          <p>
            {outcome === 'draw'
              ? `${username} and ${opponent} ended in a draw.`
              : `${outcome === 'victory' ? username : opponent} prevailed in this battle.`}
          </p>
          <div className="review-battle-meta">
            <span>
              <CalendarDays size={13} /> {communityDate(battle.finished_at || battle.created_at, true)}
            </span>
            <span>Round {battle.round}</span>
            <span>
              <Swords size={13} /> {attacks} attack{attacks === 1 ? '' : 's'}
            </span>
          </div>
        </div>
        <button className="review-player-link" type="button" onClick={() => onProfile(username)}>
          <PlayerAvatar username={username} src={battle.player.avatar_url} size={38} />
          <span>
            <small>PLAYER</small>
            <strong>{username}</strong>
          </span>
          <ArrowRight size={15} />
        </button>
      </header>

      {battle.chapter_name && (
        <div className="review-chapter-context">
          <Flag size={15} />
          <strong>{battle.chapter_name}</strong>
          <span>
            Stage {battle.stage_number} · {battle.stage_name}
          </span>
        </div>
      )}

      <div className="review-layout">
        <div className="review-battlefield">
          <header className="review-section-heading">
            <div>
              <h2>The final battlefield</h2>
              <p>See who stood, who fell, and how the battle unfolded.</p>
            </div>
            <span>
              <Shield size={13} /> Battle complete
            </span>
          </header>
          <div className="review-forts">
            <ReviewFort
              name={battle.player.fort_name}
              owner={username}
              side="player"
              board={battle.sides.player}
              image={battle.player.fort_image_url}
            />
            <ReviewFort name={opponent} owner="AI OPPONENT" side="opponent" board={battle.sides.opponent} />
          </div>
          <div className="review-lane-intro">
            <span>AI opponent</span>
            <small className="review-scroll-hint">Swipe to see all four lanes</small>
          </div>
          <div className="review-lanes-scroll" role="region" tabIndex={0} aria-label="Final battlefield, four lanes">
            <div className="review-lanes">
              {Array.from({length: 4}, (_, lane) => (
                <section className="review-lane" key={lane} aria-label={`Lane ${lane + 1}`}>
                  {battle.sides.opponent.lanes[lane] ? (
                    <ReviewCard card={battle.sides.opponent.lanes[lane]!} />
                  ) : (
                    <div className="review-empty-lane">
                      <Shield size={22} />
                      <span>Lane open</span>
                    </div>
                  )}
                  <div className="review-lane-number">
                    <Swords size={13} /> LANE {lane + 1}
                  </div>
                  {battle.sides.player.lanes[lane] ? (
                    <ReviewCard card={battle.sides.player.lanes[lane]!} />
                  ) : (
                    <div className="review-empty-lane">
                      <Shield size={22} />
                      <span>Lane open</span>
                    </div>
                  )}
                </section>
              ))}
            </div>
          </div>
          <div className="review-lane-footer">
            <span>{username}</span>
            <small>Final card stats include any levels earned in this battle.</small>
          </div>
          <ReviewReserves name={username} board={battle.sides.player} />
          <ReviewReserves name="AI opponent" board={battle.sides.opponent} />
          <p className="review-privacy-note">
            Unplayed cards stay hidden. This is a saved battle; reviewing it does not change any cards or progress.
          </p>
        </div>
        <CombatHistory key={battle.id} match={history} playerName={username} />
      </div>
    </div>
  );
}

export default function BattleReviewPage({
  battleId,
  onProfile,
}: {
  battleId: string;
  onProfile: (username: string) => void;
}) {
  const [loaded, setLoaded] = useState<{
    requestId: string;
    battle: PublicBattleReview;
  } | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setError('');
    setLoaded(null);
    api<PublicBattleReview>(`battles/${encodeURIComponent(battleId)}`)
      .then((result) => {
        if (!cancelled) setLoaded({requestId: battleId, battle: result});
      })
      .catch((cause) => {
        if (!cancelled) setError(communityError(cause));
      });
    return () => {
      cancelled = true;
    };
  }, [battleId, attempt]);

  if (error)
    return (
      <section className="empty-state review-unavailable" role="alert">
        <BookOpen size={30} />
        <h1>Battle unavailable</h1>
        <p>{error}</p>
        <div>
          <button type="button" className="button secondary" onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </button>
          <a className="button primary" href="#leaderboard">
            Find a player
          </a>
        </div>
      </section>
    );
  if (!loaded || loaded.requestId !== battleId)
    return (
      <div className="review-loading" role="status">
        <BookOpen size={28} />
        <p>Opening the battle archive…</p>
      </div>
    );
  return <BattleReview battle={loaded.battle} onProfile={onProfile} />;
}
