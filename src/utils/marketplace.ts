import {
  ApplicationStatus,
  BountyCategory,
  BountyDifficulty,
  BountyEscrow,
  BountyListItem,
  BountyStatus,
} from 'types/marketplace';

export const BOUNTY_CATEGORY_LABELS: Record<BountyCategory, string> = {
  backend: 'Backend development',
  bug_fix: 'Bug fixes',
  design: 'UI/UX design',
  devops: 'DevOps',
  documentation: 'Documentation',
  frontend: 'Frontend development',
  full_stack: 'Full-stack development',
  mobile: 'Mobile development',
  open_source: 'Open-source contributions',
  security: 'Security',
  testing: 'Testing and QA',
};

export const BOUNTY_DIFFICULTY_LABELS: Record<BountyDifficulty, string> = {
  advanced: 'Advanced',
  beginner: 'Beginner',
  expert: 'Expert',
  intermediate: 'Intermediate',
};

export const BOUNTY_STATUS_LABELS: Record<BountyStatus, string> = {
  cancelled: 'Cancelled',
  completed: 'Completed',
  disputed: 'Disputed',
  draft: 'Draft',
  expired: 'Expired',
  in_progress: 'In progress',
  open: 'Open',
  revision_requested: 'Revision requested',
  submitted: 'Awaiting review',
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  accepted: 'Selected',
  pending: 'Pending',
  rejected: 'Declined',
  withdrawn: 'Withdrawn',
};

// Limits the backend enforces, mirrored so forms can explain them before a request is sent
export const MARKETPLACE_LIMITS = {
  acceptanceCriteria: 10000,
  description: 20000,
  estimatedDays: 365,
  experience: 3000,
  instructions: 5000,
  maxApplicationLinks: 3,
  maxDeliverableLinks: 5,
  maxReward: 1000000000,
  maxSkills: 10,
  maxWorkDurationDays: 180,
  notes: 5000,
  proposal: 5000,
  reason: 5000,
  skill: 32,
  summary: 10000,
  title: 120,
  url: 300,
};

export const GITHUB_REPOSITORY_PATTERN = /^https:\/\/github\.com\/[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}\/?$/;
export const GITHUB_ISSUE_PATTERN =
  /^https:\/\/github\.com\/[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}\/issues\/[1-9]\d{0,9}\/?$/;
export const GITHUB_PULL_REQUEST_PATTERN =
  /^https:\/\/github\.com\/[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}\/pull\/[1-9]\d{0,9}\/?$/;
export const SKILL_PATTERN = /^[a-z0-9][a-z0-9+#./ -]{0,31}$/;

export const formatTnb = (amount: number): string => `${amount.toLocaleString()} TNB`;

/**
 * Normalizes a skill the way the API stores it: lowercase, single spaces.
 */
export const normalizeSkill = (value: string): string => value.trim().split(/\s+/).join(' ').toLowerCase();

/**
 * Whether a link is a plain https:// address without credentials, the only kind the marketplace accepts.
 */
export const isSafeHttpsUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !!url.hostname;
  } catch {
    return false;
  }
};

/**
 * Whether the reward of a bounty is held in escrow right now, backed by coins debited from the creator's wallet.
 */
export const isEscrowFunded = (escrow: BountyEscrow | null): boolean => escrow?.status === 'held';

export const getEscrowLabel = (bounty: Pick<BountyListItem, 'escrow'>): string => {
  switch (bounty.escrow?.status) {
    case 'held':
      return 'Reward in escrow';
    case 'released':
      return 'Paid to developer';
    case 'refunded':
      return 'Refunded to creator';
    default:
      return 'Not funded';
  }
};

export interface ParsedApiError {
  code: string | null;
  fieldErrors: Record<string, string>;
  message: string;
  status: number | null;
}

const readMessage = (value: unknown): {code: string | null; message: string} | null => {
  if (typeof value === 'string') return {code: null, message: value};
  if (Array.isArray(value)) return value.length ? readMessage(value[0]) : null;
  if (value && typeof value === 'object') {
    const {code, message} = value as {code?: unknown; message?: unknown};
    if (typeof message === 'string') return {code: typeof code === 'string' ? code : null, message};
  }
  return null;
};

/**
 * Reads an error the marketplace API answered with. The API reports full details: `{message, code}` for a single
 * problem, a list of them for errors about the request as a whole, and an object of lists for field errors.
 */
export const parseApiError = (error: any, fallback: string): ParsedApiError => {
  const status: number | null = error?.response?.status ?? null;
  const data = error?.response?.data;
  const fieldErrors: Record<string, string> = {};
  let first = readMessage(data);

  if (!first && data && typeof data === 'object' && !Array.isArray(data)) {
    Object.entries(data).forEach(([field, value]) => {
      const detail = readMessage(value);
      if (!detail) return;
      if (field === 'non_field_errors' || field === 'detail') {
        first = first ?? detail;
      } else {
        fieldErrors[field] = detail.message;
      }
    });
    if (!first) {
      const [firstField] = Object.values(fieldErrors);
      if (firstField) first = {code: null, message: firstField};
    }
  }

  return {code: first?.code ?? null, fieldErrors, message: first?.message ?? fallback, status};
};

/**
 * A 409 means the bounty changed since the page loaded it, or another request with the same ID was different.
 * Either way the page must load the bounty again before the member can act on it.
 */
export const isConflictError = (error: any): boolean => error?.response?.status === 409;

// Request IDs for each intent, kept until the request succeeds, so retrying after a failed or ambiguous response
// reuses the same ID and the API can recognize the retry instead of acting twice.
const pendingRequestIds = new Map<string, string>();

export const getRequestId = (intent: string): string => {
  const existing = pendingRequestIds.get(intent);
  if (existing) return existing;
  const requestId = crypto.randomUUID();
  pendingRequestIds.set(intent, requestId);
  return requestId;
};

export const settleRequestId = (intent: string): void => {
  pendingRequestIds.delete(intent);
};

/**
 * Converts the deadline picked in a datetime-local input into an ISO timestamp in the member's time zone.
 */
export const toIsoDeadline = (localValue: string): string => new Date(localValue).toISOString();

/**
 * Formats a timestamp for a datetime-local input, in the member's time zone.
 */
export const toLocalInputValue = (date: Date): string => {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
};

export const formatDate = (value: string | null): string =>
  value ? new Date(value).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}) : '—';

export const formatDateTime = (value: string | null): string =>
  value
    ? new Date(value).toLocaleString(undefined, {
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

/**
 * Sends a request under the request ID of its intent. A response that decides the request (a 4xx) frees the ID, so
 * the next attempt is a new request. A network failure or server error keeps it, because the request may have been
 * applied, and the API recognizes a retry with the same ID instead of moving TNB twice.
 */
export const sendWithRequestId = async <T>(intent: string, send: (requestId: string) => Promise<T>): Promise<T> => {
  const requestId = getRequestId(intent);
  try {
    const result = await send(requestId);
    settleRequestId(intent);
    return result;
  } catch (error: any) {
    const status: number | undefined = error?.response?.status;
    if (status && status < 500) settleRequestId(intent);
    throw error;
  }
};

/**
 * Splits a list of links typed one per line (or separated by commas or spaces).
 */
export const splitLinks = (value: string): string[] =>
  value
    .split(/[\s,]+/)
    .map((link) => link.trim())
    .filter(Boolean);

export const getPlural = (value: number, noun: string, pluralNoun = `${noun}s`): string =>
  `${value.toLocaleString()} ${value === 1 ? noun : pluralNoun}`;
