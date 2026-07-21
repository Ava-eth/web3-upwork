/**
 * Types for the Three-Layer Contract System
 * Appeal, Jury, and Reputation Management
 */

// ============================================
// APPEAL TYPES
// ============================================

export type AppealType =
  | 'non_payment'           // Client won't pay despite completion
  | 'non_delivery'          // Freelancer didn't deliver
  | 'scope_change'          // Requirements changed midway
  | 'quality_dispute'       // Deliverable quality issues
  | 'plagiarism'            // Work stolen/copied
  | 'abandonment'           // Party disappeared
  | 'endless_revisions'     // Client keeps requesting changes
  | 'other';

export type AppealStatus =
  | 'open'                  // Appeal just opened
  | 'evidence_collection'   // Parties submitting evidence
  | 'ai_review'             // AI analyzing case
  | 'ai_proposal'           // AI suggested resolution
  | 'jury_selection'        // Selecting jury members
  | 'jury_review'           // Jury analyzing evidence
  | 'voting'                // Jury voting
  | 'resolved'              // Decision made
  | 'executed';             // Resolution executed on blockchain

export type VoteDecision =
  | 'favor_freelancer'      // Freelancer wins
  | 'favor_client'          // Client wins
  | 'split'                 // Partial refund/payment
  | 'abstain';              // Not enough information

export type EvidenceType =
  | 'chat_logs'
  | 'files'
  | 'github_commits'
  | 'milestone_history'
  | 'wallet_transactions'
  | 'screenshots'
  | 'videos'
  | 'other';

export interface Appeal {
  id: string;
  contract_id: string;
  job_id?: string;
  
  // Parties
  appellant_address: string;
  respondent_address: string;
  
  // Appeal details
  appeal_type: AppealType;
  reason: string;
  evidence_ipfs_hash?: string;
  
  // Status
  status: AppealStatus;
  
  // Timestamps
  opened_at: string;
  evidence_period_end?: string;
  ai_review_completed_at?: string;
  jury_selected_at?: string;
  voting_started_at?: string;
  resolved_at?: string;
  executed_at?: string;
  
  // Appeal fee
  appeal_fee_amount?: number;
  appeal_fee_token: string;
  appeal_fee_returned: boolean;
  
  // AI analysis
  ai_analysis_ipfs_hash?: string;
  ai_proposed_resolution?: AIResolution;
  ai_confidence_score?: number;
  ai_resolution_accepted?: boolean;
  
  // Final resolution
  resolution_client_refund_percent?: number;
  resolution_freelancer_payment_percent?: number;
  resolution_platform_retain_percent?: number;
  resolution_rationale?: string;
  resolution_executed: boolean;
  
  // Blockchain
  blockchain_network?: string;
  contract_address?: string;
  appeal_tx_hash?: string;
  resolution_tx_hash?: string;
  
  created_at: string;
  updated_at: string;
}

export interface AppealEvidence {
  id: string;
  appeal_id: string;
  submitter_address: string;
  evidence_type: EvidenceType;
  title: string;
  description?: string;
  ipfs_hash?: string;
  external_url?: string;
  file_size_bytes?: number;
  mime_type?: string;
  submitted_at: string;
  verified: boolean;
  created_at: string;
}

export interface AIResolution {
  recommended_decision: VoteDecision;
  confidence_score: number;
  client_refund_percent?: number;
  freelancer_payment_percent?: number;
  reasoning: string;
  detailed_analysis?: string;
}

// ============================================
// JURY TYPES
// ============================================

export type JuryAssignmentStatus =
  | 'assigned'
  | 'accepted'
  | 'reviewing'
  | 'voted'
  | 'completed'
  | 'recused';

export interface Juror {
  id: string;
  wallet_address: string;
  
  // Eligibility
  reputation_score: number;
  verified_identity: boolean;
  contracts_completed: number;
  successful_jury_votes: number;
  total_jury_votes: number;
  
