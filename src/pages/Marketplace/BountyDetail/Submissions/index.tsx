import {SFC} from 'types';
import {BountySubmission} from 'types/marketplace';
import {formatDateTime} from 'utils/marketplace';

import Markdown from '../../components/Markdown';
import * as S from '../Styles';

export interface SubmissionsProps {
  submissions: BountySubmission[];
}

const renderLink = (url: string) => (
  <S.ExternalLink href={url} rel="noopener noreferrer nofollow" target="_blank">
    {url}
  </S.ExternalLink>
);

/**
 * Every round of work the developer submitted, newest first, with the feedback of any revision the creator asked for.
 */
const Submissions: SFC<SubmissionsProps> = ({className, submissions}) => {
  if (!submissions.length) return null;

  const newestFirst = [...submissions].sort((a, b) => b.number - a.number);

  return (
    <S.Panel aria-labelledby="bounty-submissions" className={className}>
      <S.PanelTitle id="bounty-submissions">Submissions</S.PanelTitle>
      <S.List>
        {newestFirst.map((submission) => (
          <S.ListItem key={submission.id}>
            <S.ItemHeader>
              <S.SubHeading>Submission #{submission.number}</S.SubHeading>
              <S.Muted>{formatDateTime(submission.created_date)}</S.Muted>
            </S.ItemHeader>
            <Markdown>{submission.summary}</Markdown>
            {(submission.pull_request_url || !!submission.deliverable_urls.length) && (
              <S.LinkList>
                {submission.pull_request_url && <li>Pull request: {renderLink(submission.pull_request_url)}</li>}
                {submission.deliverable_urls.map((url) => (
                  <li key={url}>{renderLink(url)}</li>
                ))}
              </S.LinkList>
            )}
            {submission.testing_notes && (
              <S.SubSection>
                <S.SubHeading>Testing notes</S.SubHeading>
                <Markdown>{submission.testing_notes}</Markdown>
              </S.SubSection>
            )}
            {submission.instructions && (
              <S.SubSection>
                <S.SubHeading>Instructions</S.SubHeading>
                <Markdown>{submission.instructions}</Markdown>
              </S.SubSection>
            )}
            {submission.revision_feedback && (
              <S.Feedback>
                <S.SubHeading>Revision requested {formatDateTime(submission.revision_requested_at)}</S.SubHeading>
                <Markdown>{submission.revision_feedback}</Markdown>
              </S.Feedback>
            )}
          </S.ListItem>
        ))}
      </S.List>
    </S.Panel>
  );
};

export default Submissions;
