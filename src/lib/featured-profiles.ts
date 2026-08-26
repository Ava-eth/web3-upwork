export interface FeaturedProfile {
  id: string;
  address: string;
  display_name: string;
  avatar_url?: string;
  tagline: string;
  location?: string;
  rating?: number;
  completed_tasks?: number;
  status: "active" | "queued" | "expired" | "cancelled";
  queue_position?: number | null;
  started_at?: string | null;
  expires_at?: string | null;
  duration_hours: number;
  price_work: number;
  is_verified?: boolean;
}

export interface FeaturedSettings {
  enabled: boolean;
  slot_count: number;
  price_work: number;
  duration_hours: number;
  require_kyc: boolean;
  allow_renewal: boolean;
}

export interface FeaturedBoardData {
  active: FeaturedProfile[];
  userQueuePosition: number | null;
  userIsActive: boolean;
  userActiveExpiresAt: string | null;
  totalQueued: number;
  settings: FeaturedSettings;
}