  // Staking
  staked_amount: number;
  staked_token?: string;
  
  // Status
  active: boolean;
  banned: boolean;
  ban_reason?: string;
  
  // Performance
  accuracy_rate?: number;
  avg_response_time_hours?: number;
  total_rewards_earned: number;
  
  // Availability
  available_for_cases: boolean;
  max_concurrent_cases: number;
  current_active_cases: number;
  
  // Profile
  bio?: string;
  expertise_areas: string[];
  languages: string[];
  
  created_at: string;
  updated_at: string;
  last_active_at: string;
}

export interface JuryAssignment {
  id: string;
  appeal_id: string;
  juror_id: string;
  
  // Assignment
  assigned_at: string;
  assignment_method: 'random' | 'expertise_match' | 'reputation_based';
  
  // Status
  status: JuryAssignmentStatus;
  accepted_at?: string;
  recusal_reason?: string;
  
  // Review
  evidence_reviewed: boolean;
  time_spent_minutes?: number;
  
  // Vote
  vote_decision?: VoteDecision;
  vote_reasoning?: string;
  vote_confidence?: number;
  voted_at?: string;
  
  // Rewards
  reward_amount?: number;
  reward_token?: string;
  reward_paid: boolean;
  reward_tx_hash?: string;
  
  created_at: string;
  updated_at: string;
}

// ============================================
// REPUTATION TYPES
// ============================================

export type ReputationEventType =
  | 'contract_completed'
  | 'appeal_won'
  | 'appeal_lost'
  | 'late_delivery'
  | 'abandonment'
  | 'fraud'
  | 'excellent_review'
  | 'poor_review'
  | 'jury_accuracy'
  | 'milestone_approved'
  | 'payment_on_time'
  | 'payment_late'
  | 'scope_creep'
  | 'ghosting'
  | 'quality_work'
  | 'plagiarism_detected';

export interface ReputationHistory {
  id: string;
  wallet_address: string;
  event_type: ReputationEventType;
  points_change: number;
  previous_score: number;
  new_score: number;
  related_job_id?: string;
  related_appeal_id?: string;
  related_review_id?: string;
  description?: string;
  metadata?: Record<string, any>;
  on_chain: boolean;
  tx_hash?: string;
  created_at: string;
}

export interface CompanyTrustScore {
  id: string;
  organization_id?: string;
  wallet_address: string;
  
  // Overall score
  trust_score: number;
  
  // Component scores
  payment_reliability_score: number;
  communication_score: number;
  scope_clarity_score: number;
  professionalism_score: number;
  
  // Metrics
  total_contracts: number;
  completed_contracts: number;
  cancelled_contracts: number;
  
  avg_payment_time_days?: number;
  on_time_payment_rate?: number;
  
  appeals_filed_against: number;
  appeals_won: number;
  appeals_lost: number;
  
  avg_contract_value?: number;
  total_paid_out: number;
  
  repeat_hire_rate?: number;
  avg_review_rating?: number;
  total_reviews: number;
  
  // Red flags
  payment_disputes: number;
  scope_creep_incidents: number;
  ghosting_incidents: number;
  
  last_calculated_at: string;
  created_at: string;
  updated_at: string;
}

// ============================================
// AI ANALYSIS TYPES
// ============================================

export interface AIDisputeAnalysis {
  id: string;
  appeal_id: string;
  
  // Analysis metadata
  model_version: string;
  analysis_started_at: string;
  analysis_completed_at?: string;
  
  // Contract analysis scores
  contract_scope_clarity_score?: number;
  deliverables_match_score?: number;
  timeline_adherence_score?: number;
  
  // Evidence analysis
  evidence_quality_score?: number;
  evidence_consistency_score?: number;
  total_evidence_items?: number;
  
  // Party behavior
  client_behavior_score?: number;
  freelancer_behavior_score?: number;
  communication_quality_score?: number;
  
