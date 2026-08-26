import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { FeaturedBoardData, FeaturedProfile, FeaturedSettings } from "./featured-profiles";

const DEFAULT_SETTINGS: FeaturedSettings = {
  enabled: true,
  slot_count: 5,
  price_work: 50,
  duration_hours: 24,
  require_kyc: false,
  allow_renewal: true,
};

const STARTER_PROFILES: FeaturedProfile[] = [
  {
    id: "starter_1",
    address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    display_name: "alex.work",
    tagline: "I deliver fast. No unnecessary questions.",
    location: "London, UK (UTC+1)",
    rating: 4.98,
    completed_tasks: 42,
    status: "active",
    duration_hours: 24,
    price_work: 50,
    is_verified: true,
  },
  {
    id: "starter_2",
    address: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
    display_name: "sarah.work",
    tagline: "Reliable, discreet and gets the job done.",
    location: "New York, USA (EST)",
    rating: 5.0,
    completed_tasks: 68,
    status: "active",
    duration_hours: 24,
    price_work: 50,
    is_verified: true,
  },
  {
    id: "starter_3",
    address: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
    display_name: "mike.work",
    tagline: "Fast execution. Your business stays your business.",
    location: "Berlin, DE (CET)",
    rating: 4.95,
    completed_tasks: 31,
    status: "active",
    duration_hours: 24,
    price_work: 50,
    is_verified: true,
  },
  {
    id: "starter_4",
    address: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65",
    display_name: "elena.work",
    tagline: "Professional, quiet and dependable.",
    location: "Tokyo, JP (JST)",
    rating: 5.0,
    completed_tasks: 54,
    status: "active",
    duration_hours: 24,
    price_work: 50,
    is_verified: true,
  },
  {
    id: "starter_5",
    address: "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc",
    display_name: "david.work",
    tagline: "On-demand errands & hardware verification.",
    location: "Singapore (SGT)",
    rating: 4.92,
    completed_tasks: 29,
    status: "active",
    duration_hours: 24,
    price_work: 50,
    is_verified: true,
  },
];

export async function fetchFeaturedSettings(): Promise<FeaturedSettings> {
  try {
    const { data } = await supabaseAdmin
      .from("featured_errand_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (data) {
      return {
        enabled: data.enabled ?? true,
        slot_count: data.slot_count ?? 5,
        price_work: Number(data.price_work ?? 50),
        duration_hours: Number(data.duration_hours ?? 24),
        require_kyc: !!data.require_kyc,
        allow_renewal: data.allow_renewal ?? true,
      };
    }
  } catch {}
  return DEFAULT_SETTINGS;
}

export async function processAndGetFeaturedBoard(viewerAddress?: string): Promise<FeaturedBoardData> {
  const settings = await fetchFeaturedSettings();
  const now = new Date();
  const nowIso = now.toISOString();

  let dbActive: any[] = [];
  let dbQueued: any[] = [];

  try {
    // 1. Expire outdated active profiles
    await supabaseAdmin
      .from("featured_errand_profiles")
      .update({ status: "expired", updated_at: nowIso })
      .eq("status", "active")
      .lt("expires_at", nowIso);

    // 2. Fetch current active profiles
    const { data: activeRows } = await supabaseAdmin
      .from("featured_errand_profiles")
      .select("*")
      .eq("status", "active")
      .order("started_at", { ascending: true });

    dbActive = activeRows ?? [];

    // 3. Promote queued if slots available
    const availableSlots = settings.slot_count - dbActive.length;
    if (availableSlots > 0) {
      const { data: nextInQueue } = await supabaseAdmin
        .from("featured_errand_profiles")
        .select("*")
        .eq("status", "queued")
        .order("queue_position", { ascending: true })
        .limit(availableSlots);

      if (nextInQueue && nextInQueue.length > 0) {
        for (const item of nextInQueue) {
          const durationHours = item.duration_hours || settings.duration_hours;
          const expiresAt = new Date(Date.now() + durationHours * 3600 * 1000).toISOString();

          await supabaseAdmin
            .from("featured_errand_profiles")
            .update({
              status: "active",
              queue_position: null,
              started_at: nowIso,
              expires_at: expiresAt,
              updated_at: nowIso,
            })
            .eq("id", item.id);

          dbActive.push({
            ...item,
            status: "active",
            started_at: nowIso,
            expires_at: expiresAt,
          });
        }
      }
    }

    // 4. Fetch queued profiles
    const { data: queuedRows } = await supabaseAdmin
      .from("featured_errand_profiles")
      .select("*")
      .eq("status", "queued")
      .order("queue_position", { ascending: true });

    dbQueued = queuedRows ?? [];
  } catch (err) {
    console.warn("Featured errand board database read:", err);
  }

  // If active profiles < slot count, pad with deterministic starter profiles
  const finalActive: FeaturedProfile[] = [...dbActive.map(formatProfile)];
  let idx = 0;
  while (finalActive.length < settings.slot_count && idx < STARTER_PROFILES.length) {
    const starter = STARTER_PROFILES[idx]!;
    if (!finalActive.some((p) => p.display_name === starter.display_name)) {
      const remainingMs = (idx + 1) * 3600 * 1000 + 45 * 60 * 1000;
      finalActive.push({
        ...starter,
        started_at: new Date(Date.now() - 3600 * 1000).toISOString(),
        expires_at: new Date(Date.now() + remainingMs).toISOString(),
      });
    }
    idx++;
  }

  // Check viewer's status
  const normalizedViewer = viewerAddress?.toLowerCase();
  let userQueuePosition: number | null = null;
  let userIsActive = false;
  let userActiveExpiresAt: string | null = null;

  if (normalizedViewer) {
    const activeEntry = finalActive.find((p) => p.address.toLowerCase() === normalizedViewer);
    if (activeEntry) {
      userIsActive = true;
      userActiveExpiresAt = activeEntry.expires_at || null;
    } else {
      const queuedIdx = dbQueued.findIndex((p) => p.address.toLowerCase() === normalizedViewer);
      if (queuedIdx >= 0) {
        userQueuePosition = queuedIdx + 1;
      }
    }
  }

  return {
    active: finalActive.slice(0, settings.slot_count),
    userQueuePosition,
    userIsActive,
    userActiveExpiresAt,
    totalQueued: dbQueued.length,
    settings,
  };
}

