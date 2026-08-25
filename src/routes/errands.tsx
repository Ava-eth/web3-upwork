import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Navigation, ShieldCheck, ShieldAlert, Loader2, RefreshCw } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { ErrandMapCard } from "@/components/errand-map-card";
import { listJobs } from "@/lib/marketplace";
import { detectVpnOrProxy, haversineKm } from "@/lib/vpn-detector";

export const Route = createFileRoute("/errands")({
  component: ErrandsDiscoveryPage,
  head: () => ({
    meta: [
      { title: "Nearby Time-Sensitive Errands — WORK CHAIN" },
      { name: "description", content: "Discover time-sensitive local errands with on-chain native WORK escrow and tamper-evident video proof." },
    ],
  }),
});

function ErrandsDiscoveryPage() {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [vpnResult, setVpnResult] = useState<any>(null);

  const { data: jobs = [], isLoading, refetch } = useQuery({
    queryKey: ["errand-jobs"],
    queryFn: () => listJobs({ jobType: "errand" as any }),
  });

  const requestLocation = () => {
    setLocating(true);
    if (!navigator.geolocation) {
      setLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserLocation({ lat, lng });
        const vpn = await detectVpnOrProxy(lat, lng);
        setVpnResult(vpn);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true }
    );
  };

  useEffect(() => {
    requestLocation();
  }, []);

  const sortedJobs = [...jobs].map((job) => {
    const jobLat = (job as any).latitude ?? 6.5244;
    const jobLng = (job as any).longitude ?? 3.3792;
    const dist = userLocation ? haversineKm(userLocation.lat, userLocation.lng, jobLat, jobLng) : undefined;
    return { job, dist: dist !== undefined ? Math.round(dist * 10) / 10 : undefined };
  });

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-500 uppercase tracking-wider">
              <Navigation className="h-4 w-4" /> Time-Sensitive Geolocation Marketplace
            </div>
            <h1 className="mt-1 font-display font-black text-3xl sm:text-4xl tracking-tight text-foreground">
              Nearby Errands
            </h1>
            <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
              Real-world errands backed by native WORK smart contract escrow, anonymous burner chat, and tamper-evident local video proof.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={requestLocation}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-xs font-bold transition hover:bg-muted"
            >
              {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              {userLocation ? "Refresh Location" : "Locate Nearby"}
            </button>
            <Link
              to="/post-job"
              className="rounded-xl bg-foreground px-4 py-2 text-xs font-bold text-background shadow-sm transition hover:opacity-90"
            >
              Post an Errand →
            </Link>
          </div>
        </div>

        {/* Security & VPN Detection Status Banner */}
        <div className="mt-6 rounded-2xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {vpnResult?.isVpnOrProxy ? (
              <ShieldAlert className="h-5 w-5 text-destructive shrink-0" />
            ) : (
              <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
            )}
            <div>
              <div className="text-xs font-bold text-foreground">
                {vpnResult?.isVpnOrProxy ? "VPN / Proxy Warning Detected" : "Verified Location System Active"}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {vpnResult?.isVpnOrProxy
                  ? "Turn off active VPNs/Proxies before accepting proximity-sensitive errands."
                  : userLocation
                  ? `Location verified (${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)})`
                  : "Allow location access to match nearby errands within walking distance."}
              </p>
            </div>
          </div>
        </div>

        {/* Errand List */}
        <div className="mt-8 space-y-4">
          {isLoading ? (
            <div className="text-center py-12 text-sm text-muted-foreground">Finding nearby errands...</div>
          ) : sortedJobs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center">
              <MapPin className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <h3 className="font-bold text-base text-foreground">No errands posted yet</h3>
              <p className="text-xs text-muted-foreground mt-1">Be the first to post a time-sensitive local errand with native WORK escrow.</p>
              <Link
                to="/post-job"
                className="mt-4 inline-block rounded-xl bg-foreground px-5 py-2.5 text-xs font-bold text-background"
              >
                Post First Errand
              </Link>
            </div>
          ) : (
            sortedJobs.map(({ job, dist }) => (
              <ErrandMapCard
                key={job.id}
                job={job as any}
                userDistanceKm={dist}
                isVpnFlagged={vpnResult?.isVpnOrProxy}
              />
            ))
          )}
        </div>
      </section>
    </ResponsiveLayout>
  );
}
