import {useEffect, useState} from 'react';

import {acceptBountyApplication, getBountyApplications, rejectBountyApplication} from 'api/marketplace';
import Avatar from 'components/Avatar';
import Badge, {BadgeStyle} from 'components/Badge';
import {ButtonColor} from 'components/Button';
import {ToastType} from 'enums';
import {SFC} from 'types';
import {Bounty, BountyApplication} from 'types/marketplace';
import {
  APPLICATION_STATUS_LABELS,
  formatDate,
  formatTnb,
  getPlural,
  parseApiError,
  sendWithRequestId,
} from 'utils/marketplace';
import {displayToast} from 'utils/toasts';

import ActionModal from '../../components/ActionModal';
import Markdown from '../../components/Markdown';
import * as S from '../Styles';

export interface ApplicationsProps {
  bounty: Bounty;
  onBountyChange(bounty: Bounty): void;
  onConflict(): void;
}

const APPLICATION_BADGES: Record<BountyApplication['status'], BadgeStyle> = {
  accepted: BadgeStyle.success,
  pending: BadgeStyle.info,
  rejected: BadgeStyle.neutral,
  withdrawn: BadgeStyle.neutral,
};

/**
 * The applications to a bounty, as its creator sees them: every proposal, with the choice to select one developer or
 * decline an application.
 */
const Applications: SFC<ApplicationsProps> = ({bounty, className, onBountyChange, onConflict}) => {
  const [applications, setApplications] = useState<BountyApplication[] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingDecision, setPendingDecision] = useState<{
    application: BountyApplication;
    kind: 'accept' | 'reject';
  } | null>(null);
  const canAccept = bounty.permitted_actions.includes('accept_application');
  const canReject = bounty.permitted_actions.includes('reject_application');

  useEffect(() => {
    const controller = new AbortController();

    getBountyApplications(bounty.id, {page_size: 50}, controller.signal)
      .then((response) => {
        setApplications(response.results);
        setErrorMessage(null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setErrorMessage(parseApiError(error, 'The applications could not be loaded.').message);
      });

    return () => controller.abort();
  }, [bounty.id, bounty.version]);

  const handleAccept = async (application: BountyApplication) => {
    try {
      const updatedBounty = await sendWithRequestId(`${bounty.id}:accept:${bounty.version}`, (requestId) =>
        acceptBountyApplication(bounty.id, application.id, {
          expected_version: bounty.version,
          request_id: requestId,
        }),
      );
      setPendingDecision(null);
      displayToast(`${application.applicant.username} is now working on this bounty.`, ToastType.SUCCESS);
      onBountyChange(updatedBounty);
    } catch (error) {
      handleDecisionError(error);
    }
  };

  const handleDecisionError = (error: unknown) => {
    const {message, status} = parseApiError(error, 'The application could not be updated. Try again.');
    if (status === 409) {
      setPendingDecision(null);
      onConflict();
      return;
    }
    displayToast(message, ToastType.ERROR);
  };

  const handleReject = async (application: BountyApplication) => {
    try {
      const updatedApplication = await rejectBountyApplication(bounty.id, application.id);
      setApplications(
        (current) => current?.map((item) => (item.id === updatedApplication.id ? updatedApplication : item)) ?? null,
      );
      setPendingDecision(null);
      displayToast(`Declined the application from ${application.applicant.username}.`, ToastType.SUCCESS);
    } catch (error) {
      handleDecisionError(error);
    }
  };

  const renderDecisionModal = () => {
    if (!pendingDecision) return null;
    const {application, kind} = pendingDecision;

    if (kind === 'accept') {
      return (
        <ActionModal
          close={() => setPendingDecision(null)}
          confirmText="Select developer"
          header="Select this developer?"
          message={
            <>
              <p>
                <strong>{application.applicant.username}</strong> will be assigned and has{' '}
                {getPlural(bounty.work_duration_days, 'day')} to deliver. Every other pending application is declined.
              </p>
              <p>The {formatTnb(bounty.reward)} reward stays in escrow until you approve the work.</p>
            </>
          }
          onConfirm={() => handleAccept(application)}
        />
      );
    }

    return (
      <ActionModal
        close={() => setPendingDecision(null)}
        confirmColor={ButtonColor.danger}
        confirmText="Decline"
        header="Decline this application?"
        message={
          <p>
            <strong>{application.applicant.username}</strong> is told the application was declined and cannot apply to
            this bounty again.
          </p>
        }
        onConfirm={() => handleReject(application)}
      />
    );
  };

  const renderList = () => {
    if (errorMessage) return <S.Muted>{errorMessage}</S.Muted>;
    if (!applications) return <S.Muted>Loading applications…</S.Muted>;
    if (!applications.length) return <S.Muted>No one has applied yet.</S.Muted>;

    return (
      <S.List>
        {applications.map((application) => (
          <S.ListItem key={application.id}>
            <S.ItemHeader>
              <S.Person>
                <Avatar size="32px" src={application.applicant.avatar} />
                <div>
                  <S.PersonLink to={`/profile/${application.applicant.id}`}>
                    {application.applicant.username}
                  </S.PersonLink>
                  <S.Muted>
                    Applied {formatDate(application.created_date)} · Estimates{' '}
                    {getPlural(application.estimated_days, 'day')}
                  </S.Muted>
                </div>
              </S.Person>
              <Badge badgeStyle={APPLICATION_BADGES[application.status]}>
                {APPLICATION_STATUS_LABELS[application.status]}
              </Badge>
            </S.ItemHeader>
            <Markdown>{application.proposal}</Markdown>
            {application.experience && (
              <S.SubSection>
                <S.SubHeading>Experience</S.SubHeading>
                <Markdown>{application.experience}</Markdown>
              </S.SubSection>
            )}
            {!!application.links.length && (
              <S.LinkList>
                {application.links.map((link) => (
                  <li key={link}>
                    <S.ExternalLink href={link} rel="noopener noreferrer nofollow" target="_blank">
                      {link}
                    </S.ExternalLink>
                  </li>
                ))}
              </S.LinkList>
            )}
            {application.status === 'pending' && (canAccept || canReject) && (
              <S.ItemActions>
                {canReject && (
                  <S.SecondaryButton onClick={() => setPendingDecision({application, kind: 'reject'})} type="button">
                    Decline
                  </S.SecondaryButton>
                )}
                {canAccept && (
                  <S.PrimaryButton onClick={() => setPendingDecision({application, kind: 'accept'})} type="button">
                    Select developer
                  </S.PrimaryButton>
                )}
              </S.ItemActions>
            )}
          </S.ListItem>
        ))}
      </S.List>
    );
  };

  return (
    <S.Panel aria-labelledby="bounty-applications" className={className}>
      <S.PanelTitle id="bounty-applications">
        Applications{applications ? ` (${applications.length.toLocaleString()})` : ''}
      </S.PanelTitle>
      {renderList()}
      {renderDecisionModal()}
    </S.Panel>
  );
};

export default Applications;
