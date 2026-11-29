import React from 'react';
import { Search, X, ChevronDown, SlidersHorizontal, Sparkles } from 'lucide-react';

export interface SortOption {
  value: string;
  label: string;
}

interface MarketplaceSearchSortBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit?: () => void;
  placeholder?: string;
  sortBy: string;
  onSortChange: (val: string) => void;
  sortOptions: SortOption[];
  onFilterClick?: () => void;
  activeFilterCount?: number;
  isFilterOpen?: boolean;
  aiSearching?: boolean;
}

export const MarketplaceSearchSortBar = ({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  placeholder = 'Search materials by grade, brand, or application...',
  sortBy,
  onSortChange,
  sortOptions,
  onFilterClick,
  activeFilterCount = 0,
  isFilterOpen = false,
  aiSearching = false,
}: MarketplaceSearchSortBarProps) => {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearchSubmit?.();
      }}
      className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
    >
      {/* Search Input */}
      <div className="relative flex-1 min-w-[220px]">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a7f74]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-11 pl-10 pr-28 rounded-xl border border-[#e2d8cb] bg-white text-xs sm:text-sm text-[#342d28] placeholder-[#968a7f] shadow-2xs transition"
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="h-7 w-7 flex items-center justify-center rounded-full text-[#9c8f84] hover:text-[#762536] hover:bg-[#f5ede2]"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          {onSearchSubmit && (
            <button
              type="submit"
              disabled={aiSearching}
              className="inline-flex items-center gap-1 rounded-lg bg-[#b88a4e] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#9e733c] transition"
            >
              <Sparkles className="h-3 w-3" />
              <span>{aiSearching ? 'AI...' : 'AI Search'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sort + Filter Controls */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="relative flex-1 sm:flex-none">
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            style={{ appearance: 'none', WebkitAppearance: 'none' }}
            className="w-full sm:w-auto h-11 pl-3.5 pr-9 rounded-xl border border-[#e2d8cb] bg-white text-xs font-semibold text-[#40372f] leading-normal shadow-2xs hover:border-[#b88a4e] transition"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#73685d] pointer-events-none" />
        </div>

        {onFilterClick && (
          <button
            type="button"
            onClick={onFilterClick}
            className={`h-11 px-4 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition shadow-2xs ${
              activeFilterCount > 0 || isFilterOpen
                ? 'border-[#762536] bg-[#762536] text-white'
                : 'border-[#e2d8cb] bg-white text-[#40372f] hover:border-[#b88a4e] hover:bg-[#fffdfa]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Sort &amp; Filter</span>
            {activeFilterCount > 0 && (
              <span
                className={`ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black ${
                  isFilterOpen ? 'bg-white text-[#762536]' : 'bg-[#762536] text-white'
                }`}
              >
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
      </div>
    </form>
  );
};
