import {type CSSProperties, useState} from 'react';

import {cardImageSources} from './cardImageSources';
import {characterPortraits, itemPortraits} from './characterPortraits';
import {worldImageSources} from './worldImageSources';

import './character-art.css';

export function FortArt({
  className = '',
  src,
  name,
  sizes = '(max-width: 740px) calc(100vw - 40px), (max-width: 980px) calc(100vw - 50px), (max-width: 1200px) calc(100vw - 64px), (max-width: 1440px) calc(100vw - 96px), 1344px',
}: {
  className?: string;
  src?: string | null;
  name?: string;
  sizes?: string;
}) {
  const [useOriginal, setUseOriginal] = useState(false);
  const hero = worldImageSources('woodland-keep-hero.png');
  const mobile = worldImageSources('player-fort.png');
  return (
    <picture className="fort-world-picture">
      {!src && (
        <>
          {!useOriginal && (
            <source
              media="(max-width: 650px)"
              type="image/webp"
              srcSet={mobile.srcSet}
              sizes={sizes}
              width={mobile.width}
              height={mobile.height}
            />
          )}
          <source media="(max-width: 650px)" srcSet={mobile.original} width={mobile.width} height={mobile.height} />
          {!useOriginal && <source type="image/webp" srcSet={hero.srcSet} sizes={sizes} />}
        </>
      )}
      <img
        className={`fort-world-art ${className}`}
        src={src || hero.original}
        alt={
          src ? `${name || 'Your stronghold'}` : 'A lantern-lit stone keep standing watch over a misty woodland valley'
        }
        width={hero.width}
        height={hero.height}
        fetchPriority="high"
        decoding="async"
        onError={!src && !useOriginal ? () => setUseOriginal(true) : undefined}
      />
    </picture>
  );
}
interface CharacterArtProps {
  name: string;
  element?: string;
  item?: boolean;
  sizes?: string;
}

// Short characters sit lower in their square illustrations. Other portraits
// favor the top of the artwork so hats, ears, and crowns stay in the frame.
const portraitFocus: Record<string, string> = {
  'Meatball Jones': '50% 50%',
  'Dinky the Donut': '50% 50%',
};

function CharacterPortrait({filename, element, item, name, sizes}: CharacterArtProps & {filename: string}) {
  const [fallback, setFallback] = useState<'original' | 'illustration' | null>(null);
  const sources = cardImageSources(filename, item);
  if (fallback === 'illustration') return <IllustratedCharacterArt element={element} item={item} name={name} />;
  return (
    <img
      className="character-art character-portrait"
      style={
        {
          '--portrait-focus': portraitFocus[name] || (item ? '50% 40%' : '50% 0%'),
        } as CSSProperties
      }
      src={fallback === 'original' ? sources.original : sources.src}
      srcSet={fallback ? undefined : sources.srcSet}
      // Lazy images can use their measured width in browsers supporting auto
      // sizes; the fallback matches the typical collection card on older ones.
      sizes={sizes || 'auto, (max-width: 740px) 50vw, 280px'}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading="lazy"
      decoding="async"
      width={1448}
      height={1086}
      onError={() => setFallback(!fallback && sources.srcSet ? 'original' : 'illustration')}
    />
  );
}

export function CharacterArt({element, item, name, sizes}: CharacterArtProps) {
  const filename = item ? itemPortraits[name] : characterPortraits[name];
  return filename ? (
    <CharacterPortrait key={filename} element={element} filename={filename} item={item} name={name} sizes={sizes} />
  ) : (
    <IllustratedCharacterArt element={element} item={item} name={name} />
  );
}

