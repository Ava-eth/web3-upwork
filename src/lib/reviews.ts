import { supabase } from "@/integrations/supabase/client";

export type Review = {
  id: string;
  job_id: string;
  reviewer_address: string;
  reviewee_address: string;
  reviewer_type: "client" | "freelancer";
  rating: number;
  title: string | null;
  comment: string;
  quality_rating: number | null;
  communication_rating: number | null;
  timeliness_rating: number | null;
  professionalism_rating: number | null;
  would_work_again: boolean | null;
  is_public: boolean;
  is_verified: boolean;
  response: string | null;
  response_at: string | null;
  created_at: string;
  updated_at: string;
};

// Get reviews for a user (as reviewee)
export async function getReviewsForUser(address: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("reviewee_address", address.toLowerCase())
    .eq("is_public", true)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data as Review[];
}

// Get review for a specific job by reviewer
export async function getReviewForJob(jobId: string, reviewerAddress: string): Promise<Review | null> {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("job_id", jobId)
    .eq("reviewer_address", reviewerAddress.toLowerCase())
    .maybeSingle();

  if (error) throw error;
  return data as Review | null;
}

/**
 * A review is "verified" only when the job it refers to actually settled
 * through escrow (funds released / job completed on-chain state machine).
 */
export async function isEscrowVerified(jobId: string): Promise<boolean> {
  const { data } = await supabase
    .from("jobs")
    .select("escrow_state, funded_amount_usdc")
    .eq("id", jobId)
    .maybeSingle();
  if (!data) return false;
  const row = data as { escrow_state: string | null; funded_amount_usdc: number | null };
  return row.escrow_state === "released" && Number(row.funded_amount_usdc ?? 0) > 0;
}

// Submit a review
export async function submitReview(input: {
  job_id: string;
  reviewer_address: string;
  reviewee_address: string;
  reviewer_type: "client" | "freelancer";
  rating: number;
  title?: string;
  comment: string;
  quality_rating?: number;
  communication_rating?: number;
  timeliness_rating?: number;
  professionalism_rating?: number;
  would_work_again?: boolean;
  is_public?: boolean;
}) {
  const { data, error } = await supabase
    .from("reviews")
    .insert({
      ...input,
      reviewer_address: input.reviewer_address.toLowerCase(),
      reviewee_address: input.reviewee_address.toLowerCase(),
      is_verified: await isEscrowVerified(input.job_id),
      is_public: input.is_public ?? true,
    })
    .select()
    .single();

  if (error) throw error;
  return data as Review;
}

// Add response to a review
export async function respondToReview(reviewId: string, response: string) {
  const { data, error } = await supabase
    .from("reviews")
    .update({
      response,
      response_at: new Date().toISOString(),
    })
    .eq("id", reviewId)
    .select()
    .single();

  if (error) throw error;
  return data as Review;
}

// Calculate average rating from reviews
export function calculateAverageRating(reviews: Review[]): number {
  if (reviews.length === 0) return 0;
  const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
  return sum / reviews.length;
}

// Get rating distribution
export function getRatingDistribution(reviews: Review[]): { stars: number; count: number }[] {
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => r.rating === stars).length,
  }));
  return distribution;
}
