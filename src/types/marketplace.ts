import {PaginatedResponse} from 'types/pagination';

export type BountyStatus =
  | 'cancelled'
  | 'completed'
  | 'disputed'
  | 'draft'
  | 'expired'
  | 'in_progress'
  | 'open'
  | 'revision_requested'
  | 'submitted';

export type BountyCategory =
  | 'backend'
  | 'bug_fix'
  | 'design'
  | 'devops'
  | 'documentation'
  | 'frontend'
  | 'full_stack'
  | 'mobile'
  | 'open_source'
  | 'security'
  | 'testing';

export type BountyDifficulty = 'advanced' | 'beginner' | 'expert' | 'intermediate';

export type ApplicationStatus = 'accepted' | 'pending' | 'rejected' | 'withdrawn';

export type EscrowStatus = 'held' | 'refunded' | 'released';

// Actions the server allows the current member to take on a bounty. The interface only shows what is listed.
export type BountyAction =
  | 'abandon'
  | 'accept_application'
  | 'apply'
  | 'approve'
  | 'cancel'
  | 'dispute'
  | 'edit'
  | 'publish'
  | 'reject_application'
  | 'request_revision'
  | 'submit'
  | 'withdraw_application';

export interface MarketplaceUser {
  avatar: string | null;
  id: number;
  username: string;
}

export interface BountyEscrow {
  amount: number;
  funded_at: string;
  outstanding_amount: number;
  settled_at: string | null;
  status: EscrowStatus;
}

export interface BountyListItem {
  application_count: number;
  application_deadline: string;
  category: BountyCategory;
  closed_at: string | null;
  created_date: string;
  creator: MarketplaceUser;
  description_preview: string;
  developer: MarketplaceUser | null;
  difficulty: BountyDifficulty;
  escrow: BountyEscrow | null;
  id: number;
  published_at: string | null;
  reward: number;
  skills: string[];
  status: BountyStatus;
  title: string;
  work_deadline: string | null;
  work_duration_days: number;
}

export interface BountyApplication {
  applicant: MarketplaceUser;
  bounty: number;
  created_date: string;
  decided_at: string | null;
  estimated_days: number;
  experience: string;
  id: number;
  links: string[];
  proposal: string;
  status: ApplicationStatus;
}

export interface BountySubmission {
  created_date: string;
  deliverable_urls: string[];
  developer: MarketplaceUser;
  id: number;
  instructions: string;
  number: number;
  pull_request_url: string;
  revision_feedback: string;
  revision_requested_at: string | null;
  summary: string;
  testing_notes: string;
}

export interface BountyDispute {
  created_date: string;
  opened_by: MarketplaceUser | null;
  previous_status: BountyStatus;
  reason: string;
  resolution: '' | 'refund' | 'release';
  resolution_reason: string;
  resolved_at: string | null;
}

export interface Bounty extends BountyListItem {
  acceptance_criteria: string;
  additional_instructions: string;
  assigned_at: string | null;
  description: string;
  dispute: BountyDispute | null;
  issue_url: string;
  permitted_actions: BountyAction[];
  repository_url: string;
  submissions: BountySubmission[];
  submitted_at: string | null;
  timeout_at: string | null;
  version: number;
  viewer_application: BountyApplication | null;
}

export interface BountyEvent {
  actor: MarketplaceUser | null;
  created_date: string;
  event_type: string;
  from_status: BountyStatus;
  id: number;
  ledger_entry: {amount: number; created_date: string; entry_type: 'funding' | 'payout' | 'refund'; id: number} | null;
  metadata: Record<string, unknown>;
  to_status: BountyStatus;
}

export interface MyApplication extends Omit<BountyApplication, 'bounty'> {
  bounty: Pick<BountyListItem, 'application_deadline' | 'creator' | 'id' | 'reward' | 'status' | 'title'>;
}

export interface Earning {
  amount: number;
  bounty: {id: number; title: string};
  created_date: string;
  id: number;
}

export interface MarketplaceSummary {
  applications: Partial<Record<ApplicationStatus, number>>;
  created: {
    counts: Partial<Record<BountyStatus, number>>;
    outstanding_escrow: number;
    total_funded: number;
  };
  work: {
    completed: number;
    counts: Partial<Record<BountyStatus, number>>;
    total_earned: number;
  };
}

export interface ContributorRecord {
  bounties_completed: number;
  bounties_funded: number;
  bounties_paid_out: number;
  recent_contributions: Earning[];
  total_earned: number;
  user_id: number;
}

export interface BountyDraftFields {
  acceptance_criteria: string;
  additional_instructions: string;
  application_deadline: string;
  category: BountyCategory;
  description: string;
  difficulty: BountyDifficulty;
  issue_url: string;
  repository_url: string;
  reward: number;
  skills: string[];
  title: string;
  work_duration_days: number;
}

export interface CreateBountyRequest extends BountyDraftFields {
  request_id: string;
}

export interface BountyActionRequest {
  expected_version: number;
  request_id: string;
}

export interface ReasonRequest extends BountyActionRequest {
  reason: string;
}

export interface RevisionRequest extends BountyActionRequest {
  feedback: string;
}

export interface SubmitWorkRequest extends BountyActionRequest {
  deliverable_urls: string[];
  instructions: string;
  pull_request_url: string;
  summary: string;
  testing_notes: string;
}

export interface ApplyRequest {
  estimated_days: number;
  experience: string;
  links: string[];
  proposal: string;
  request_id: string;
}

export interface BountyListParams {
  category?: string;
  creator?: number;
  difficulty?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
  reward_max?: number;
  reward_min?: number;
  search?: string;
  skill?: string;
  status?: string;
}

export interface StatusListParams {
  page?: number;
  page_size?: number;
  status?: string;
}

export type BountyPage = PaginatedResponse<BountyListItem>;
