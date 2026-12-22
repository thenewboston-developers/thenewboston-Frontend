import {lazy, Suspense, useState} from 'react';
import {UserPlus} from 'lucide-react';
import styled from 'styled-components';

import {hub} from 'pages/Games/theme';
import {fonts} from 'styles';
import {analyticsTarget} from 'utils/analyticsAttributes';

const InviteDialog = lazy(() => import('./InviteDialog'));

const Trigger = styled.button`
  align-items: center;
  background: ${hub.green};
  border: 1px solid #04281a24;
  border-radius: 24px;
  color: ${hub.greenInk};
  cursor: pointer;
  display: inline-flex;
  font-family: ${fonts.family.navigation};
  font-size: 14px;
  font-weight: ${fonts.weight.bold};
  gap: 8px;
  justify-content: center;
  min-height: 44px;
  padding: 0 16px;
  white-space: nowrap;

  &:focus-visible {
    outline: 3px solid #5082ee;
    outline-offset: 3px;
  }

  &:hover {
    background: #69edb6;
  }
`;

const GameInvite = ({className, game}: {className?: string; game?: string}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Trigger
        {...analyticsTarget('invite_a_friend')}
        aria-haspopup="dialog"
        className={className}
        onClick={() => setOpen(true)}
        type="button"
      >
        <UserPlus aria-hidden="true" size={18} />
        Invite a friend
      </Trigger>
      {open && (
        <Suspense fallback={<span role="status">Opening…</span>}>
          <InviteDialog close={() => setOpen(false)} game={game} />
        </Suspense>
      )}
    </>
  );
};

export default GameInvite;
