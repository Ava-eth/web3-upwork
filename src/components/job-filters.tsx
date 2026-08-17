import { useState } from "react";
import { Filter, X, Search, DollarSign, MapPin, Briefcase, TrendingUp } from "lucide-react";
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
  search: '',
  categories: [],
  jobTypes: [],
  compensationTypes: [],
  locationTypes: [],
  experienceLevels: [],
  verifiedOnly: false,
  escrowOnly: false
};

export function JobFilters({ onFilterChange }: JobFiltersProps) {
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [isOpen, setIsOpen] = useState(false);
  const [activeFiltersCount, setActiveFiltersCount] = useState(0);

  const updateFilters = (updates: Partial<FilterState>) => {
    const newFilters = { ...filters, ...updates };
    setFilters(newFilters);
    onFilterChange(newFilters);
    
    // Count active filters
    let count = 0;
    if (newFilters.search) count++;
    if (newFilters.categories.length) count++;
    if (newFilters.jobTypes.length) count++;
    if (newFilters.compensationTypes.length) count++;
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
      ? filters.categories.filter(c => c !== category)
      : [...filters.categories, category];
    updateFilters({ categories: newCategories });
  };

  const toggleJobType = (type: JobType) => {
    const newTypes = filters.jobTypes.includes(type)
      ? filters.jobTypes.filter(t => t !== type)
      : [...filters.jobTypes, type];
    updateFilters({ jobTypes: newTypes });
  };

  return (
    <>
      {/* Mobile Filter Button */}
      <div className="lg:hidden mb-4">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between px-4 py-3 bg-card border border-border rounded-xl"
        >
          <span className="flex items-center gap-2 font-medium">
            <Filter className="w-5 h-5" />
            Filters
            {activeFiltersCount > 0 && (
              <span className="px-2 py-0.5 bg-primary text-primary-foreground rounded-full text-xs font-bold">
                {activeFiltersCount}
              </span>
            )}
          </span>
          {isOpen ? <X className="w-5 h-5" /> : <Filter className="w-5 h-5" />}
        </button>
      </div>

      {/* Filter Sidebar - Mobile Overlay / Desktop Sidebar */}
      <aside
        className={`
          fixed lg:relative inset-0 lg:inset-auto z-50 lg:z-0
          bg-background lg:bg-transparent
          transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Mobile Overlay */}
        {isOpen && (
          <div
            className="lg:hidden fixed inset-0 bg-black/60 -z-10"
            onClick={() => setIsOpen(false)}
          />
        )}

        {/* Filter Content */}
        <div className="h-full lg:h-auto w-80 max-w-[90vw] bg-card border-r lg:border lg:rounded-2xl border-border overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-card border-b border-border p-5 flex items-center justify-between">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filters
            </h2>
            <div className="flex items-center gap-2">
              {activeFiltersCount > 0 && (
                <button
                  onClick={clearFilters}
                  className="text-xs text-primary hover:underline"
                >
                  Clear all
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="lg:hidden p-1 hover:bg-muted rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="p-5 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => updateFilters({ search: e.target.value })}
                placeholder="Search jobs, talent, clients..."
                className="w-full pl-10 pr-3 py-2 border border-border rounded-md text-sm"
              />
            </div>
          </div>

          {/* Quick Filters */}
          <div className="p-5 border-b border-border space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.verifiedOnly}
                onChange={(e) => updateFilters({ verifiedOnly: e.target.checked })}
                className="rounded"
              />
              <span className="text-sm">Verified companies only</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.escrowOnly}
                onChange={(e) => updateFilters({ escrowOnly: e.target.checked })}
                className="rounded"
              />
              <span className="text-sm">Escrow enabled only</span>
            </label>
          </div>

          {/* Job Categories */}
          <div className="p-5 border-b border-border">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Briefcase className="w-4 h-4" />
              Categories
            </h3>
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {Object.entries(JOB_CATEGORIES).map(([key, cat]) => (
                <label key={key} className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.categories.includes(key as JobCategory)}
                    onChange={() => toggleCategory(key as JobCategory)}
                    className="mt-0.5 rounded"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">
                      {cat.label}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {cat.description}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Job Types */}
          <div className="p-5 border-b border-border">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Job Type
            </h3>
            <div className="space-y-2">
              {Object.entries(JOB_TYPE_LABELS).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.jobTypes.includes(key as JobType)}
                    onChange={() => toggleJobType(key as JobType)}
                    className="rounded"
                  />
                  <span className="text-sm">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Budget Range */}
          <div className="p-5 border-b border-border">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Budget Range (USDC)
            </h3>
            <div className="space-y-3">
              <input
                type="number"
                value={filters.minBudget || ''}
                onChange={(e) => updateFilters({ minBudget: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="Min"
                className="w-full px-3 py-2 border border-border rounded-md text-sm"
              />
              <input
                type="number"
                value={filters.maxBudget || ''}
                onChange={(e) => updateFilters({ maxBudget: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="Max"
                className="w-full px-3 py-2 border border-border rounded-md text-sm"
              />
            </div>
          </div>

          {/* Location */}
          <div className="p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Location
            </h3>
            <div className="space-y-2">
              {['remote', 'hybrid', 'onsite', 'anywhere'].map((type) => (
                <label key={type} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.locationTypes.includes(type)}
                    onChange={(e) => {
                      const newTypes = e.target.checked
                        ? [...filters.locationTypes, type]
                        : filters.locationTypes.filter(t => t !== type);
                      updateFilters({ locationTypes: newTypes });
                    }}
                    className="rounded"
                  />
                  <span className="text-sm capitalize">{type}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