function IllustratedCharacterArt({name, element = 'Nature', item = false}: Omit<CharacterArtProps, 'sizes'>) {
  const seed = [...name].reduce((s, c) => s + c.charCodeAt(0), 0);
  const color =
    (
      {
        Nature: '#71845e',
        Water: '#658f95',
        Fire: '#ae7453',
        Lightning: '#897a9c',
      } as Record<string, string>
    )[element.charAt(0).toUpperCase() + element.slice(1)] || '#71845e';
  const isGoose = name.includes('Goose');
  const isBear = name.includes('Bear');
  const dragon = name.includes('Dragon');
  const cow = name.includes('Cow');
  const lich = name.includes('Lich');
  return (
    <svg viewBox="0 0 240 184" className="character-art" aria-hidden="true">
      <rect width="240" height="184" fill={color} />
      <circle cx="155" cy="62" r="60" fill="#fff5c7" opacity=".12" />
      <path d="M0 155 28 110 54 139 86 91 123 141 169 83 204 128 240 100v84H0Z" fill="#193c32" opacity=".25" />
      <path d="M0 170q75-49 122-13t118-4v31H0" fill="#203d32" opacity=".3" />
      <g fill="#e9dba8" opacity=".45">
        <path d="m35 42 2 5 5 2-5 2-2 5-2-5-5-2 5-2Zm166 51 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
        <circle cx="182" cy="26" r="2" />
        <circle cx="55" cy="88" r="2" />
      </g>
      {item ? (
        <g>
          <path d="M99 44h43v23l19 28q5 8 5 23v24q-2 17-19 17H94q-17 0-19-17v-24q0-15 6-23l18-28Z" fill="#dfdcc1" />
          <path
            d="M82 106h77v34q-2 14-15 14H97q-13 0-15-14Z"
            fill={name.includes('Rage') ? '#bb654d' : name.includes('Ward') ? '#7a89b7' : '#80a379'}
          />
          <path d="M98 41h46v13H98Z" fill="#795742" />
          <path d="m121 109-12 19h10v16l14-23h-12Z" fill="#f6e7ae" />
          <path d="M91 99v35" stroke="white" strokeWidth="5" opacity=".4" />
        </g>
      ) : isGoose ? (
        <g>
          <ellipse cx="118" cy="137" rx="53" ry="34" fill="#e8e4cc" />
          <path d="M135 144q33-35 6-61-17-37 6-47 25-4 27 13l-10 25q-12 11 6 52Z" fill="#f5edd5" />
          <path d="m173 49 25 8-28 9Z" fill="#d7a744" />
          <circle cx="161" cy="49" r="3" fill="#293c35" />
          <path d="m152 41 14 1" stroke="#293c35" strokeWidth="3" />
          <path d="m82 130 40 4-19 18Z" fill="#d2d2b9" />
          <path d="m108 165-7 15m34-15 6 15" stroke="#d9a046" strokeWidth="5" />
        </g>
      ) : isBear ? (
        <g>
          <circle cx="88" cy="67" r="18" fill="#655543" />
          <circle cx="155" cy="67" r="18" fill="#655543" />
          <path d="M61 184v-57q1-71 61-74 58 5 58 74v57Z" fill="#79634b" />
          <ellipse cx="121" cy="117" rx="33" ry="28" fill="#bfa580" />
          <ellipse cx="121" cy="107" rx="13" ry="9" fill="#34372e" />
          <circle cx="95" cy="89" r="4" fill="#28392f" />
          <circle cx="148" cy="89" r="4" fill="#28392f" />
          <path d="m105 133 16 5 15-5" fill="none" stroke="#564935" strokeWidth="3" />
        </g>
      ) : dragon ? (
        <g>
          <path d="m91 151-58-10 4-71 55 39m59 42 53-10-5-71-56 39" fill="#874737" />
          <path d="m99 91-5-34 22 14 27-13 2 35q30 39 13 89H78q-12-54 21-91Z" fill="#b58359" />
          <path d="m99 67-10-22 25 20m23 0 20-20-7 28" fill="#e3c89b" />
          <path d="m102 100 12 3m21 0 12-5" stroke="#283c33" strokeWidth="5" />
          <path d="m106 125 32-4-10 15Z" fill="#4d3f32" />
          <path d="m101 158 21-12 25 13-25 12Z" fill="#d4b77f" />
        </g>
      ) : (
        <g>
          <path d="M55 184v-28q3-43 65-45 61 2 66 45v28Z" fill={lich ? '#4c4e60' : seed % 2 ? '#414f3b' : '#6d523b'} />
          <path d="m83 124 37 44 39-44-40-10Z" fill="#c5ab75" />
          <path d="M91 54q24-24 56 0l7 29q-2 39-34 40-31-3-34-41Z" fill={lich ? '#c1c8a7' : '#d6ae81'} />
          <ellipse cx="85" cy="82" rx="7" ry="12" fill={lich ? '#c1c8a7' : '#d6ae81'} />
          <ellipse cx="154" cy="82" rx="7" ry="12" fill={lich ? '#c1c8a7' : '#d6ae81'} />
          <path
            d="M87 67q-3-40 34-42 32 0 38 38l-19-15-32 12Z"
            fill={name.includes('Dale') ? '#d8d6be' : name.includes('Tiffany') ? '#b7653f' : '#514837'}
          />
          <circle cx="106" cy="81" r="3" fill="#354236" />
          <circle cx="135" cy="81" r="3" fill="#354236" />
          <path d="m113 101 15 1" stroke="#6d5340" strokeWidth="3" strokeLinecap="round" />
          {(name.includes('Gnome') || name.includes('Witch')) && (
            <>
              <path d="m66 61 57-60 38 60Z" fill={name.includes('Gnome') ? '#b76749' : '#454352'} />
              <path d="M65 58h100v9H65Z" fill="#c39b60" />
            </>
          )}
          {(name.includes('Dwarf') || name.includes('Dale') || name.includes('Gnome')) && (
            <path
              d="m89 94 14 13 16-3 17 3 16-15-6 36-26 24-25-24Z"
              fill={name.includes('Dwarf') ? '#976743' : '#d5d4ba'}
            />
          )}
          <path d="M174 181V92" stroke="#87653e" strokeWidth="7" />
          {name === 'Kevin' ? (
            <path d="M163 66v24h23V66m-12 0v30" fill="none" stroke="#c6c3a4" strokeWidth="5" />
          ) : name.includes('Howard') ? (
            <g transform="rotate(8 162 144)">
              <rect x="145" y="125" width="42" height="53" rx="3" fill="#94724c" />
              <path d="M153 132h27v38h-27Z" fill="#e0c994" />
              <path d="M159 143h14m-14 8h14m-14 8h14" stroke="#887657" strokeWidth="2" />
            </g>
          ) : (
            <path
              d="m161 82 15-23 16 23-15 19Z"
              fill={
                element === 'Fire'
                  ? '#e8b465'
                  : element === 'Water'
                    ? '#aed1c2'
                    : element === 'Lightning'
                      ? '#c6b6d2'
                      : '#c2c99d'
              }
            />
          )}
        </g>
      )}
      {cow && (
        <g transform="translate(20 30) scale(.7)">
          <ellipse cx="51" cy="169" rx="41" ry="32" fill="#e2dfc9" />
          <path d="m15 146-11-12 25 1m44 0 25-1-10 17" fill="#ded1a7" />
          <ellipse cx="51" cy="182" rx="27" ry="16" fill="#c49985" />
          <circle cx="33" cy="160" r="4" fill="#354035" />
          <circle cx="68" cy="160" r="4" fill="#354035" />
        </g>
      )}
      <path d="M0 180q58-12 98-4t142-3v11H0Z" fill="#233d30" opacity=".35" />
    </svg>
  );
}
