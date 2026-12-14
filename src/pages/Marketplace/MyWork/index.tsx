import {useEffect, useState} from 'react';

import {getMarketplaceSummary, getMyApplications, getMyEarnings, getMyWork} from 'api/marketplace';
import Badge from 'components/Badge';
import Tab from 'components/Tab';
import Tabs from 'components/Tabs';
import {SFC} from 'types';
import {BountyListItem, Earning, MarketplaceSummary, MyApplication} from 'types/marketplace';
import {APPLICATION_STATUS_LABELS, formatDate, formatTnb, getPlural} from 'utils/marketplace';
import {getBountyPath} from 'utils/urls';

import BountyRows from '../components/BountyRows';
import DashboardList from '../components/DashboardList';
import SummaryStats from '../components/SummaryStats';
import {APPLICATION_STATUS_BADGES} from '../constants';
import usePagedResource, {DASHBOARD_PAGE_SIZE} from '../hooks/usePagedResource';
import * as S from '../Styles';

type WorkTab = 'active' | 'applications' | 'completed' | 'earnings' | 'review' | 'revisions';

// Bounty statuses behind each tab of assigned work
const WORK_STATUSES: Record<Exclude<WorkTab, 'applications' | 'earnings'>, string> = {
  active: 'in_progress,disputed',
  completed: 'completed',
  review: 'submitted',
  revisions: 'revision_requested',
};

const TABS: {label: string; value: WorkTab}[] = [
  {label: 'Applications', value: 'applications'},
  {label: 'Active', value: 'active'},
  {label: 'Awaiting review', value: 'review'},
  {label: 'Revisions', value: 'revisions'},
  {label: 'Completed', value: 'completed'},
  {label: 'Earnings', value: 'earnings'},
];

const EMPTY_TEXT: Record<WorkTab, {description: string; title: string}> = {
  active: {description: 'Bounties you are selected for appear here until you submit.', title: 'No active work'},
  applications: {description: 'Apply to an open bounty and track the answer here.', title: 'No applications yet'},
  completed: {description: 'Approved work and the rewards it earned appear here.', title: 'Nothing completed yet'},
  earnings: {description: 'Rewards are paid into your TNB wallet when work is approved.', title: 'No earnings yet'},
  review: {description: 'Work you submit waits here while the creator reviews it.', title: 'Nothing awaiting review'},
  revisions: {
    description: 'When a creator asks for changes, the bounty appears here.',
    title: 'No revisions requested',
  },
};

