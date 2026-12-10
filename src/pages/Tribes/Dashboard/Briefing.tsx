import {useId} from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Hammer,
  Landmark,
  ListChecks,
  LucideIcon,
  MessageCircle,
  Store,
} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import {palette} from '../theme';

import {briefing, BRIEFING_LINES, BriefingItem, FirstStep, Signal} from './model';
import * as S from './Styles';
import useWelcome from './useWelcome';

const MOVE_ICONS: Record<string, LucideIcon> = {
  buildings: Hammer,
  country: Landmark,
  guide: BookOpen,
  hello: MessageCircle,
  market: Store,
  queue: ListChecks,
};

// How a line is announced to someone who cannot see the color of its mark
const SPOKEN: Record<Signal, string> = {
  alert: 'Needs you now: ',
  good: '',
  plain: 'Next move: ',
  warn: 'Needs you soon: ',
};

// The conversations sit further down the overview. Opening them from here lands on the field a message is typed in.
const openChat = () => {
  const chat = document.getElementById('messages');
  chat?.scrollIntoView?.({behavior: 'smooth', block: 'start'});
  chat?.querySelector('textarea')?.focus({preventScroll: true});
};

// The card at the top of the overview. It lists what needs this player now, the most pressing first, and fills up to
// three lines with good next moves. A citizen's first visit gets a welcome and three first steps instead, until their
// first work is queued.
const Briefing = ({canPlay, go, now, state, tribe}: TribesPanelProps) => {
  const titleId = useId();
  const welcome = useWelcome(state, canPlay);
  if (!tribe) return null;

  const open = (section: string) => {
    if (section === 'messages') return openChat();
    if (section === 'guide') welcome.onGuide();
    go?.(section);
  };

  // The gold button marks the step to take next
  const nextStep = welcome.steps.find((step) => !step.done);

  const renderStep = (step: FirstStep, index: number) => (
    <S.BriefLine $done={step.done} key={step.key}>
      <S.BriefMark $signal={step.done ? 'good' : 'plain'} aria-hidden>
        {step.done ? <Check size={14} strokeWidth={3} /> : index + 1}
      </S.BriefMark>
      <S.BriefText>
        <strong>{step.headline}</strong> {step.detail}
      </S.BriefText>
      {step.done ? (
        <S.BriefDone>
          <Check aria-hidden size={14} /> Done
        </S.BriefDone>
      ) : (
        <S.Button
          $secondary={step !== nextStep}
          $size="small"
          $variant={step === nextStep ? 'accent' : undefined}
          onClick={() => open(step.action.section)}
        >
          {step.action.text}
        </S.Button>
      )}
    </S.BriefLine>
  );

  if (welcome.showing)
    return (
      <S.Card $dark aria-labelledby={titleId}>
        <S.BriefHead>
          <S.Eyebrow $light style={{margin: 0}}>
            Your first visit
          </S.Eyebrow>
          <S.BriefSkip onClick={welcome.onSkip} type="button">
            Skip
          </S.BriefSkip>
        </S.BriefHead>
        <h2 id={titleId}>
          Welcome to {tribe.name}
          {state.viewer ? `, ${state.viewer.username}` : ''}.
        </h2>
        <S.BriefIntro>
          You now share this country’s land, warehouse, food store and treasury with its other citizens. Three good
          first steps:
        </S.BriefIntro>
        <S.Brief>{welcome.steps.map(renderStep)}</S.Brief>
      </S.Card>
    );

  const {items, needs} = briefing(state, tribe, now, canPlay, welcome.leftover);
  const urgent = items.some((item) => item.signal === 'alert');
  const hidden = needs - Math.min(needs, BRIEFING_LINES);
  let status = 'All caught up';
  if (needs) status = needs === 1 ? '1 thing needs you' : `${needs} things need you`;

  const renderItem = (item: BriefingItem, index: number) => {
    const Icon = MOVE_ICONS[item.key] ?? ArrowRight;
    return (
      <S.BriefLine key={item.key}>
        <S.BriefMark $signal={item.signal} aria-hidden>
          {item.signal === 'plain' ? <Icon size={14} /> : index + 1}
        </S.BriefMark>
        <S.BriefText>
          <span className="sr-only">{SPOKEN[item.signal]}</span>
          <strong>{item.headline}</strong> {item.detail}
        </S.BriefText>
        <S.Button
          $secondary={index > 0}
          $size="small"
          $variant={index === 0 ? 'accent' : undefined}
          onClick={() => open(item.action.section)}
        >
          {item.action.text}
          {index === 0 && <ArrowRight aria-hidden size={14} />}
        </S.Button>
      </S.BriefLine>
    );
  };

  return (
    <S.Card $dark aria-labelledby={titleId}>
      <S.BriefHead>
        <S.BriefTitle id={titleId}>
          {needs > 0 && <S.Live $color={urgent ? palette.ember : undefined} aria-hidden />}
          {tribe.name} · {status}
        </S.BriefTitle>
        {hidden > 0 && <S.BriefNote>Top {BRIEFING_LINES} shown</S.BriefNote>}
      </S.BriefHead>
      <S.Brief>{items.map(renderItem)}</S.Brief>
    </S.Card>
  );
};

export default Briefing;
