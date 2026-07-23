import { supabase } from "@/integrations/supabase/client";

// Types for trust scores
export type OrganizationTrustScore = {
  id: string;
  organization_id: string;
  overall_score: number;
  payment_reliability_score: number;
  responsiveness_score: number;
  scope_clarity_score: number;
  professionalism_score: number;
  total_contracts_posted: number;
  total_contracts_completed: number;
  completion_rate: number;
  average_payment_time_hours: number | null;
  on_time_payment_rate: number;
  appeals_filed_against: number;
  appeals_won: number;
  appeals_lost: number;
  average_rating: number;
  total_reviews: number;
  response_time_hours: number | null;
  repeat_hire_percentage: number;
  scope_creep_incidents: number;
  ghosting_incidents: number;
  created_at: string;
  updated_at: string;
  last_calculated_at: string;
};

export type FreelancerTrustScore = {
  id: string;
  freelancer_address: string;
  overall_score: number;
  delivery_quality_score: number;
  communication_score: number;
  timeliness_score: number;
  professionalism_score: number;
  jobs_completed: number;
  total_earned_usdc: number;
  completion_rate: number;
  on_time_delivery_rate: number;
  appeals_filed: number;
  appeals_won: number;
  appeals_lost: number;
  average_rating: number;
  total_reviews: number;
  response_time_hours: number | null;
  contract_abandonment_count: number;
  reputation_level: "newcomer" | "rising" | "established" | "expert" | "elite";
  created_at: string;
  updated_at: string;
  last_calculated_at: string;
};

// Get organization trust score
export async function getOrganizationTrustScore(
  organizationId: string
): Promise<OrganizationTrustScore | null> {
  const { data, error } = await supabase
    .from("organization_trust_scores")
    .select("*")
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) throw error;
  return data as OrganizationTrustScore | null;
}

// Get freelancer trust score
export async function getFreelancerTrustScore(
  address: string
): Promise<FreelancerTrustScore | null> {
  const { data, error } = await supabase
    .from("freelancer_trust_scores")
    .select("*")
    .eq("freelancer_address", address.toLowerCase())
    .maybeSingle();

  if (error) throw error;
  return data as FreelancerTrustScore | null;
}

// Initialize freelancer trust score (called on first profile creation)
export async function initializeFreelancerTrustScore(address: string) {
  const { data, error } = await supabase
    .from("freelancer_trust_scores")
    .insert({
      freelancer_address: address.toLowerCase(),
      overall_score: 50,
      delivery_quality_score: 50,
      communication_score: 50,
      timeliness_score: 50,
      professionalism_score: 50,
      reputation_level: "newcomer",
    })
    .select()
    .single();

  if (error) throw error;
  return data as FreelancerTrustScore;
}

// Initialize organization trust score
export async function initializeOrganizationTrustScore(organizationId: string) {
  const { data, error } = await supabase
    .from("organization_trust_scores")
    .insert({
      organization_id: organizationId,
      overall_score: 50,
      payment_reliability_score: 50,
      responsiveness_score: 50,
      scope_clarity_score: 50,
      professionalism_score: 50,
    })
    .select()
    .single();

  if (error) throw error;
  return data as OrganizationTrustScore;
}

// Calculate reputation level based on jobs completed
export function calculateReputationLevel(jobsCompleted: number): FreelancerTrustScore["reputation_level"] {
  if (jobsCompleted >= 100) return "elite";
  if (jobsCompleted >= 51) return "expert";
  if (jobsCompleted >= 26) return "established";
  if (jobsCompleted >= 11) return "rising";
  return "newcomer";
}

// Format response time in human-readable format
export function formatResponseTime(hours: number | null): string {
  if (!hours) return "N/A";
  if (hours < 1) return "< 1 hour";
  if (hours < 24) return `${Math.round(hours)} hours`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"}`;
}

// Get trust score color class
export function getTrustScoreColor(score: number): string {
  if (score >= 80) return "text-green-600";
  if (score >= 60) return "text-blue-600";
  if (score >= 40) return "text-yellow-600";
  return "text-red-600";
}
