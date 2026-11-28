import ReactMarkdown from 'react-markdown';
import {mdiFileDocumentOutline} from '@mdi/js';
import MdiIcon from '@mdi/react';
import remarkGfm from 'remark-gfm';

import Loader from 'components/Loader';
import {SFC, Whitepaper} from 'types';
import {getTimeAgo, longDate} from 'utils/dates';

import * as S from './Styles';

export interface WhitepaperSectionProps {
  isLoading: boolean;
  isOwner: boolean;
  onDeleteClick(): void;
  onEditClick(): void;
  ticker: string;
  whitepaper: Whitepaper | null;
}

const WhitepaperSection: SFC<WhitepaperSectionProps> = ({
  className,
  isLoading,
  isOwner,
  onDeleteClick,
  onEditClick,
  ticker,
  whitepaper,
}) => {
  if (!whitepaper) {
    if (isLoading) {
      return (
        <S.Container className={className}>
          <S.LoaderPanel>
            <Loader />
          </S.LoaderPanel>
        </S.Container>
      );
    }

    return (
      <S.Container className={className}>
        <S.EmptyPanel>
          <S.EmptyIcon aria-hidden="true">
            <MdiIcon path={mdiFileDocumentOutline} size="26px" />
          </S.EmptyIcon>
          <S.EmptyTitle>
            {isOwner ? `Tell people what ${ticker} is for` : `${ticker} has no whitepaper yet`}
          </S.EmptyTitle>
          <S.EmptyDescription>
            {isOwner
              ? 'A whitepaper explains the idea behind your currency, how its coins are handed out and what they are good for.'
              : 'The owner has not written about the idea behind this currency so far.'}
          </S.EmptyDescription>
          {isOwner && (
            <S.Action $isPrimary onClick={onEditClick} type="button">
              Write whitepaper
            </S.Action>
          )}
        </S.EmptyPanel>
      </S.Container>
    );
  }

  return (
    <S.Container className={className}>
      <S.Panel>
        <S.PanelHeader>
          <S.Updated title={longDate(whitepaper.modified_date)}>
            Updated {getTimeAgo(whitepaper.modified_date).toLowerCase()}
          </S.Updated>
          {isOwner && (
            <S.Actions>
              <S.Action onClick={onEditClick} type="button">
                Edit
              </S.Action>
              <S.Action onClick={onDeleteClick} type="button">
                Delete
              </S.Action>
            </S.Actions>
          )}
        </S.PanelHeader>
        <S.MarkdownContainer>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{whitepaper.content}</ReactMarkdown>
        </S.MarkdownContainer>
      </S.Panel>
    </S.Container>
  );
};

export default WhitepaperSection;
