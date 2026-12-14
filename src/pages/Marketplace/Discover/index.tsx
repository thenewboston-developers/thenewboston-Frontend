import {ChangeEvent, useEffect, useState} from 'react';
import {useSearchParams} from 'react-router-dom';

import {getBounties} from 'api/marketplace';
import PageHeader from 'components/PageHeader';
import Pagination from 'components/Pagination';
import {BannerArtVariant} from 'enums';
import {useIsAuthenticated} from 'hooks';
import {SFC} from 'types';
import {BountyPage} from 'types/marketplace';
import {BOUNTY_CATEGORY_LABELS, BOUNTY_DIFFICULTY_LABELS, normalizeSkill, parseApiError} from 'utils/marketplace';

import BountyCard from '../components/BountyCard';
import StatePanel from '../components/StatePanel';

import * as S from './Styles';

export const PAGE_SIZE = 12;
const SEARCH_DELAY_MS = 350;

const SORT_OPTIONS = [
  {label: 'Newest', value: '-published_at'},
  {label: 'Highest reward', value: '-reward'},
  {label: 'Lowest reward', value: 'reward'},
  {label: 'Closing soonest', value: 'application_deadline'},
];

const Discover: SFC = ({className}) => {
  const [bountyPage, setBountyPage] = useState<BountyPage | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [skillInput, setSkillInput] = useState('');
  const category = searchParams.get('category') ?? '';
  const difficulty = searchParams.get('difficulty') ?? '';
  const isAuthenticated = useIsAuthenticated();
  const ordering = searchParams.get('ordering') ?? '-published_at';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const search = searchParams.get('search') ?? '';
  const skill = searchParams.get('skill') ?? '';
  const hasFilters = !!(category || difficulty || search || skill);
  const totalPages = bountyPage ? Math.ceil(bountyPage.count / PAGE_SIZE) : 0;

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    setSkillInput(skill);
  }, [skill]);

  // Typing waits for a pause before it searches, so each keystroke does not send a request
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return;
    const timeout = window.setTimeout(() => updateParams({search: trimmed}), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    setErrorMessage(null);
    setIsLoading(true);

    getBounties(
      {
        category: category || undefined,
        difficulty: difficulty || undefined,
        ordering,
        page,
        page_size: PAGE_SIZE,
        search: search || undefined,
        skill: skill || undefined,
      },
      controller.signal,
    )
      .then((response) => {
        setBountyPage(response);
        setIsLoading(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setErrorMessage(parseApiError(error, 'The bounties could not be loaded.').message);
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [category, difficulty, ordering, page, reloadKey, search, skill]);

  const handleClearFiltersClick = () => {
    setSearchParams({}, {replace: true});
  };

  const handleSelectChange =
    (name: 'category' | 'difficulty' | 'ordering') => (event: ChangeEvent<HTMLSelectElement>) => {
      updateParams({[name]: event.target.value});
    };

  const handleSkillSubmit = () => {
    const normalized = skillInput.split(',').map(normalizeSkill).filter(Boolean).join(',');
    updateParams({skill: normalized});
  };

  // Changing a filter returns to the first page, since the old page number may no longer exist
  const updateParams = (changes: Record<string, string>, keepPage = false) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
        if (!keepPage) next.delete('page');
        return next;
      },
      {replace: true},
    );
  };

  const renderResults = () => {
    if (isLoading && !bountyPage) return <StatePanel isLoading />;

    if (errorMessage) {
      return (
        <StatePanel
          action={<S.TextButton onClick={() => setReloadKey((key) => key + 1)}>Try again</S.TextButton>}
          description={errorMessage}
          title="Something went wrong"
        />
      );
    }

    if (!bountyPage?.results.length) {
      return hasFilters ? (
        <StatePanel
          action={<S.TextButton onClick={handleClearFiltersClick}>Clear filters</S.TextButton>}
          description="No open bounty matches these filters."
          title="No matching bounties"
        />
      ) : (
        <StatePanel
          action={isAuthenticated ? <S.ActionLink to="/marketplace/create">Post the first bounty</S.ActionLink> : null}
          description="When a member funds a bounty, it appears here for developers to apply."
          title="No open bounties yet"
        />
      );
    }

    return (
      <>
        <S.Grid aria-busy={isLoading}>
          {bountyPage.results.map((bounty) => (
            <BountyCard bounty={bounty} key={bounty.id} />
          ))}
        </S.Grid>
        {totalPages > 1 && (
          <S.PaginationContainer>
            <Pagination
              currentPage={page}
              onPageChange={(nextPage) => updateParams({page: String(nextPage)}, true)}
              totalPages={totalPages}
            />
          </S.PaginationContainer>
        )}
      </>
    );
  };

  return (
    <S.Container className={className}>
      <S.Content>
        <PageHeader
          art={BannerArtVariant.ledger}
          description="Fund development work with TNB, or get paid for shipping it. Rewards are held in escrow from the moment a bounty is published until the work is approved."
          eyebrow="Marketplace"
          title="Bounties"
        >
          <S.ActionLink to="/marketplace/create">Create Bounty</S.ActionLink>
        </PageHeader>
        <S.Filters aria-label="Filter bounties" role="search">
          <S.SearchField>
            <S.VisuallyHidden as="label" htmlFor="marketplace-search">
              Search bounties
            </S.VisuallyHidden>
            <S.Control
              id="marketplace-search"
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search bounties"
              type="search"
              value={searchInput}
            />
          </S.SearchField>
          <S.Field>
            <S.Label htmlFor="marketplace-category">Category</S.Label>
            <S.Select id="marketplace-category" onChange={handleSelectChange('category')} value={category}>
              <option value="">All categories</option>
              {Object.entries(BOUNTY_CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </S.Select>
          </S.Field>
          <S.Field>
            <S.Label htmlFor="marketplace-difficulty">Difficulty</S.Label>
            <S.Select id="marketplace-difficulty" onChange={handleSelectChange('difficulty')} value={difficulty}>
              <option value="">Any difficulty</option>
              {Object.entries(BOUNTY_DIFFICULTY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </S.Select>
          </S.Field>
          <S.Field>
            <S.Label htmlFor="marketplace-skill">Skills</S.Label>
            <S.Control
              id="marketplace-skill"
              onBlur={handleSkillSubmit}
              onChange={(event) => setSkillInput(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && handleSkillSubmit()}
              placeholder="react, python"
              value={skillInput}
            />
          </S.Field>
          <S.Field>
            <S.Label htmlFor="marketplace-ordering">Sort</S.Label>
            <S.Select id="marketplace-ordering" onChange={handleSelectChange('ordering')} value={ordering}>
              {SORT_OPTIONS.map(({label, value}) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </S.Select>
          </S.Field>
        </S.Filters>
        <S.ResultsHeader>
          <S.Count aria-live="polite">
            {bountyPage
              ? `${bountyPage.count.toLocaleString()} open ${bountyPage.count === 1 ? 'bounty' : 'bounties'}`
              : ' '}
          </S.Count>
          {hasFilters && <S.TextButton onClick={handleClearFiltersClick}>Clear filters</S.TextButton>}
        </S.ResultsHeader>
        {renderResults()}
      </S.Content>
    </S.Container>
  );
};

export default Discover;
