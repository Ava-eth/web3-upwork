/**
 * Extended types for the expanded Web3 hiring infrastructure
 * These extend the auto-generated Supabase types with new features
 */

export type JobType = 
  | 'freelance'
  | 'full-time' 
  | 'part-time'
  | 'dao-contributor'
  | 'grant'
  | 'bounty'
  | 'hackathon'
  | 'ambassador'
  | 'kol-campaign'
  | 'advisory'
  | 'quest';

export type CompensationType =
  | 'usdc'
  | 'eth'
  | 'mixed'
  | 'token'
  | 'equity'
  | 'fiat';

export type LocationType =
  | 'remote'
  | 'hybrid'
  | 'onsite'
  | 'anywhere';

export type ExperienceLevel =
  | 'entry'
  | 'mid'
  | 'senior'
  | 'lead'
  | 'principal';

export type MilestoneStatus =
  | 'pending'
  | 'in_progress'
  | 'submitted'
  | 'approved'
  | 'disputed'
  | 'paid';

export type ReviewType = 
  | 'client-to-freelancer'
  | 'freelancer-to-client';

export interface PortfolioLink {
  type: 'github' | 'gitcoin' | 'galxe' | 'taskon' | 'website' | 'ens' | 'other';
  url: string;
  label?: string;
}

export interface ExtendedJob {
  id: string;
  client_address: string;
  title: string;
  description: string;
  budget_usdc: number;
  tags: string[];
  status: string;
  
  // New fields
  job_type: JobType;
  compensation_type: CompensationType;
  salary_range_min?: number;
  salary_range_max?: number;
  is_salary_public: boolean;
  location_type: LocationType;
  location_preference?: string;
  experience_level?: ExperienceLevel;
  duration_weeks?: number;
  company_verified: boolean;
  escrow_enabled: boolean;
  bond_usd?: number | null;
  
  created_at: string;
  updated_at: string;
}

export interface ExtendedProfile {
  address: string;
  display_name: string | null;
  bio: string | null;
  skills: string[];
  avatar_url: string | null;
  role: string;
  
  // Social connections
  github_username?: string;
  twitter_handle?: string;
  ens_name?: string;
  discord_handle?: string;
  
  // Verification
  verified_developer: boolean;
  verified_identity: boolean;
  kyc_completed: boolean;
  
  // Reputation
  reputation_score: number;
  jobs_completed: number;
  total_earned_usd: number;
  success_rate: number;
  
  // Portfolio
  portfolio_links: PortfolioLink[];
  
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  wallet_address: string;
  name: string;
  description?: string;
  website?: string;
  logo_url?: string;
  industry?: string;
  company_size?: string;
  
  // Verification
  verified: boolean;
  kyc_completed: boolean;
  verification_date?: string;
  
  // Trust metrics
  trust_score: number;
  jobs_posted: number;
  avg_payment_time_days?: number;
  payment_success_rate: number;
  
  // Social
  twitter_handle?: string;
  discord_server?: string;
  github_org?: string;
  
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  job_id: string;
  proposal_id?: string;
  title: string;
  description?: string;
  amount_usdc: number;
  status: MilestoneStatus;
  due_date?: string;
  completed_date?: string;
  approved_date?: string;
  paid_date?: string;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  job_id: string;
  reviewer_address: string;
  reviewee_address: string;
  rating: number; // 1-5
  review_text?: string;
  communication_rating?: number;
  quality_rating?: number;
  timeliness_rating?: number;
  review_type: ReviewType;
  created_at: string;
}

// Job category constants based on your vision
export const JOB_CATEGORIES = {
  'smart-contracts': {
    label: 'Smart Contract Dev',
    description: 'Solidity, Rust, Cairo, Move',
    skills: ['Solidity', 'Rust', 'Cairo', 'Move', 'Vyper', 'Foundry', 'Hardhat']
  },
  'frontend-dapps': {
    label: 'Frontend & dApps',
    description: 'React, wagmi, viem, Wallet SDKs',
    skills: ['React', 'Next.js', 'TypeScript', 'wagmi', 'viem', 'ethers.js', 'Web3.js']
  },
  'security': {
    label: 'Security & Audits',
    description: 'Auditors, researchers, fuzzing',
    skills: ['Security Auditing', 'Formal Verification', 'Fuzzing', 'Pentesting']
  },
  'dao-ops': {
    label: 'DAO Contributors',
    description: 'Governance, operations, treasury',
    skills: ['DAO Operations', 'Governance', 'Treasury Management', 'Snapshot', 'Tally']
  },
  'community-growth': {
    label: 'Community & Growth',
    description: 'Managers, moderators, KOL campaigns',
    skills: ['Community Management', 'Discord', 'Telegram', 'Twitter', 'Growth Hacking']
  },
  'content-marketing': {
    label: 'Content & Marketing',
    description: 'Writers, strategists, designers',
    skills: ['Content Writing', 'Marketing', 'Design', 'SEO', 'Social Media']
  },
  'research': {
    label: 'Tokenomics & Research',
    description: 'Economists, cryptographers, AI/ML',
    skills: ['Tokenomics', 'Cryptography', 'Research', 'Economics', 'AI/ML']
  },
  'infrastructure': {
    label: 'Infrastructure & DevOps',
    description: 'Nodes, indexers, MEV, RPC',
    skills: ['DevOps', 'Node Operations', 'Indexers', 'MEV', 'Infrastructure']
  }
} as const;

export const JOB_TYPE_LABELS: Record<JobType, string> = {
  'freelance': 'Freelance Contract',
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  'dao-contributor': 'DAO Contributor',
  'grant': 'Grant',
  'bounty': 'Bug Bounty',
  'hackathon': 'Hackathon',
  'ambassador': 'Ambassador Program',
  'kol-campaign': 'KOL Campaign',
  'advisory': 'Advisory Position',
  'quest': 'Ecosystem Quest'
};

export const COMPENSATION_TYPE_LABELS: Record<CompensationType, string> = {
  'usdc': 'USDC',
  'eth': 'ETH',
  'mixed': 'Crypto Mixed',
  'token': 'Project Tokens',
  'equity': 'Equity/Tokens',
  'fiat': 'Fiat (USD/EUR)'
};