  // Historical context
  client_past_appeals?: number;
  freelancer_past_appeals?: number;
  similar_case_outcomes?: SimilarCase[];
  
  // Recommendation
  recommended_decision: VoteDecision;
  confidence_score: number;
  confidence_reasoning?: string;
  
  recommended_client_refund_percent?: number;
  recommended_freelancer_payment_percent?: number;
  
  reasoning_summary?: string;
  detailed_analysis_ipfs_hash?: string;
  
  // Outcome tracking
  human_jury_decision?: VoteDecision;
  ai_was_correct?: boolean;
  
  created_at: string;
}

export interface SimilarCase {
  appeal_id: string;
  appeal_type: AppealType;
  resolution: VoteDecision;
  similarity_score: number;
  outcome_summary: string;
}

// ============================================
// UTILITY TYPES
// ============================================

export interface AppealStats {
  total_appeals: number;
  open_appeals: number;
  resolved_appeals: number;
  freelancer_win_rate: number;
  client_win_rate: number;
  split_decision_rate: number;
  avg_resolution_time_hours: number;
  ai_accuracy_rate: number;
}

export interface JurorStats {
  total_jurors: number;
  active_jurors: number;
  avg_accuracy_rate: number;
  total_cases_reviewed: number;
  avg_response_time_hours: number;
}

export interface ReputationBadge {
  type: 'elite' | 'expert' | 'pro' | 'established' | 'new' | 'warning' | 'banned';
  label: string;
  color: string;
  icon: string;
  description: string;
}

// ============================================
// CONSTANTS
// ============================================

export const APPEAL_TYPE_LABELS: Record<AppealType, string> = {
  'non_payment': 'Non-Payment',
  'non_delivery': 'Non-Delivery',
  'scope_change': 'Scope Change',
  'quality_dispute': 'Quality Dispute',
  'plagiarism': 'Plagiarism',
  'abandonment': 'Project Abandonment',
  'endless_revisions': 'Endless Revisions',
  'other': 'Other'
};

export const APPEAL_STATUS_LABELS: Record<AppealStatus, string> = {
  'open': 'Appeal Opened',
  'evidence_collection': 'Collecting Evidence',
  'ai_review': 'AI Analyzing Case',
  'ai_proposal': 'AI Proposal Pending',
  'jury_selection': 'Selecting Jury',
  'jury_review': 'Jury Reviewing',
  'voting': 'Jury Voting',
  'resolved': 'Resolved',
  'executed': 'Executed On-Chain'
};

export const REPUTATION_EVENT_POINTS: Record<ReputationEventType, number> = {
  'contract_completed': 100,
  'appeal_won': 150,
  'appeal_lost': -200,
  'late_delivery': -50,
  'abandonment': -500,
  'fraud': -1000,
  'excellent_review': 50,
  'poor_review': -30,
  'jury_accuracy': 25,
  'milestone_approved': 20,
  'payment_on_time': 25,
  'payment_late': -40,
  'scope_creep': -60,
  'ghosting': -300,
  'quality_work': 40,
  'plagiarism_detected': -800
};

export const JUROR_ELIGIBILITY = {
  MIN_REPUTATION: 500,
  MIN_CONTRACTS_COMPLETED: 10,
  MIN_ACCURACY_RATE: 75, // percentage
  REQUIRED_VERIFIED_IDENTITY: true
};

export const APPEAL_CONFIG = {
  EVIDENCE_PERIOD_HOURS: 48,
  JURY_SIZE: 5,
  JURY_REVIEW_HOURS: 48,
  VOTING_PERIOD_HOURS: 24,
  MIN_APPEAL_FEE_USDC: 50,
  APPEAL_FEE_PERCENT: 0.5, // 0.5% of contract value
  AI_CONFIDENCE_THRESHOLD: 85, // If AI is 85%+ confident, suggest accepting
};

