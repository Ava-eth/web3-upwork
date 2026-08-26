import { useState } from "react";
import { Filter, X, Search, Coins, MapPin, Briefcase, TrendingUp, CheckCircle2, ShieldCheck, ChevronDown, ChevronUp } from "lucide-react";
import { JOB_CATEGORIES, type JobCategory } from "@/lib/job-categories";
import { JOB_TYPE_LABELS, COMPENSATION_TYPE_LABELS, type JobType, type CompensationType } from "@/lib/extended-types";

interface JobFiltersProps {
  onFilterChange: (filters: FilterState) => void;
}

export interface FilterState {
  search: string;
  categories: JobCategory[];
  jobTypes: JobType[];
  compensationTypes: CompensationType[];
  minBudget?: number;
  maxBudget?: number;
  locationTypes: string[];
  experienceLevels: string[];
  verifiedOnly: boolean;
  escrowOnly: boolean;
}

const initialFilters: FilterState = {
  search: "",
  categories: [],
  jobTypes: [],
  compensationTypes: [],
  locationTypes: [],
  experienceLevels: [],
  verifiedOnly: false,
  escrowOnly: false,
};

export function JobFilters({ onFilterChange }: JobFiltersProps) {
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [isOpen, setIsOpen] = useState(false);
  const [activeFiltersCount, setActiveFiltersCount] = useState(0);

  const updateFilters = (updates: Partial<FilterState>) => {
    const newFilters = { ...filters, ...updates };
    setFilters(newFilters);
    onFilterChange(newFilters);

    let count = 0;
    if (newFilters.search) count++;
    if (newFilters.categories.length) count++;
    if (newFilters.jobTypes.length) count++;
    if (newFilters.minBudget || newFilters.maxBudget) count++;
    if (newFilters.locationTypes.length) count++;
    if (newFilters.experienceLevels.length) count++;
    if (newFilters.verifiedOnly) count++;
    if (newFilters.escrowOnly) count++;
    setActiveFiltersCount(count);
  };

  const clearFilters = () => {
    setFilters(initialFilters);
    onFilterChange(initialFilters);
    setActiveFiltersCount(0);
  };

  const toggleCategory = (category: JobCategory) => {
    const newCategories = filters.categories.includes(category)
      ? filters.categories.filter((c) => c !== category)
      : [...filters.categories, category];
    updateFilters({ categories: newCategories });
  };

  const toggleExperience = (level: string) => {
    const newLevels = filters.experienceLevels.includes(level)
      ? filters.experienceLevels.filter((l) => l !== level)
      : [...filters.experienceLevels, level];
    updateFilters({ experienceLevels: newLevels });
  };

  const toggleLocation = (loc: string) => {
    const newLocs = filters.locationTypes.includes(loc)
      ? filters.locationTypes.filter((l) => l !== loc)
      : [...filters.locationTypes, loc];
    updateFilters({ locationTypes: newLocs });
  };

  return (
    <>
      {/* Mobile Trigger Button */}
      <div className="lg:hidden mb-4">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between px-4 py-3 bg-card border border-border rounded-2xl font-bold text-sm shadow-sm"
        >
          <span className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-primary" />
            Filter &amp; Search Jobs
            {activeFiltersCount > 0 && (
              <span className="px-2 py-0.5 bg-primary text-primary-foreground rounded-full text-xs font-bold">
                {activeFiltersCount}
              </span>
            )}
          </span>
          {isOpen ? <X className="w-4 h-4" /> : <Filter className="w-4 h-4" />}
        </button>
      </div>

      {/* Upwork-Style Filter Sidebar */}
      <aside
        className={`
          fixed lg:relative inset-0 lg:inset-auto z-50 lg:z-0
          bg-background lg:bg-transparent
          transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {isOpen && (
          <div className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm -z-10" onClick={() => setIsOpen(false)} />
        )}

        <div className="h-full lg:h-auto w-80 max-w-[85vw] bg-card border-r lg:border lg:rounded-3xl border-border overflow-y-auto p-5 space-y-6 shadow-sm">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h2 className="font-display font-black text-lg flex items-center gap-2 text-foreground">
              <Filter className="w-4 h-4 text-primary" />
              Filter Jobs
            </h2>
            {activeFiltersCount > 0 && (
              <button
                onClick={clearFilters}
                className="text-xs font-bold text-primary hover:underline"
              >
                Clear all ({activeFiltersCount})
              </button>
            )}
          </div>

          {/* Search Keyword */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Search by Keywords</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                value={filters.search}
                onChange={(e) => updateFilters({ search: e.target.value })}
                placeholder="Title, skills, keywords..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-border bg-background outline-none focus:border-primary font-medium"
              />
            </div>
          </div>

          {/* Verification & Escrow Toggles */}
          <div className="space-y-2.5 pt-4 border-t border-border">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Client &amp; Payment Security</label>
            
            <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={filters.escrowOnly}
                onChange={(e) => updateFilters({ escrowOnly: e.target.checked })}
                className="rounded border-border text-primary focus:ring-primary h-4 w-4"
              />
              <span className="flex items-center gap-1 text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> WORK Escrow Funded Only
              </span>
            </label>

            <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={filters.verifiedOnly}
                onChange={(e) => updateFilters({ verifiedOnly: e.target.checked })}
                className="rounded border-border text-primary focus:ring-primary h-4 w-4"
              />
              <span className="flex items-center gap-1 text-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-500" /> Verified Organisations Only
              </span>
            </label>
          </div>

          {/* Experience Level */}
          <div className="space-y-2.5 pt-4 border-t border-border">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Experience Level</label>
            {["entry", "intermediate", "expert"].map((level) => (
              <label key={level} className="flex items-center gap-2.5 text-xs font-medium cursor-pointer capitalize">
                <input
                  type="checkbox"
                  checked={filters.experienceLevels.includes(level)}
                  onChange={() => toggleExperience(level)}
                  className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                />
                <span className="text-foreground">{level === "entry" ? "Entry Level" : level === "intermediate" ? "Intermediate" : "Expert / Lead"}</span>
              </label>
            ))}
          </div>

          {/* Location Type */}
          <div className="space-y-2.5 pt-4 border-t border-border">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Location</label>
            {["remote", "hybrid", "onsite"].map((loc) => (
              <label key={loc} className="flex items-center gap-2.5 text-xs font-medium cursor-pointer capitalize">
                <input
                  type="checkbox"
                  checked={filters.locationTypes.includes(loc)}
                  onChange={() => toggleLocation(loc)}
                  className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                />
                <span className="text-foreground">{loc}</span>
              </label>
            ))}
          </div>

          {/* Categories & Skills */}
          <div className="space-y-2.5 pt-4 border-t border-border">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Category</label>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {(Object.keys(JOB_CATEGORIES) as JobCategory[]).map((cat) => (
                <label key={cat} className="flex items-center gap-2.5 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.categories.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                    className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                  />
                  <span className="text-foreground truncate">{JOB_CATEGORIES[cat].label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Budget Range (WORK Tokens) */}
          <div className="space-y-2.5 pt-4 border-t border-border">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Budget Range (WORK)</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Min WORK"
                value={filters.minBudget || ""}
                onChange={(e) => updateFilters({ minBudget: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-border bg-background outline-none font-mono"
              />
              <input
                type="number"
                placeholder="Max WORK"
                value={filters.maxBudget || ""}
                onChange={(e) => updateFilters({ maxBudget: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-border bg-background outline-none font-mono"
              />
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