function formatProfile(raw: any): FeaturedProfile {
  return {
    id: raw.id,
    address: raw.address,
    display_name: raw.display_name || "Anonymous Runner",
    avatar_url: raw.avatar_url,
    tagline: raw.tagline || "Reliable, discreet and gets the job done.",
    location: raw.location || "Global (Remote)",
    rating: Number(raw.rating ?? 5.0),
    completed_tasks: Number(raw.completed_tasks ?? 12),
    status: raw.status,
    queue_position: raw.queue_position,
    started_at: raw.started_at,
    expires_at: raw.expires_at,
    duration_hours: Number(raw.duration_hours ?? 24),
    price_work: Number(raw.price_work ?? 50),
    is_verified: true,
  };
}

export async function enterFeaturedQueue(input: {
  address: string;
  tagline: string;
  location?: string;
  displayName?: string;
  avatarUrl?: string;
}) {
  const settings = await fetchFeaturedSettings();
  if (!settings.enabled) throw new Error("Featured Errand Board is currently paused by admin.");

  const normalized = input.address.toLowerCase();

  // Check existing active or queued
  const { data: existing } = await supabaseAdmin
    .from("featured_errand_profiles")
    .select("id, status")
    .eq("address", normalized)
    .in("status", ["active", "queued"])
    .maybeSingle();

  if (existing) {
    throw new Error(`You are already ${existing.status === "active" ? "active on the board" : "waiting in the queue"}.`);
  }

  // 1. Verify and deduct WORK balance
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("work_balance")
    .eq("address", normalized)
    .maybeSingle();

  const currentWork = Number(profile?.work_balance ?? 0);
  const cost = settings.price_work;

  if (currentWork < cost) {
    throw new Error(
      `Insufficient WORK balance. You need ${cost} WORK (you currently have ${currentWork.toFixed(2)} WORK). Top up your in-app wallet or claim testnet WORK first.`
    );
  }

  // Deduct fee: 30% to Treasury, 70% to Staker Distribution Contract (DC)
  const treasuryCut = cost * 0.3;
  const stakerCut = cost * 0.7;

  await supabaseAdmin
    .from("profiles")
    .update({ work_balance: currentWork - cost })
    .eq("address", normalized);

  // Record revenue transaction
  try {
    await supabaseAdmin.from("custodial_transactions").insert({
      owner_address: normalized,
      kind: "featured_billboard",
      work_delta: -cost,
      note: `5-Slot Errand Board Placement (${cost} WORK: ${treasuryCut.toFixed(2)} to Treasury, ${stakerCut.toFixed(2)} to Stakers)`,
    });
  } catch {}

  const { data: activeCount } = await supabaseAdmin
    .from("featured_errand_profiles")
    .select("id", { count: "exact" })
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString());

  const currentActive = activeCount?.length ?? 0;
  const now = new Date();
  const nowIso = now.toISOString();

  if (currentActive < settings.slot_count) {
    // Immediately active
    const expiresAt = new Date(Date.now() + settings.duration_hours * 3600 * 1000).toISOString();
    const { data, error } = await supabaseAdmin
      .from("featured_errand_profiles")
      .insert({
        address: normalized,
        display_name: input.displayName || "Runner",
        avatar_url: input.avatarUrl,
        tagline: input.tagline.trim(),
        location: input.location?.trim() || "Global",
        status: "active",
        started_at: nowIso,
        expires_at: expiresAt,
        duration_hours: settings.duration_hours,
        price_work: settings.price_work,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return { status: "active", entry: data };
  } else {
    // Enter queue
    const { data: queueItems } = await supabaseAdmin
      .from("featured_errand_profiles")
      .select("id")
      .eq("status", "queued");

    const position = (queueItems?.length ?? 0) + 1;
    const { data, error } = await supabaseAdmin
      .from("featured_errand_profiles")
      .insert({
        address: normalized,
        display_name: input.displayName || "Runner",
        avatar_url: input.avatarUrl,
        tagline: input.tagline.trim(),
        location: input.location?.trim() || "Global",
        status: "queued",
        queue_position: position,
        duration_hours: settings.duration_hours,
        price_work: settings.price_work,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return { status: "queued", queuePosition: position, entry: data };
  }
}
