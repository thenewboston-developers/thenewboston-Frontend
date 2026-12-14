import axios from 'axios';

import {
  ApplyRequest,
  Bounty,
  BountyActionRequest,
  BountyApplication,
  BountyDraftFields,
  BountyEvent,
  BountyListParams,
  BountyPage,
  ContributorRecord,
  CreateBountyRequest,
  Earning,
  MarketplaceSummary,
  MyApplication,
  ReasonRequest,
  RevisionRequest,
  StatusListParams,
  SubmitWorkRequest,
} from 'types/marketplace';
import {PaginatedResponse} from 'types/pagination';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/marketplace`;
const BOUNTIES_URL = `${BASE_URL}/bounties`;

// Transitions of a bounty that take a request ID and the version the member saw, and answer with the bounty
export type BountyTransition = 'abandon' | 'approve' | 'cancel' | 'dispute' | 'publish' | 'request-revision' | 'submit';

export const getBounties = async (params: BountyListParams, signal?: AbortSignal): Promise<BountyPage> => {
  const response = await axios.get<BountyPage>(BOUNTIES_URL, {...authorizationHeaders(), params, signal});
  return response.data;
};

export const getBounty = async (id: number, signal?: AbortSignal): Promise<Bounty> => {
  const response = await axios.get<Bounty>(`${BOUNTIES_URL}/${id}`, {...authorizationHeaders(), signal});
  return response.data;
};

export const createBounty = async (data: CreateBountyRequest): Promise<Bounty> => {
  const response = await axios.post<Bounty>(BOUNTIES_URL, data, authorizationHeaders());
  return response.data;
};

export const updateBountyDraft = async (id: number, data: Partial<BountyDraftFields>): Promise<Bounty> => {
  const response = await axios.patch<Bounty>(`${BOUNTIES_URL}/${id}`, data, authorizationHeaders());
  return response.data;
};

export const performBountyTransition = async (
  id: number,
  transition: BountyTransition,
  data: BountyActionRequest | ReasonRequest | RevisionRequest | SubmitWorkRequest,
): Promise<Bounty> => {
  const response = await axios.post<Bounty>(`${BOUNTIES_URL}/${id}/${transition}`, data, authorizationHeaders());
  return response.data;
};

export const applyToBounty = async (id: number, data: ApplyRequest): Promise<BountyApplication> => {
  const response = await axios.post<BountyApplication>(`${BOUNTIES_URL}/${id}/apply`, data, authorizationHeaders());
  return response.data;
};

export const getBountyApplications = async (
  bountyId: number,
  params: StatusListParams,
  signal?: AbortSignal,
): Promise<PaginatedResponse<BountyApplication>> => {
  const response = await axios.get<PaginatedResponse<BountyApplication>>(`${BOUNTIES_URL}/${bountyId}/applications`, {
    ...authorizationHeaders(),
    params,
    signal,
  });
  return response.data;
};

export const acceptBountyApplication = async (
  bountyId: number,
  applicationId: number,
  data: BountyActionRequest,
): Promise<Bounty> => {
  const response = await axios.post<Bounty>(
    `${BOUNTIES_URL}/${bountyId}/applications/${applicationId}/accept`,
    data,
    authorizationHeaders(),
  );
  return response.data;
};

export const rejectBountyApplication = async (bountyId: number, applicationId: number): Promise<BountyApplication> => {
  const response = await axios.post<BountyApplication>(
    `${BOUNTIES_URL}/${bountyId}/applications/${applicationId}/reject`,
    {},
    authorizationHeaders(),
  );
  return response.data;
};

export const withdrawBountyApplication = async (
  bountyId: number,
  applicationId: number,
): Promise<BountyApplication> => {
  const response = await axios.post<BountyApplication>(
    `${BOUNTIES_URL}/${bountyId}/applications/${applicationId}/withdraw`,
    {},
    authorizationHeaders(),
  );
  return response.data;
};

export const getBountyEvents = async (
  bountyId: number,
  signal?: AbortSignal,
): Promise<PaginatedResponse<BountyEvent>> => {
  const response = await axios.get<PaginatedResponse<BountyEvent>>(`${BOUNTIES_URL}/${bountyId}/events`, {
    ...authorizationHeaders(),
    params: {page_size: 50},
    signal,
  });
  return response.data;
};

export const getMyBounties = async (params: StatusListParams, signal?: AbortSignal): Promise<BountyPage> => {
  const response = await axios.get<BountyPage>(`${BASE_URL}/my-bounties`, {...authorizationHeaders(), params, signal});
  return response.data;
};

export const getMyWork = async (params: StatusListParams, signal?: AbortSignal): Promise<BountyPage> => {
  const response = await axios.get<BountyPage>(`${BASE_URL}/my-work`, {...authorizationHeaders(), params, signal});
  return response.data;
};

export const getMyApplications = async (
  params: StatusListParams,
  signal?: AbortSignal,
): Promise<PaginatedResponse<MyApplication>> => {
  const response = await axios.get<PaginatedResponse<MyApplication>>(`${BASE_URL}/my-applications`, {
    ...authorizationHeaders(),
    params,
    signal,
  });
  return response.data;
};

export const getMyEarnings = async (
  params: {page?: number; page_size?: number},
  signal?: AbortSignal,
): Promise<PaginatedResponse<Earning>> => {
  const response = await axios.get<PaginatedResponse<Earning>>(`${BASE_URL}/my-earnings`, {
    ...authorizationHeaders(),
    params,
    signal,
  });
  return response.data;
};

export const getMarketplaceSummary = async (signal?: AbortSignal): Promise<MarketplaceSummary> => {
  const response = await axios.get<MarketplaceSummary>(`${BASE_URL}/my-summary`, {...authorizationHeaders(), signal});
  return response.data;
};

export const getContributorRecord = async (userId: number, signal?: AbortSignal): Promise<ContributorRecord> => {
  const response = await axios.get<ContributorRecord>(`${BASE_URL}/contributors/${userId}`, {signal});
  return response.data;
};
