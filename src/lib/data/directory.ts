import type {
  ProfileRow,
  PublicRecommendationRow,
  PublicServiceRequestRow,
} from "@/types/database";
import { createPublicClient } from "@/lib/supabase/public";

export async function getApprovedProfiles(): Promise<ProfileRow[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("status", "approved")
    .order("is_verified", { ascending: false })
    .order("average_rating", { ascending: false })
    .order("recommendation_count", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching approved profiles:", error);
    return [];
  }

  return (data ?? []).map((p) => ({
    ...p,
    average_rating: Number(p.average_rating ?? 0),
  }));
}

export async function getApprovedProfileBySlug(
  slug: string,
): Promise<ProfileRow | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();

  if (error) {
    console.error("Error fetching profile by slug:", error);
    return null;
  }

  return data
    ? {
        ...data,
        average_rating: Number(data.average_rating ?? 0),
      }
    : null;
}

export async function getPublicRecommendationsForProfile(
  profileId: string,
): Promise<PublicRecommendationRow[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("public_recommendations")
    .select("id, profile_id, created_at, recommender_name, note, rating")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching public recommendations:", error);
    return [];
  }

  return (data ?? []).map((r) => ({
    ...r,
    rating: Number(r.rating ?? 5),
  }));
}

export async function getPublicServiceRequests(): Promise<
  PublicServiceRequestRow[]
> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("public_service_requests")
    .select(
      "id, created_at, requester_name, need_description, location, budget_or_urgency",
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching public service requests:", error);
    return [];
  }

  return data ?? [];
}

export async function getPublicServiceRequestCount(): Promise<number> {
  const supabase = createPublicClient();
  if (!supabase) return 0;

  const { count, error } = await supabase
    .from("public_service_requests")
    .select("id", { count: "exact", head: true });

  if (error) {
    console.error("Error counting public service requests:", error);
    return 0;
  }

  return count ?? 0;
}
