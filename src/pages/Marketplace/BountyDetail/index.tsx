import {ReactNode, useCallback, useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import {useParams} from 'react-router-dom';
import {mdiShieldCheckOutline} from '@mdi/js';
import MdiIcon from '@mdi/react';

import {BountyTransition, getBounty, performBountyTransition, withdrawBountyApplication} from 'api/marketplace';
import Avatar from 'components/Avatar';
import Badge from 'components/Badge';
import {ButtonColor} from 'components/Button';
import Callout, {CalloutType} from 'components/Callout';
import {ToastType} from 'enums';
import {useIsAuthenticated, useRequireAuthentication} from 'hooks';
import {getSelf} from 'selectors/state';
import {SFC} from 'types';
import {Bounty} from 'types/marketplace';
import {
  APPLICATION_STATUS_LABELS,
  BOUNTY_CATEGORY_LABELS,
  BOUNTY_DIFFICULTY_LABELS,
  BOUNTY_STATUS_LABELS,
  formatDate,
  formatDateTime,
  formatTnb,
  getEscrowLabel,
  getPlural,
  isEscrowFunded,
  parseApiError,
  sendWithRequestId,
} from 'utils/marketplace';
import {displayToast} from 'utils/toasts';

import ActionModal from '../components/ActionModal';
import Markdown from '../components/Markdown';
import SkillTags from '../components/SkillTags';
import StatePanel from '../components/StatePanel';
import {BOUNTY_STATUS_BADGES} from '../constants';
import useTnbBalance from '../hooks/useTnbBalance';

import Applications from './Applications';
import ApplyForm from './ApplyForm';
import History from './History';
import * as S from './Styles';
import Submissions from './Submissions';
import SubmitWork from './SubmitWork';

type ActiveModal =
  | 'abandon'
  | 'apply'
  | 'approve'
  | 'cancel'
  | 'dispute'
  | 'publish'
  | 'request-revision'
  | 'submit'
  | 'withdraw';

type ActionVariant = 'danger' | 'primary' | 'secondary';

const ACTION_BUTTONS = {danger: S.DangerButton, primary: S.PrimaryButton, secondary: S.SecondaryButton};

const CONFLICT_MESSAGE =
  'This bounty changed while you had it open, so nothing was done. The latest version is shown below; review it before you try again.';

const BountyDetail: SFC = ({className}) => {
  const [activeModal, setActiveModal] = useState<ActiveModal | null>(null);
  const [bounty, setBounty] = useState<Bounty | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<{message: string; status: number | null} | null>(null);
  const {balance, refreshBalance} = useTnbBalance();
  const {bountyId} = useParams();
  const id = Number(bountyId);
  const isAuthenticated = useIsAuthenticated();
  const requireAuthentication = useRequireAuthentication();
  const self = useSelector(getSelf);

  const loadBounty = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await getBounty(id, signal);
        setBounty(response);
        setLoadError(null);
      } catch (error) {
        if (signal?.aborted) return;
        setLoadError(parseApiError(error, 'The bounty could not be loaded.'));
      }
    },
    [id],
  );

  useEffect(() => {
    if (!Number.isInteger(id) || id < 1) {
      setLoadError({message: 'There is no bounty at this address.', status: 404});
      return;
    }
    const controller = new AbortController();
    setBounty(null);
    setConflictMessage(null);
    setLoadError(null);
    loadBounty(controller.signal);
    return () => controller.abort();
  }, [id, loadBounty, isAuthenticated]);

  const closeModal = () => setActiveModal(null);

  const handleApplyClick = () => {
    if (!requireAuthentication('apply to this bounty')) return;
    setActiveModal('apply');
  };

  const handleBountyChange = (updatedBounty: Bounty) => {
    setBounty(updatedBounty);
    setConflictMessage(null);
    refreshBalance();
  };

  const handleConflict = () => {
    setActiveModal(null);
    setConflictMessage(CONFLICT_MESSAGE);
    loadBounty();
  };

  const handleTransition = async (transition: BountyTransition, fields: object, successMessage: string) => {
    if (!bounty) return;
    try {
      const updatedBounty = await sendWithRequestId(`${bounty.id}:${transition}:${bounty.version}`, (requestId) =>
        performBountyTransition(bounty.id, transition, {
          ...fields,
          expected_version: bounty.version,
          request_id: requestId,
        }),
      );
      setActiveModal(null);
      displayToast(successMessage, ToastType.SUCCESS);
      handleBountyChange(updatedBounty);
    } catch (error) {
      const {message, status} = parseApiError(error, 'The action could not be completed. Try again.');
      if (status === 409) {
        handleConflict();
        return;
      }
      displayToast(message, ToastType.ERROR);
    }
  };

  const handleWithdraw = async () => {
    if (!bounty?.viewer_application) return;
    try {
      await withdrawBountyApplication(bounty.id, bounty.viewer_application.id);
      setActiveModal(null);
      displayToast('Your application was withdrawn.', ToastType.SUCCESS);
      await loadBounty();
    } catch (error) {
      displayToast(parseApiError(error, 'Your application could not be withdrawn.').message, ToastType.ERROR);
    }
  };

  const renderActions = (currentBounty: Bounty) => {
    const actions = currentBounty.permitted_actions;
    const buttons: ReactNode[] = [];
    const addButton = (key: string, text: string, onClick: () => void, variant: ActionVariant = 'secondary') => {
      const Component = ACTION_BUTTONS[variant];
      buttons.push(
        <Component key={key} onClick={onClick} type="button">
          {text}
        </Component>,
      );
    };

    if (actions.includes('publish'))
      addButton('publish', 'Publish and fund', () => setActiveModal('publish'), 'primary');
    if (actions.includes('edit')) {
      buttons.push(
        <S.SecondaryLink key="edit" to={`/marketplace/bounties/${currentBounty.id}/edit`}>
          Edit draft
        </S.SecondaryLink>,
      );
    }
    if (actions.includes('apply')) addButton('apply', 'Apply', handleApplyClick, 'primary');
    if (actions.includes('submit')) {
      addButton(
        'submit',
        currentBounty.status === 'revision_requested' ? 'Submit revision' : 'Submit work',
        () => setActiveModal('submit'),
        'primary',
      );
    }
    if (actions.includes('approve'))
      addButton('approve', 'Approve and pay', () => setActiveModal('approve'), 'primary');
    if (actions.includes('request_revision')) {
      addButton('request-revision', 'Request revision', () => setActiveModal('request-revision'));
    }
    if (actions.includes('withdraw_application')) {
      addButton('withdraw', 'Withdraw application', () => setActiveModal('withdraw'));
    }
    if (actions.includes('abandon')) addButton('abandon', 'Abandon work', () => setActiveModal('abandon'), 'danger');
    if (actions.includes('dispute')) addButton('dispute', 'Open dispute', () => setActiveModal('dispute'), 'danger');
    if (actions.includes('cancel')) {
      addButton(
        'cancel',
        currentBounty.status === 'draft' ? 'Discard draft' : 'Cancel and refund',
        () => setActiveModal('cancel'),
        'danger',
      );
    }

    if (!buttons.length) return null;
    return <S.Actions>{buttons}</S.Actions>;
  };

  const renderModal = (currentBounty: Bounty) => {
    const reward = formatTnb(currentBounty.reward);
    const developerName = currentBounty.developer?.username ?? 'the developer';

    switch (activeModal) {
      case 'abandon':
        return (
          <ActionModal
            close={closeModal}
            confirmColor={ButtonColor.danger}
            confirmText="Abandon work"
            header="Abandon this bounty?"
            message={
              <p>
                You stop working on this bounty and the {reward} reward is refunded to the creator. Abandoning cannot be
                undone.
              </p>
            }
            onConfirm={(reason) =>
              handleTransition('abandon', {reason}, 'You abandoned the work. The reward was refunded.')
            }
            reasonLabel="Reason (shared with the creator)"
          />
        );
      case 'apply':
        return (
          <ApplyForm
            bounty={currentBounty}
            close={closeModal}
            onApplied={() => {
              closeModal();
              loadBounty();
            }}
          />
        );
      case 'approve':
        return (
          <ActionModal
            close={closeModal}
            confirmColor={ButtonColor.success}
            confirmText={`Approve and pay ${reward}`}
            header="Approve this work?"
            message={
              <>
                <p>
                  The {reward} held in escrow is released to <strong>{developerName}</strong> and the bounty is
                  completed.
                </p>
                <p>Payment cannot be reversed. Approve only once the work meets the acceptance criteria.</p>
              </>
            }
            onConfirm={() => handleTransition('approve', {}, `Work approved. ${reward} was paid to ${developerName}.`)}
          />
        );
      case 'cancel':
        return currentBounty.status === 'draft' ? (
          <ActionModal
            close={closeModal}
            confirmColor={ButtonColor.danger}
            confirmText="Discard draft"
            header="Discard this draft?"
            message={<p>The draft is closed. No TNB was reserved for it, so nothing moves.</p>}
            onConfirm={() => handleTransition('cancel', {}, 'Draft discarded.')}
          />
        ) : (
          <ActionModal
            close={closeModal}
            confirmColor={ButtonColor.danger}
            confirmText={`Cancel and refund ${reward}`}
            header="Cancel this bounty?"
            message={
              <p>
                The bounty closes, pending applicants are told, and the {reward} held in escrow is refunded to your
                wallet.
              </p>
            }
            onConfirm={(reason) => handleTransition('cancel', {reason}, `Bounty cancelled. ${reward} was refunded.`)}
            reasonLabel="Reason (shown to applicants)"
          />
        );
      case 'dispute':
        return (
          <ActionModal
            close={closeModal}
            confirmColor={ButtonColor.danger}
            confirmText="Open dispute"
            header="Open a dispute?"
            message={
              <p>
                Staff review the bounty and decide whether the {reward} in escrow is paid to the developer or refunded
                to the creator. Nothing else can happen to the bounty until they decide.
              </p>
            }
            onConfirm={(reason) => handleTransition('dispute', {reason}, 'Dispute opened. Staff will review it.')}
            reasonLabel="What went wrong"
            reasonPlaceholder="Explain the problem and what you have tried, so staff can decide fairly"
            reasonRequired
          />
        );
      case 'publish': {
        const isShort = balance !== null && balance < currentBounty.reward;
        return (
          <ActionModal
            close={closeModal}
            confirmDisabled={isShort}
            confirmText={`Publish and reserve ${reward}`}
            header="Publish this bounty?"
            message={
              <>
                <p>
                  Publishing moves the full {reward} reward from your wallet into escrow. It stays there until you
                  approve the work, or is refunded if you cancel before selecting a developer or the bounty expires.
                </p>
                <S.FundingSummary>
                  <dt>Your TNB balance</dt>
                  <dd>{balance === null ? '…' : formatTnb(balance)}</dd>
                  <dt>Reserved now</dt>
                  <dd>{reward}</dd>
                  <dt>Balance after publishing</dt>
                  <dd>{balance === null ? '…' : formatTnb(Math.max(0, balance - currentBounty.reward))}</dd>
                </S.FundingSummary>
                {isShort && (
                  <Callout type={CalloutType.ERROR}>
                    Your wallet holds {formatTnb(balance ?? 0)}, which is less than the reward.
                  </Callout>
                )}
              </>
            }
            onConfirm={() => handleTransition('publish', {}, `Bounty published. ${reward} is now held in escrow.`)}
          />
        );
      }
      case 'request-revision':
        return (
          <ActionModal
            close={closeModal}
            confirmText="Request revision"
            header="Request a revision?"
            message={
              <p>{developerName} is asked to change the work and submit it again. The reward stays in escrow.</p>
            }
            onConfirm={(feedback) =>
              handleTransition('request-revision', {feedback}, 'Revision requested. The developer will be notified.')
            }
            reasonLabel="What needs to change"
            reasonPlaceholder="Point to the acceptance criteria the work does not meet yet"
            reasonRequired
          />
        );
      case 'submit':
        return (
          <SubmitWork
            bounty={currentBounty}
            close={closeModal}
            onConflict={handleConflict}
            onSubmitted={(updatedBounty) => {
              closeModal();
              handleBountyChange(updatedBounty);
            }}
          />
        );
      case 'withdraw':
        return (
          <ActionModal
            close={closeModal}
            confirmColor={ButtonColor.danger}
            confirmText="Withdraw application"
            header="Withdraw your application?"
            message={<p>The creator can no longer select you, and you cannot apply to this bounty again.</p>}
            onConfirm={handleWithdraw}
          />
        );
      default:
        return null;
    }
  };

  const renderContent = () => {
    if (loadError) {
      const isMissing = loadError.status === 404;
      const isDenied = loadError.status === 401 || loadError.status === 403;
      let loadErrorText = {description: loadError.message, title: 'Something went wrong'};
      if (isMissing) {
        loadErrorText = {
          description: 'This bounty does not exist, or it is a draft only its creator can see.',
          title: 'Bounty not found',
        };
      } else if (isDenied) {
        loadErrorText = {description: 'You do not have access to this bounty.', title: 'No access'};
      }
      return (
        <StatePanel
          action={
            isMissing || isDenied ? (
              <S.SecondaryLink to="/marketplace/home">Browse bounties</S.SecondaryLink>
            ) : (
              <S.SecondaryButton onClick={() => loadBounty()} type="button">
                Try again
              </S.SecondaryButton>
            )
          }
          description={loadErrorText.description}
          title={loadErrorText.title}
        />
      );
    }

    if (!bounty) return <StatePanel isLoading />;

    const isCreator = self.id === bounty.creator.id;
    const isParticipant = isCreator || (!!bounty.developer && self.id === bounty.developer.id);
    const isFunded = isEscrowFunded(bounty.escrow);
    const showApplications = isCreator && bounty.status !== 'draft';

    return (
      <S.Layout>
        <S.Main>
          {conflictMessage && <Callout type={CalloutType.WARNING}>{conflictMessage}</Callout>}
          <S.Panel aria-labelledby="bounty-title">
            <S.Meta>
              <span>{BOUNTY_CATEGORY_LABELS[bounty.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{BOUNTY_DIFFICULTY_LABELS[bounty.difficulty]}</span>
              <span aria-hidden="true">·</span>
              <span>Bounty #{bounty.id}</span>
            </S.Meta>
            <S.Title id="bounty-title">{bounty.title}</S.Title>
            <SkillTags skills={bounty.skills} />
            <S.Section>
              <S.SectionTitle>Description</S.SectionTitle>
              <Markdown>{bounty.description}</Markdown>
            </S.Section>
            <S.Section>
              <S.SectionTitle>Acceptance criteria</S.SectionTitle>
              <Markdown>{bounty.acceptance_criteria}</Markdown>
            </S.Section>
            {bounty.additional_instructions && (
              <S.Section>
                <S.SectionTitle>Additional instructions</S.SectionTitle>
                <Markdown>{bounty.additional_instructions}</Markdown>
              </S.Section>
            )}
            {(bounty.repository_url || bounty.issue_url) && (
              <S.Section>
                <S.SectionTitle>Links</S.SectionTitle>
                <S.LinkList>
                  {bounty.repository_url && (
                    <li>
                      Repository:{' '}
                      <S.ExternalLink href={bounty.repository_url} rel="noopener noreferrer nofollow" target="_blank">
                        {bounty.repository_url}
                      </S.ExternalLink>
                    </li>
                  )}
                  {bounty.issue_url && (
                    <li>
                      Issue:{' '}
                      <S.ExternalLink href={bounty.issue_url} rel="noopener noreferrer nofollow" target="_blank">
                        {bounty.issue_url}
                      </S.ExternalLink>
                    </li>
                  )}
                </S.LinkList>
              </S.Section>
            )}
          </S.Panel>
          {bounty.dispute && (
            <S.Panel aria-labelledby="bounty-dispute">
              <S.PanelTitle id="bounty-dispute">Dispute</S.PanelTitle>
              <S.Muted>
                Opened {formatDateTime(bounty.dispute.created_date)}
                {bounty.dispute.opened_by ? ` by ${bounty.dispute.opened_by.username}` : ' automatically'}
              </S.Muted>
              <Markdown>{bounty.dispute.reason}</Markdown>
              {bounty.dispute.resolution ? (
                <S.Feedback>
                  <S.SubHeading>
                    Staff decided:{' '}
                    {bounty.dispute.resolution === 'release' ? 'paid to the developer' : 'refunded to the creator'}
                  </S.SubHeading>
                  {bounty.dispute.resolution_reason && <Markdown>{bounty.dispute.resolution_reason}</Markdown>}
                </S.Feedback>
              ) : (
                <S.Muted>Staff are reviewing the dispute. The reward stays in escrow until they decide.</S.Muted>
              )}
            </S.Panel>
          )}
          <Submissions submissions={bounty.submissions} />
          {showApplications && (
            <Applications bounty={bounty} onBountyChange={handleBountyChange} onConflict={handleConflict} />
          )}
          {isParticipant && bounty.status !== 'draft' && <History bountyId={bounty.id} version={bounty.version} />}
        </S.Main>
        <S.Sidebar>
          <S.Panel aria-label="Reward">
            <S.Caption>Reward</S.Caption>
            <S.Reward>{formatTnb(bounty.reward)}</S.Reward>
            <S.Escrow $isFunded={isFunded}>
              {isFunded && <MdiIcon aria-hidden="true" path={mdiShieldCheckOutline} size="16px" />}
              {getEscrowLabel(bounty)}
            </S.Escrow>
            {bounty.status === 'draft' && (
              <S.Muted>Publishing reserves the full reward from the creator&apos;s wallet.</S.Muted>
            )}
            <S.StatusRow>
              <Badge badgeStyle={BOUNTY_STATUS_BADGES[bounty.status]}>{BOUNTY_STATUS_LABELS[bounty.status]}</Badge>
            </S.StatusRow>
            {bounty.viewer_application && (
              <S.Muted>
                Your application: {APPLICATION_STATUS_LABELS[bounty.viewer_application.status].toLowerCase()}
              </S.Muted>
            )}
            {renderActions(bounty)}
          </S.Panel>
          <S.Panel aria-label="Details">
            <S.Facts>
              <dt>Created by</dt>
              <dd>
                <S.Person>
                  <Avatar size="24px" src={bounty.creator.avatar} />
                  <S.PersonLink to={`/profile/${bounty.creator.id}`}>{bounty.creator.username}</S.PersonLink>
                </S.Person>
              </dd>
              {bounty.developer && (
                <>
                  <dt>Developer</dt>
                  <dd>
                    <S.Person>
                      <Avatar size="24px" src={bounty.developer.avatar} />
                      <S.PersonLink to={`/profile/${bounty.developer.id}`}>{bounty.developer.username}</S.PersonLink>
                    </S.Person>
                  </dd>
                </>
              )}
              <dt>Applications close</dt>
              <dd>{formatDateTime(bounty.application_deadline)}</dd>
              <dt>Time to deliver</dt>
              <dd>{getPlural(bounty.work_duration_days, 'day')}</dd>
              {bounty.work_deadline && (
                <>
                  <dt>Work due</dt>
                  <dd>{formatDateTime(bounty.work_deadline)}</dd>
                </>
              )}
              <dt>Applicants</dt>
              <dd>{bounty.application_count.toLocaleString()}</dd>
              <dt>Posted</dt>
              <dd>{formatDate(bounty.published_at)}</dd>
            </S.Facts>
          </S.Panel>
        </S.Sidebar>
        {renderModal(bounty)}
      </S.Layout>
    );
  };

  return (
    <S.Container className={className}>
      <S.Content>
        <S.BackLink to="/marketplace/home">← All bounties</S.BackLink>
        {renderContent()}
      </S.Content>
    </S.Container>
  );
};

export default BountyDetail;
