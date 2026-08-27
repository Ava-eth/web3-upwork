import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAccount } from "wagmi";
import { Link } from "@tanstack/react-router";
import {
  ShieldCheck, Clock, Star, Navigation, Sparkles, UserCheck,
  ChevronRight, ArrowUpRight, Zap, CheckCircle2, AlertCircle, Eye, Coins
} from "lucide-react";
import { getFeaturedBoard, purchaseFeaturedSlot } from "@/lib/featured-profiles.functions";
import { FeaturedProfile } from "@/lib/featured-profiles";
import { getProfile } from "@/lib/marketplace";
import { getPreferredWnsLabel, fullName } from "@/lib/wns";
import { toast } from "sonner";

export function TrustedErrandBoard() {
  const { address } = useAccount();
  const qc = useQueryClient();
  const fetchBoard = useServerFn(getFeaturedBoard);
  const buySlot = useServerFn(purchaseFeaturedSlot);

  const [modalOpen, setModalOpen] = useState(false);
  const [tagline, setTagline] = useState("");
  const [location, setLocation] = useState("");

  const { data: board, isLoading } = useQuery({
    queryKey: ["featured-errand-board", address],
    queryFn: () => fetchBoard({ data: { viewer: address } }),
    refetchInterval: 10000,
  });

  const { data: userProfile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address!),
    enabled: !!address,
  });

  const wnsLabel = getPreferredWnsLabel();
  const userDisplayName = wnsLabel ? fullName(wnsLabel) : userProfile?.display_name || "Runner";

  const buyMut = useMutation({
    mutationFn: (data: { address: string; tagline: string; location?: string }) =>
      buySlot({
        data: {
          address: data.address,
          tagline: data.tagline,
          location: data.location,
          displayName: userDisplayName,
          avatarUrl: userProfile?.avatar_url ?? undefined,
        },
      }),
    onSuccess: (res) => {
      setModalOpen(false);
      setTagline("");
      setLocation("");
      if (res.status === "active") {
        toast.success("Congratulations! Your profile is now live in the Trusted 5 slots!");
      } else {
        toast.success(`You are #${res.queuePosition} in queue. You will activate automatically!`);
      }
      qc.invalidateQueries({ queryKey: ["featured-errand-board"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to join Errand Board");
    },
  });

  const profiles = board?.active ?? [];
  const settings = board?.settings;
  const userIsActive = board?.userIsActive;
  const userQueuePos = board?.userQueuePosition;

  return (
    <div className="rounded-3xl border border-border bg-card/60 backdrop-blur-md p-6 sm:p-7 shadow-sm space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-wider font-mono">
              Live Errand Board
            </span>
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <h2 className="font-display font-black text-xl sm:text-2xl tracking-tight text-foreground flex items-center gap-2">
            <span>TRUSTED PROFILES</span>
            <span className="text-xs font-mono font-normal text-muted-foreground">· 5 Slots Active</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            Five verified operators. One rotating board. Maximum visibility for high-priority errands &amp; tasks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {userIsActive ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
              <span>Your Profile is Live!</span>
            </div>
          ) : userQueuePos ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-600">
              <Clock className="h-4 w-4" />
              <span>Queue Position #{userQueuePos}</span>
            </div>
          ) : (
            <button
              onClick={() => {
                if (!address) {
                  toast.error("Please connect your wallet first");
                  return;
                }
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-foreground text-background px-4 py-2.5 text-xs font-bold shadow-xs hover:opacity-90 transition cursor-pointer"
            >
              <Zap className="h-3.5 w-3.5 fill-current" />
              <span>Get Featured</span>
            </button>
          )}
        </div>
      </div>

      {/* 5 Distinct Profile Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-56 rounded-2xl border border-border bg-muted/40 animate-pulse" />
            ))
          : profiles.map((p, idx) => (
              <ErrandCard key={p.id || idx} profile={p} slotIndex={idx + 1} />
            ))}
      </div>

      {/* Bottom Status / Promo Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 text-xs text-muted-foreground border-t border-border/60">
        <div className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-primary" />
          <span>Server-authoritative 24h rotation · Next queued runner promotes automatically on expiry.</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] font-bold text-foreground">
            {board?.totalQueued ?? 0} runners waiting in queue
          </span>
          <Link to="/errands" className="inline-flex items-center gap-1 font-bold text-primary hover:underline">
            <span>Browse Errands</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Get Featured Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-5">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" /> Get Featured on Errand Board
                </h3>
                <button onClick={() => setModalOpen(false)} className="text-muted-foreground hover:text-foreground text-sm font-bold cursor-pointer">
                  ✕
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Put your profile in front of WorkChain users looking for reliable people to get things done.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl border border-border bg-muted/40 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Placement Price:</span>
                <span className="font-bold font-mono text-foreground">{settings?.price_work ?? 50} WORK</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Placement Duration:</span>
                <span className="font-bold text-foreground">{settings?.duration_hours ?? 24} Hours</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Active Slots:</span>
                <span className="font-bold text-foreground">{profiles.length} / {settings?.slot_count ?? 5} Filled</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Current Queue:</span>
                <span className="font-bold text-foreground">{board?.totalQueued ?? 0} Waiting</span>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!address || !tagline.trim()) return;
                buyMut.mutate({
                  address,
                  tagline: tagline.trim(),
                  location: location.trim() || undefined,
                });
              }}
              className="space-y-4"
            >
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Confidence &amp; Discretion Tagline *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. Reliable, discreet and gets the job done."
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs outline-none focus:border-primary font-medium"
                />
                <span className="text-[10px] text-muted-foreground mt-0.5 block">Max 60 characters</span>
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Location / Timezone (Optional)
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. London, UK (UTC+1)"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs outline-none focus:border-primary font-medium"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-border px-4 py-2.5 text-xs font-bold hover:bg-muted transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={buyMut.isPending || !tagline.trim()}
                  className="flex-1 rounded-xl bg-foreground text-background px-4 py-2.5 text-xs font-bold hover:opacity-90 transition disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {buyMut.isPending ? "Processing..." : `Pay ${settings?.price_work ?? 50} WORK`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ErrandCard({ profile, slotIndex }: { profile: FeaturedProfile; slotIndex: number }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    if (!profile.expires_at) return;

    function update() {
      const diff = new Date(profile.expires_at!).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft("00:00:00");
        return;
      }
      const h = Math.floor(diff / 3600000).toString().padStart(2, "0");
      const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, "0");
      const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, "0");
      setTimeLeft(`${h}:${m}:${s}`);
    }

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [profile.expires_at]);

  return (
    <div className="relative rounded-2xl border border-border bg-card p-4 flex flex-col justify-between space-y-3 hover:border-primary/50 transition-all hover-lift shadow-xs">
      {/* Top Slot Pill & Expiry */}
      <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
        <span className="font-bold px-1.5 py-0.5 rounded bg-muted text-foreground">
          #{slotIndex}
        </span>
        {timeLeft && (
          <span className="flex items-center gap-1 font-semibold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
            <Clock className="h-2.5 w-2.5" />
            <span>{timeLeft}</span>
          </span>
        )}
      </div>

      {/* Runner Identity */}
      <div className="space-y-2">
        <div className="flex items-center gap-2.5">
          <div className="relative shrink-0">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.display_name} className="h-9 w-9 rounded-full object-cover ring-1 ring-border" />
            ) : (
              <div className="h-9 w-9 rounded-full bg-slate-800 text-slate-100 flex items-center justify-center font-bold text-xs ring-1 ring-border">
                {profile.display_name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 border border-background" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="font-bold text-xs text-foreground truncate">{profile.display_name}</span>
              <ShieldCheck className="h-3 w-3 text-emerald-500 shrink-0" />
            </div>
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-0.5 text-amber-500 font-bold">
                <Star className="h-2.5 w-2.5 fill-current" /> {profile.rating ?? 5.0}
              </span>
              <span>· {profile.completed_tasks ?? 12} tasks</span>
            </div>
          </div>
        </div>

        {/* Confidence & Discretion Tagline */}
        <p className="text-[11px] font-medium text-foreground/90 leading-snug line-clamp-2 italic">
          "{profile.tagline}"
        </p>

        {profile.location && (
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground truncate">
            <Navigation className="h-2.5 w-2.5 shrink-0" />
            <span className="truncate">{profile.location}</span>
          </div>
        )}
      </div>

      {/* CTA Button */}
      <Link
        to="/profile/$address"
        params={{ address: profile.address }}
        className="w-full text-center rounded-xl border border-border bg-muted/50 hover:bg-foreground hover:text-background py-1.5 text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1"
      >
        <span>Hire Runner</span>
        <ArrowUpRight className="h-3 w-3" />
      </Link>
    </div>
  );
}