const MyWork: SFC = ({className}) => {
  const [activeTab, setActiveTab] = useState<WorkTab>('applications');
  const [summary, setSummary] = useState<MarketplaceSummary | null>(null);
  const [summaryError, setSummaryError] = useState(false);
  const applications = usePagedResource<MyApplication>(
    'applications',
    (page, signal) => getMyApplications({page, page_size: DASHBOARD_PAGE_SIZE}, signal),
    'Your applications could not be loaded.',
    activeTab === 'applications',
  );
  const earnings = usePagedResource<Earning>(
    'earnings',
    (page, signal) => getMyEarnings({page, page_size: DASHBOARD_PAGE_SIZE}, signal),
    'Your earnings could not be loaded.',
    activeTab === 'earnings',
  );
  const work = usePagedResource<BountyListItem>(
    `work:${activeTab}`,
    (page, signal) =>
      getMyWork(
        {page, page_size: DASHBOARD_PAGE_SIZE, status: WORK_STATUSES[activeTab as keyof typeof WORK_STATUSES]},
        signal,
      ),
    'Your work could not be loaded.',
    activeTab in WORK_STATUSES,
  );
  const counts = summary?.work.counts ?? {};

  useEffect(() => {
    const controller = new AbortController();

    getMarketplaceSummary(controller.signal)
      .then(setSummary)
      .catch(() => {
        if (!controller.signal.aborted) setSummaryError(true);
      });

    return () => controller.abort();
  }, []);

  const renderApplications = () => (
    <S.ItemList>
      {applications.items.map((application) => (
        <S.Item key={application.id}>
          <S.ItemMain>
            <S.ItemLink to={getBountyPath(application.bounty.id)}>{application.bounty.title}</S.ItemLink>
            <S.ItemDetails>
              <span>Applied {formatDate(application.created_date)}</span>
              <span>Estimated {getPlural(application.estimated_days, 'day')}</span>
              <span>Posted by {application.bounty.creator.username}</span>
            </S.ItemDetails>
          </S.ItemMain>
          <S.ItemAside>
            <S.Money>{formatTnb(application.bounty.reward)}</S.Money>
            <Badge badgeStyle={APPLICATION_STATUS_BADGES[application.status]}>
              {APPLICATION_STATUS_LABELS[application.status]}
            </Badge>
          </S.ItemAside>
        </S.Item>
      ))}
    </S.ItemList>
  );

  const renderEarnings = () => (
    <S.ItemList>
      {earnings.items.map((earning) => (
        <S.Item key={earning.id}>
          <S.ItemMain>
            <S.ItemLink to={getBountyPath(earning.bounty.id)}>{earning.bounty.title}</S.ItemLink>
            <S.ItemDetails>
              <span>Paid {formatDate(earning.created_date)}</span>
            </S.ItemDetails>
          </S.ItemMain>
          <S.ItemAside>
            <S.Money>+{formatTnb(earning.amount)}</S.Money>
          </S.ItemAside>
        </S.Item>
      ))}
    </S.ItemList>
  );

  const renderTabContent = () => {
    const emptyText = EMPTY_TEXT[activeTab];

    if (activeTab === 'applications') {
      return (
        <DashboardList
          emptyAction={<S.ActionLink to="/marketplace/home">Browse bounties</S.ActionLink>}
          emptyDescription={emptyText.description}
          emptyTitle={emptyText.title}
          renderItems={renderApplications}
          resource={applications}
        />
      );
    }

    if (activeTab === 'earnings') {
      return (
        <DashboardList
          emptyDescription={emptyText.description}
          emptyTitle={emptyText.title}
          renderItems={renderEarnings}
          resource={earnings}
        />
      );
    }

    return (
      <DashboardList
        emptyDescription={emptyText.description}
        emptyTitle={emptyText.title}
        renderItems={() => (
          <BountyRows
            bounties={work.items}
            renderDetails={(bounty) => (
              <>
                <span>For {bounty.creator.username}</span>
                {bounty.work_deadline && bounty.status !== 'completed' && (
                  <span>Due {formatDate(bounty.work_deadline)}</span>
                )}
                {bounty.closed_at && <span>Closed {formatDate(bounty.closed_at)}</span>}
              </>
            )}
          />
        )}
        resource={work}
      />
    );
  };

  return (
    <S.Container className={className}>
      <S.Content>
        <S.Header>
          <S.HeaderText>
            <S.Title>My Work</S.Title>
            <S.Description>Your applications, the bounties you are working on, and what they have paid.</S.Description>
          </S.HeaderText>
        </S.Header>
        {summaryError ? (
          <S.Notice>Your totals could not be loaded. The lists below are still up to date.</S.Notice>
        ) : (
          <SummaryStats
            isLoading={!summary}
            stats={[
              {isMoney: true, label: 'Total earned', value: formatTnb(summary?.work.total_earned ?? 0)},
              {label: 'Completed', value: (summary?.work.completed ?? 0).toLocaleString()},
              {
                label: 'In progress',
                value: (
                  (counts.in_progress ?? 0) +
                  (counts.revision_requested ?? 0) +
                  (counts.submitted ?? 0)
                ).toLocaleString(),
              },
              {label: 'Pending applications', value: (summary?.applications.pending ?? 0).toLocaleString()},
            ]}
          />
        )}
        <Tabs stackOnMobile>
          {TABS.map(({label, value}) => (
            <Tab isActive={activeTab === value} key={value} onClick={() => setActiveTab(value)}>
              {label}
            </Tab>
          ))}
        </Tabs>
        {renderTabContent()}
      </S.Content>
    </S.Container>
  );
};

export default MyWork;
