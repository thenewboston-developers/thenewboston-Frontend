import {KeyboardEvent, TouchEvent, useEffect, useMemo, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {ThemeProvider} from 'styled-components';

import {getFeaturedCurrencies} from 'api/featuredCurrencies';
import {getSelf} from 'selectors/state';
import {FeaturedCurrency, SFC} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';

import Panel from './Panel';
import * as S from './Styles';
import {getRememberedFeaturedCurrencies, rememberFeaturedCurrencies, ShowcaseTheme} from './utils';

interface ShowcaseProps {
  featuredCurrencies: FeaturedCurrency[];
}

// A swipe has to be this long, and this much more sideways than up or down, to change the currency
const SWIPE_DISTANCE = 48;
const SWIPE_RATIO = 1.5;

const prefersReducedMotion = (): boolean => {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/*
 * The featured currencies, one of them on show at a time. The showcase moves on by itself until the visitor takes
 * over (picks a currency or pauses it), and it waits while it is being read, used or out of view.
 */
const Showcase: SFC<ShowcaseProps> = ({className, featuredCurrencies}) => {
  const count = featuredCurrencies.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isOnHold, setIsOnHold] = useState(false);
  const [isRotating, setIsRotating] = useState(() => count > 1 && !prefersReducedMotion());
  const containerRef = useRef<HTMLElement>(null);
  const contentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shouldFocusRef = useRef(false);
  const theme = useMemo((): ShowcaseTheme => ({featuredCurrencyCount: count}), [count]);
  const touchStartRef = useRef<{x: number; y: number} | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    let isInView = true;
    const update = () => setIsOnHold(!isInView || document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        update();
      },
      {threshold: 0.4},
    );

    observer.observe(container);
    document.addEventListener('visibilitychange', update);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  // The strip that was pressed is gone once its panel is open, so what the panel says takes over the focus
  useEffect(() => {
    if (!shouldFocusRef.current) return;

    shouldFocusRef.current = false;
    contentRefs.current[activeIndex]?.focus({preventScroll: true});
  }, [activeIndex]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    if (event.key === 'ArrowLeft') show(activeIndex - 1, true);
    else if (event.key === 'ArrowRight') show(activeIndex + 1, true);
    else return;

    event.preventDefault();
  };

  const handleRotationEnd = () => {
    setActiveIndex((index) => (index + 1) % count);
  };

  const handleRotationToggle = () => {
    setIsRotating((value) => !value);
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const touch = event.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;

    const distanceX = touch.clientX - start.x;
    const distanceY = touch.clientY - start.y;
    if (Math.abs(distanceX) < SWIPE_DISTANCE || Math.abs(distanceX) < Math.abs(distanceY) * SWIPE_RATIO) return;

    show(activeIndex + (distanceX < 0 ? 1 : -1));
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    touchStartRef.current = event.touches.length === 1 && touch ? {x: touch.clientX, y: touch.clientY} : null;
  };

  // The visitor has chosen, so the showcase stays on that currency until it is started again
  const show = (index: number, shouldFocus = false) => {
    shouldFocusRef.current = shouldFocus;
    setActiveIndex((index + count) % count);
    setIsRotating(false);
  };

  const renderRail = () => {
    if (count < 2) return null;

    return (
      <S.Rail aria-label="Choose a featured currency" role="group">
        {featuredCurrencies.map(({currency, id}, index) => (
          <S.RailButton
            $isActive={index === activeIndex}
            aria-label={`Show ${currency.ticker}`}
            aria-pressed={index === activeIndex}
            key={id}
            onClick={() => show(index)}
            type="button"
            {...analyticsTarget('featured currency tab')}
          >
            <img alt="" src={currency.logo} />
            <span>{currency.ticker}</span>
          </S.RailButton>
        ))}
      </S.Rail>
    );
  };

  return (
    <ThemeProvider theme={theme}>
      <S.Container
        aria-label="Featured currencies"
        aria-roledescription="carousel"
        className={className}
        ref={containerRef}
        {...analyticsArea('featured currencies')}
      >
        <S.Stage
          $count={count}
          aria-live={isRotating ? 'off' : 'polite'}
          onKeyDown={count > 1 ? handleKeyDown : undefined}
          onTouchEnd={count > 1 ? handleTouchEnd : undefined}
          onTouchStart={count > 1 ? handleTouchStart : undefined}
        >
          {featuredCurrencies.map((featuredCurrency, index) => (
            <Panel
              contentRef={(element) => {
                contentRefs.current[index] = element;
              }}
              count={count}
              featuredCurrency={featuredCurrency}
              index={index}
              isActive={index === activeIndex}
              isOnHold={isOnHold}
              isRotating={isRotating}
              key={featuredCurrency.id}
              onRotationEnd={handleRotationEnd}
              onRotationToggle={handleRotationToggle}
              onSelect={() => show(index, true)}
            />
          ))}
        </S.Stage>
        {renderRail()}
      </S.Container>
    </ThemeProvider>
  );
};

// The currencies the page puts on show. Which ones, in which order and with which words is decided in the admin of
// the API. The page works without them, so a request that fails only leaves the showcase out
const FeaturedCurrencies: SFC = ({className}) => {
  const viewer = useSelector(getSelf).id || 0;
  const [featuredCurrencies, setFeaturedCurrencies] = useState(() => getRememberedFeaturedCurrencies(viewer));
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    (async () => {
      try {
        const results = await getFeaturedCurrencies();
        if (!isCurrent) return;

        rememberFeaturedCurrencies(viewer, results);
        setFeaturedCurrencies(results);
      } catch (error) {
        if (isCurrent) setHasFailed(true);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [viewer]);

  if (!featuredCurrencies) {
    if (hasFailed) return null;

    return (
      <S.Container aria-hidden="true" className={className}>
        <S.Placeholder />
      </S.Container>
    );
  }

  if (!featuredCurrencies.length) return null;

  // A showcase of other currencies starts over, with the first of them
  const key = featuredCurrencies.map(({id}) => id).join('-');

  return <Showcase className={className} featuredCurrencies={featuredCurrencies} key={key} />;
};

export default FeaturedCurrencies;
