import type {CSSProperties} from 'react';
import {Check, Compass, Flag, LockKeyhole, Swords} from 'lucide-react';

import type {Chapter, Edition} from './campaign';
import EditionCrest from './EditionCrest';

import './chapter-map.css';

const stops = [
  {x: 9, y: 70, mobileX: 25, mobileY: 14},
  {x: 28, y: 37, mobileX: 72, mobileY: 31},
  {x: 47, y: 64, mobileX: 28, mobileY: 48},
  {x: 66, y: 31, mobileX: 72, mobileY: 65},
  {x: 86, y: 50, mobileX: 30, mobileY: 82},
];

const routes = {
  desktop: [
    'M90 350 C110 285 205 305 210 235 S255 178 280 185',
    'M280 185 C345 175 332 290 390 292 S435 338 470 320',
    'M470 320 C535 300 525 214 585 232 S630 170 660 155',
    'M660 155 C734 106 748 224 790 214 S830 220 860 250',
  ],
  mobile: [
    'M250 70 C220 126 750 102 720 155',
    'M720 155 C735 215 245 179 280 240',
    'M280 240 C280 292 749 263 720 325',
    'M720 325 C700 385 285 351 300 410',
  ],
};

const mapCopy: Record<string, {title: string; detail: string}> = {
  oddwick: {
    title: 'The parade route',
    detail: 'Through a wonderfully peculiar world',
  },
  starfall: {
    title: 'An uncharted frontier',
    detail: 'Follow the signal beyond the stars',
  },
  'neon-nexus': {
    title: 'Into the machine',
    detail: 'Find your way to the heart of the Nexus',
  },
};

export default function ChapterMap({
  chapter,
  edition,
  selectedStage,
  onSelect,
}: {
  chapter: Chapter;
  edition: Edition;
  selectedStage: number | undefined;
  onSelect: (stage: number) => void;
}) {
  const copy = mapCopy[edition.id];
  return (
    <div className={`chapter-map ${chapter.completed ? 'is-conquered' : ''}`}>
      <img
        className="chapter-map-landscape"
        src={`/static/hearthfront/images/editions/${edition.id}-map.webp`}
        alt=""
        loading="lazy"
      />
      <div className="chapter-map-atmosphere" aria-hidden="true" />
      <div className="chapter-map-caption" aria-hidden="true">
        <span>
          CHAPTER {String(chapter.order).padStart(2, '0')} / {edition.name.toUpperCase()}
        </span>
        <strong>{copy?.title || 'Your next adventure'}</strong>
        <small>{copy?.detail}</small>
      </div>
      <div className="chapter-map-compass" aria-hidden="true">
        <span>N</span>
        <Compass strokeWidth={1} />
      </div>
      {Object.entries(routes).map(([layout, segments]) => (
        <svg
          className={`chapter-map-route route-${layout}`}
          viewBox="0 0 1000 500"
          preserveAspectRatio="none"
          aria-hidden="true"
          key={layout}
        >
          {segments.map((d, index) => (
            <g key={index} className={chapter.completed_stages > index ? 'is-traveled' : ''}>
              <path className="map-trail-shadow" d={d} />
              <path className="map-trail-edge" d={d} />
              <path className="map-trail-surface" d={d} />
              <path className="map-trail-marks" d={d} />
            </g>
          ))}
        </svg>
      ))}
      <ol className="chapter-map-stops" aria-label="Chapter stages">
        {chapter.stages.map((stage, index) => {
          const stop = stops[index];
          const next = stage.unlocked && !stage.completed;
          return (
            <li
              key={stage.number}
              className={`chapter-map-stop ${stage.completed ? 'is-complete' : next ? 'is-ready' : 'is-locked'} ${selectedStage === stage.number ? 'is-selected' : ''} ${stage.is_boss ? 'is-destination' : ''}`}
              style={
                {
                  '--stop-x': `${stop.x}%`,
                  '--stop-y': `${stop.y}%`,
                  '--stop-mobile-x': `${stop.mobileX}%`,
                  '--stop-mobile-y': `${stop.mobileY}%`,
                } as CSSProperties
              }
            >
              <button
                type="button"
                onClick={() => onSelect(stage.number)}
                aria-pressed={selectedStage === stage.number}
                aria-label={`Stage ${stage.number}: ${stage.name}. ${stage.completed ? 'Completed' : stage.unlocked ? 'Available' : 'Locked'}${stage.is_boss ? '. Boss battle. ' + (stage.completed ? edition.crest_name + ' earned' : 'Earn the ' + edition.crest_name) : ''}`}
              >
                {next && (
                  <span className="map-next-flag">
                    <Flag size={10} /> NEXT BATTLE
                  </span>
                )}
                <span className="map-stop-marker">
                  {stage.is_boss ? (
                    <EditionCrest editionId={edition.id} earned={edition.owned} size={65} />
                  ) : stage.completed ? (
                    <Check size={25} strokeWidth={2.5} />
                  ) : next ? (
                    <Swords size={24} />
                  ) : (
                    <span className="map-stop-numeral">{stage.number}</span>
                  )}
                  {stage.is_boss && stage.completed && <Check className="map-crest-check" size={18} />}
                </span>
                <span className="map-stop-label">
                  <span className="map-stop-eyebrow">
                    {stage.is_boss ? 'FINAL STAGE · THE CREST' : `STAGE ${stage.number}`}
                  </span>
                  <strong>{stage.name}</strong>
                  <small>
                    {stage.completed ? (
                      <>
                        <Check size={10} /> Victory saved
                      </>
                    ) : next ? (
                      'Ready for battle'
                    ) : (
                      <>
                        <LockKeyhole size={9} /> {stage.is_boss ? 'Your destination' : 'Unexplored'}
                      </>
                    )}
                  </small>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="chapter-map-legend" aria-hidden="true">
        <span>
          <i className="legend-complete" /> Conquered
        </span>
        <span>
          <i className="legend-ready" /> Next battle
        </span>
        <span>
          <i /> Unexplored
        </span>
      </div>
    </div>
  );
}
