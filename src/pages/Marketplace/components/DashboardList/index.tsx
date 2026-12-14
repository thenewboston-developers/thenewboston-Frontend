import {ReactNode} from 'react';

import Pagination from 'components/Pagination';
import {SFC} from 'types';

import {PagedResource} from '../../hooks/usePagedResource';
import StatePanel from '../StatePanel';

import * as S from './Styles';

export interface DashboardListProps {
  emptyAction?: ReactNode;
  emptyDescription: string;
  emptyTitle: string;
  renderItems(): ReactNode;
  resource: PagedResource<unknown>;
}

/**
 * The body of a dashboard tab: its loading, failure and empty states, its items, and the pages below them.
 */
const DashboardList: SFC<DashboardListProps> = ({
  className,
  emptyAction,
  emptyDescription,
  emptyTitle,
  renderItems,
  resource,
}) => {
  if (resource.isLoading && !resource.items.length) return <StatePanel isLoading />;

  if (resource.errorMessage) {
    return (
      <StatePanel
        action={
          <S.TextButton onClick={resource.reload} type="button">
            Try again
          </S.TextButton>
        }
        description={resource.errorMessage}
        title="Something went wrong"
      />
    );
  }

  if (!resource.items.length) {
    return <StatePanel action={emptyAction} description={emptyDescription} title={emptyTitle} />;
  }

  return (
    <S.Container aria-busy={resource.isLoading} className={className}>
      {renderItems()}
      {resource.totalPages > 1 && (
        <S.PaginationContainer>
          <Pagination currentPage={resource.page} onPageChange={resource.setPage} totalPages={resource.totalPages} />
        </S.PaginationContainer>
      )}
    </S.Container>
  );
};

export default DashboardList;
