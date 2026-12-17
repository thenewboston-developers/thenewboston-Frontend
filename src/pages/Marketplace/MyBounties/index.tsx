import {useEffect, useState} from 'react';

import {getMarketplaceSummary, getMyBounties} from 'api/marketplace';
import Tab from 'components/Tab';
import Tabs from 'components/Tabs';
import {SFC} from 'types';
import {BountyListItem, BountyStatus, MarketplaceSummary} from 'types/marketplace';
import {formatDate, formatTnb, getPlural} from 'utils/marketplace';

import BountyRows from '../components/BountyRows';
import DashboardList from '../components/DashboardList';
import SummaryStats from '../components/SummaryStats';
import usePagedResource, {DASHBOARD_PAGE_SIZE} from '../hooks/usePagedResource';
import * as S from '../Styles';

type CreatedTab = 'active' | 'closed' | 'completed' | 'drafts' | 'open' | 'review';

const TABS: {description: string; label: string; statuses: BountyStatus[]; title: string; value: CreatedTab}[] = [
  {
    description: 'Drafts are private and reserve nothing until you publish them.',
    label: 'Drafts',
    statuses: ['draft'],
    title: 'No drafts',
    value: 'drafts',
  },
  {
    description: 'Published bounties take applications here until you select a developer.',
    label: 'Open',
    statuses: ['open'],
    title: 'No open bounties',
    value: 'open',
  },
  {
    description: 'Bounties with a developer at work, a revision underway, or a dispute in review.',
    label: 'Active',
    statuses: ['in_progress', 'revision_requested', 'disputed'],
    title: 'No active bounties',
    value: 'active',
  },
  {
    description: 'Submitted work waits here for you to approve it or ask for changes.',
    label: 'Awaiting review',
    statuses: ['submitted'],
    title: 'Nothing to review',
    value: 'review',
  },
  {
    description: 'Bounties whose work you approved and paid for.',
    label: 'Completed',
    statuses: ['completed'],
    title: 'Nothing completed yet',
    value: 'completed',
  },
  {
    description: 'Cancelled and expired bounties, with their rewards refunded.',
    label: 'Cancelled',
    statuses: ['cancelled', 'expired'],
    title: 'Nothing cancelled',
    value: 'closed',
  },
];

const MyBounties: SFC = ({className}) => {
  const [activeTab, setActiveTab] = useState<CreatedTab>('open');
  const [summary, setSummary] = useState<MarketplaceSummary | null>(null);
  const [summaryError, setSummaryError] = useState(false);
  const currentTab = TABS.find(({value}) => value === activeTab) ?? TABS[0];
  const bounties = usePagedResource<BountyListItem>(
    activeTab,
    (page, signal) =>
      getMyBounties({page, page_size: DASHBOARD_PAGE_SIZE, status: currentTab.statuses.join(',')}, signal),
    'Your bounties could not be loaded.',
  );
  const counts = summary?.created.counts ?? {};

  useEffect(() => {
    const controller = new AbortController();

    getMarketplaceSummary(controller.signal)
      .then(setSummary)
      .catch(() => {
        if (!controller.signal.aborted) setSummaryError(true);
      });

    return () => controller.abort();
  }, []);

  const getTabCount = (statuses: BountyStatus[]) =>
    statuses.reduce((total, status) => total + (counts[status] ?? 0), 0);

  const renderDetails = (bounty: BountyListItem) => {
    switch (bounty.status) {
      case 'draft':
        return <span>Created {formatDate(bounty.created_date)}</span>;
      case 'open':
        return (
          <>
            <S.Strong>{getPlural(bounty.application_count, 'application')}</S.Strong>
            <span>Applications close {formatDate(bounty.application_deadline)}</span>
          </>
        );
      case 'cancelled':
      case 'completed':
      case 'expired':
        return (
          <>
            {bounty.developer && <span>By {bounty.developer.username}</span>}
            <span>Closed {formatDate(bounty.closed_at)}</span>
          </>
        );
      default:
        return (
          <>
            {bounty.developer && <span>Developer {bounty.developer.username}</span>}
            {bounty.work_deadline && <span>Due {formatDate(bounty.work_deadline)}</span>}
          </>
        );
    }
  };

  return (
    <S.Container className={className}>
      <S.Content>
        <S.Header>
          <S.HeaderText>
            <S.Title>My Bounties</S.Title>
            <S.Description>The work you have funded, from drafts to payouts.</S.Description>
          </S.HeaderText>
          <S.ActionLink to="/marketplace/create">Create Bounty</S.ActionLink>
        </S.Header>
        {summaryError ? (
          <S.Notice>Your totals could not be loaded. The lists below are still up to date.</S.Notice>
        ) : (
          <SummaryStats
            isLoading={!summary}
            stats={[
              {isMoney: true, label: 'Held in escrow', value: formatTnb(summary?.created.outstanding_escrow ?? 0)},
              {label: 'Total funded', value: formatTnb(summary?.created.total_funded ?? 0)},
              {label: 'Open', value: getTabCount(['open']).toLocaleString()},
              {label: 'Awaiting review', value: getTabCount(['submitted']).toLocaleString()},
            ]}
          />
        )}
        <Tabs stackOnMobile>
          {TABS.map(({label, statuses, value}) => (
            <Tab isActive={activeTab === value} key={value} onClick={() => setActiveTab(value)}>
              {label}
              {summary && getTabCount(statuses) > 0 ? ` (${getTabCount(statuses).toLocaleString()})` : ''}
            </Tab>
          ))}
        </Tabs>
        <DashboardList
          emptyAction={
            activeTab === 'drafts' || activeTab === 'open' ? (
              <S.ActionLink to="/marketplace/create">Create Bounty</S.ActionLink>
            ) : null
          }
          emptyDescription={currentTab.description}
          emptyTitle={currentTab.title}
          renderItems={() => <BountyRows bounties={bounties.items} renderDetails={renderDetails} />}
          resource={bounties}
        />
      </S.Content>
    </S.Container>
  );
};

export default MyBounties;
