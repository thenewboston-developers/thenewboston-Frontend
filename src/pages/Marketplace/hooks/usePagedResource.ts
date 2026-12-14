import {useEffect, useState} from 'react';

import {PaginatedResponse} from 'types/pagination';
import {parseApiError} from 'utils/marketplace';

export const DASHBOARD_PAGE_SIZE = 10;

export interface PagedResource<T> {
  count: number;
  errorMessage: string | null;
  isLoading: boolean;
  items: T[];
  page: number;
  reload(): void;
  setPage(page: number): void;
  totalPages: number;
}

/**
 * Loads one page of a paginated marketplace list, and loads it again when the key (a tab, a filter) or the page
 * changes. A request that is overtaken by a newer one is cancelled. Nothing loads while it is not enabled, such as
 * when the tab it feeds is hidden.
 */
const usePagedResource = <T>(
  key: string,
  fetchPage: (page: number, signal: AbortSignal) => Promise<PaginatedResponse<T>>,
  fallbackMessage: string,
  isEnabled = true,
): PagedResource<T> => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);
  const [response, setResponse] = useState<PaginatedResponse<T> | null>(null);

  useEffect(() => {
    setPage(1);
    setResponse(null);
  }, [key]);

  useEffect(() => {
    if (!isEnabled) return;
    const controller = new AbortController();
    setErrorMessage(null);
    setIsLoading(true);

    fetchPage(page, controller.signal)
      .then((nextResponse) => {
        setResponse(nextResponse);
        setIsLoading(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setErrorMessage(parseApiError(error, fallbackMessage).message);
        setResponse(null);
        setIsLoading(false);
      });

    return () => controller.abort();
    // The fetcher is rebuilt on every render; the key says when it asks for something different
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEnabled, key, page, reloadCount]);

  return {
    count: response?.count ?? 0,
    errorMessage,
    isLoading,
    items: response?.results ?? [],
    page,
    reload: () => setReloadCount((current) => current + 1),
    setPage,
    totalPages: response ? Math.ceil(response.count / DASHBOARD_PAGE_SIZE) : 0,
  };
};

export default usePagedResource;
