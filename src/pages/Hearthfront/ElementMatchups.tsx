import {ArrowRight, Droplets, Flame, Leaf, Zap} from 'lucide-react';

import './element-matchups.css';

const elements = [
  {id: 'water', name: 'Water', Icon: Droplets},
  {id: 'fire', name: 'Fire', Icon: Flame},
  {id: 'nature', name: 'Nature', Icon: Leaf},
  {id: 'lightning', name: 'Lightning', Icon: Zap},
] as const;

/** Matches engine.ELEMENT_BEATS. The arrow points from attacker to weakness. */
export default function ElementMatchups() {
  return (
    <section className="battle-elements" aria-label="Elemental advantage and weakness">
      <div className="battle-elements-heading">
        <strong>Element advantage</strong>
        <span>+1 damage before Guard &amp; Ward</span>
      </div>
      <ul className="battle-element-pairs">
        {elements.map((attacker, index) => {
          const defender = elements[(index + 1) % elements.length];
          return (
            <li
              key={attacker.id}
              aria-label={`${attacker.name} is strong against ${defender.name}; ${defender.name} is weak to ${attacker.name}`}
            >
              <span data-element={attacker.id}>
                <attacker.Icon size={16} aria-hidden="true" />
                {attacker.name}
              </span>
              <ArrowRight size={15} aria-label="beats" />
              <span data-element={defender.id}>
                <defender.Icon size={16} aria-hidden="true" />
                {defender.name}
              </span>
            </li>
          );
        })}
      </ul>
      <small>Arrows mean “strong against.” Other matchups deal normal damage.</small>
    </section>
  );
}
