import {useLayoutEffect, useRef, useState} from 'react';
import {ArrowLeftRight, CircleHelp, Landmark, Rocket, Wallet} from 'lucide-react';

import {ANALYTICS_SCROLL_ROOT_SELECTOR} from 'utils/analyticsAttributes';

import * as S from './Styles';

const SECTIONS = [
  {id: 'guide-currency', icon: Rocket, label: 'Getting started', short: 'Start'},
  {id: 'guide-wallet', icon: Wallet, label: 'Your wallet', short: 'Wallet'},
  {id: 'guide-trading', icon: ArrowLeftRight, label: 'Trading', short: 'Trading'},
  {id: 'guide-external', icon: Landmark, label: 'Deposits & withdrawals', short: 'Transfers'},
  {id: 'guide-questions', icon: CircleHelp, label: 'FAQ', short: 'FAQ'},
];

const GuideNavigation = () => {
  const [current, setCurrent] = useState(SECTIONS[0].id);
  const nav = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const bar = nav.current;
    const root = bar?.closest(ANALYTICS_SCROLL_ROOT_SELECTOR);
    if (!bar || !root) return;

    // The browser may have tried to follow a shared link before the lazy route finished loading.
    const sections = SECTIONS.map(({id}) => document.getElementById(id)!);
    const target = sections.find(({id}) => `#${id}` === window.location.hash);
    if (target) target.scrollIntoView();
    else root.scrollTop = 0;

    const updateCurrent = () => {
      const atEnd = root.scrollTop > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 1;
      const top = bar.getBoundingClientRect().bottom + 1;
      const active = atEnd ? sections.at(-1) : sections.find((section) => section.getBoundingClientRect().bottom > top);
      setCurrent(active?.id ?? SECTIONS[0].id);
    };

    updateCurrent();
    root.addEventListener('scroll', updateCurrent);
    window.addEventListener('resize', updateCurrent);
    return () => {
      root.removeEventListener('scroll', updateCurrent);
      window.removeEventListener('resize', updateCurrent);
    };
  }, []);

  return (
    <S.Navigation aria-label="Guide sections" ref={nav}>
      {SECTIONS.map(({icon: Icon, id, label, short}) => (
        <a aria-current={current === id ? 'location' : undefined} href={`#${id}`} key={id}>
          <Icon aria-hidden size={18} />
          <span>{label}</span>
          <span>{short}</span>
        </a>
      ))}
    </S.Navigation>
  );
};

export default GuideNavigation;
