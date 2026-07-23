import { supabase } from "@/integrations/supabase/client";

export type PortfolioItem = {
  id: string;
  freelancer_address: string;
  title: string;
  description: string | null;
  project_type: string | null;
  thumbnail_url: string | null;
  images: string[];
  videos: string[];
  live_url: string | null;
  github_url: string | null;
  case_study_url: string | null;
  is_verified: boolean;
  verified_by: string | null;
  verified_at: string | null;
  tags: string[];
  skills_used: string[];
  is_featured: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

// Get portfolio items for a freelancer
export async function getPortfolioItems(address: string): Promise<PortfolioItem[]> {
  const { data, error } = await supabase
    .from("portfolio_items")
    .select("*")
    .eq("freelancer_address", address.toLowerCase())
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data as PortfolioItem[];
}

// Get a single portfolio item
export async function getPortfolioItem(id: string): Promise<PortfolioItem | null> {
  const { data, error } = await supabase
    .from("portfolio_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data as PortfolioItem | null;
}

// Create portfolio item
export async function createPortfolioItem(input: {
  freelancer_address: string;
  title: string;
  description?: string;
  project_type?: string;
  thumbnail_url?: string;
  images?: string[];
  videos?: string[];
  live_url?: string;
  github_url?: string;
  case_study_url?: string;
  tags?: string[];
  skills_used?: string[];
  is_featured?: boolean;
  display_order?: number;
}) {
  const { data, error } = await supabase
    .from("portfolio_items")
    .insert({
      ...input,
      freelancer_address: input.freelancer_address.toLowerCase(),
      images: input.images ?? [],
      videos: input.videos ?? [],
      tags: input.tags ?? [],
      skills_used: input.skills_used ?? [],
    })
    .select()
    .single();

  if (error) throw error;
  return data as PortfolioItem;
}

// Update portfolio item
export async function updatePortfolioItem(id: string, updates: Partial<PortfolioItem>) {
  const { data, error } = await supabase
    .from("portfolio_items")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as PortfolioItem;
}

// Delete portfolio item
export async function deletePortfolioItem(id: string) {
  const { error } = await supabase.from("portfolio_items").delete().eq("id", id);
  if (error) throw error;
}

// Reorder portfolio items
export async function reorderPortfolioItems(address: string, itemIds: string[]) {
  const updates = itemIds.map((id, index) => ({
    id,
    display_order: index,
  }));

  const promises = updates.map((update) =>
    supabase
      .from("portfolio_items")
      .update({ display_order: update.display_order })
      .eq("id", update.id)
      .eq("freelancer_address", address.toLowerCase())
  );

  await Promise.all(promises);
}