export const TRUST_SCORE_THRESHOLDS = {
  EXCELLENT: 90,
  VERY_GOOD: 75,
  GOOD: 60,
  FAIR: 40,
  POOR: 0
};

// ============================================
// HELPER FUNCTIONS
// ============================================

export function getTrustScoreLabel(score: number): string {
  if (score >= TRUST_SCORE_THRESHOLDS.EXCELLENT) return 'Excellent';
  if (score >= TRUST_SCORE_THRESHOLDS.VERY_GOOD) return 'Very Good';
  if (score >= TRUST_SCORE_THRESHOLDS.GOOD) return 'Good';
  if (score >= TRUST_SCORE_THRESHOLDS.FAIR) return 'Fair';
  return 'Poor';
}

export function getTrustScoreColor(score: number): string {
  if (score >= TRUST_SCORE_THRESHOLDS.EXCELLENT) return 'green';
  if (score >= TRUST_SCORE_THRESHOLDS.VERY_GOOD) return 'blue';
  if (score >= TRUST_SCORE_THRESHOLDS.GOOD) return 'yellow';
  if (score >= TRUST_SCORE_THRESHOLDS.FAIR) return 'orange';
  return 'red';
}

export function getReputationBadge(
  contracts_completed: number,
  success_rate: number,
  reputation_score: number
): ReputationBadge {
  if (reputation_score < 0) {
    return {
      type: 'banned',
      label: 'Banned',
      color: 'red',
      icon: '🚫',
      description: 'Account banned for violations'
    };
  }
  
  if (reputation_score < 200) {
    return {
      type: 'warning',
      label: 'Low Reputation',
      color: 'orange',
      icon: '⚠️',
      description: 'Be cautious when working with this user'
    };
  }
  
  if (contracts_completed >= 50 && success_rate >= 95) {
    return {
      type: 'elite',
      label: 'Elite',
      color: 'purple',
      icon: '👑',
      description: '50+ contracts with 95%+ success rate'
    };
  }
  
  if (contracts_completed >= 25 && success_rate >= 90) {
    return {
      type: 'expert',
      label: 'Expert',
      color: 'blue',
      icon: '⭐',
      description: '25+ contracts with 90%+ success rate'
    };
  }
  
  if (contracts_completed >= 10 && success_rate >= 85) {
    return {
      type: 'pro',
      label: 'Pro',
      color: 'green',
      icon: '✓',
      description: '10+ contracts with 85%+ success rate'
    };
  }
  
  if (contracts_completed >= 3) {
    return {
      type: 'established',
      label: 'Established',
      color: 'gray',
      icon: '✓',
      description: 'Completed multiple contracts'
    };
  }
  
  return {
    type: 'new',
    label: 'New',
    color: 'gray',
    icon: '🆕',
    description: 'New to the platform'
  };
}

export function calculateAppealFee(contractValueUSDC: number): number {
  const feePercent = APPEAL_CONFIG.APPEAL_FEE_PERCENT / 100;
  const calculatedFee = contractValueUSDC * feePercent;
  return Math.max(calculatedFee, APPEAL_CONFIG.MIN_APPEAL_FEE_USDC);
}

export function formatAppealStatus(status: AppealStatus): string {
  return APPEAL_STATUS_LABELS[status] || status;
}

export function formatAppealType(type: AppealType): string {
  return APPEAL_TYPE_LABELS[type] || type;
}

export function isJurorEligible(juror: Juror): boolean {
  return (
    juror.active &&
    !juror.banned &&
    juror.reputation_score >= JUROR_ELIGIBILITY.MIN_REPUTATION &&
    juror.contracts_completed >= JUROR_ELIGIBILITY.MIN_CONTRACTS_COMPLETED &&
    juror.verified_identity === JUROR_ELIGIBILITY.REQUIRED_VERIFIED_IDENTITY &&
    (juror.accuracy_rate === null || juror.accuracy_rate >= JUROR_ELIGIBILITY.MIN_ACCURACY_RATE)
  );
}
