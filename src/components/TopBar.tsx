import React, { useMemo } from 'react';
import { Menu, Search, X, Globe } from 'lucide-react';
import type { NavSection, RawCategory, RawCountry } from '../types/iptv';
import { sortCategoriesForFilterBar } from '../lib/iptvData';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCountry: string;
  onCountryChange: (code: string) => void;
  selectedCategory: string;
  onCategoryChange: (categoryId: string) => void;
  categories: RawCategory[];
  countries: RawCountry[];
  onOpenMobileMenu: () => void;
  showFilterBar: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  searchQuery,
  onSearchChange,
  selectedCountry,
  onCountryChange,
  selectedCategory,
  onCategoryChange,
  categories,
  countries,
  onOpenMobileMenu,
  showFilterBar,
}) => {
  const orderedCategories = useMemo(
    () => sortCategoriesForFilterBar(categories),
    [categories]
  );

  const sectionLabel =
    activeSection === 'home'
      ? 'Home'
      : activeSection === 'live'
        ? 'Live TV'
        : activeSection === 'favorites'
          ? 'Favorites'
          : 'Settings';

  return (
    <header className="sticky top-0 z-30 bg-[#0B0F17]/95 backdrop-blur-md border-b border-[#1F2937]">
      {/* Primary bar */}
      <div className="min-h-[68px] px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3 sm:gap-5">
        {/* Mobile menu trigger + compact logo */}
        <div className="flex items-center gap-2.5 lg:hidden shrink-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            data-tv-focusable="true"
            className="p-2 rounded-xl text-[#F8FAFC] bg-[#111827] border border-[#1F2937] hover:bg-[#1E293B] transition-colors cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" aria-hidden={true} />
          </button>
          <BrandLogo compact />
        </div>

        {/* Desktop current view heading */}
        <span className="hidden lg:block font-display text-lg font-semibold text-[#F8FAFC] whitespace-nowrap shrink-0">
          {sectionLabel}
        </span>

        {/* Search input */}
        <div className="flex-1 max-w-xl relative">
          <label htmlFor="channel-search" className="sr-only">
            Search channels by name
          </label>
          <Search
            className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden={true}
          />
          <input
            id="channel-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search channels..."
            data-tv-focusable="true"
            className="w-full h-11 pl-10 pr-9 rounded-xl bg-[#111827] border border-[#1F2937] text-[15px] text-[#F8FAFC] placeholder:text-[#94A3B8]/70 hover:border-[#334155] focus:border-[#06B6D4] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B] transition-colors cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" aria-hidden={true} />
            </button>
          )}
        </div>

        {/* Country selector */}
        <div className="relative shrink-0 hidden sm:block">
          <label htmlFor="country-filter" className="sr-only">
            Filter by country
          </label>
          <Globe
            className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden={true}
          />
          <select
            id="country-filter"
            value={selectedCountry}
            onChange={(e) => onCountryChange(e.target.value)}
            data-tv-focusable="true"
            className="h-11 pl-9 pr-8 rounded-xl bg-[#111827] border border-[#1F2937] text-sm font-medium text-[#F8FAFC] hover:border-[#334155] focus:border-[#06B6D4] transition-colors cursor-pointer max-w-[200px]"
          >
            <option value="ALL">All Countries</option>
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.flag ? `${country.flag} ` : ''}
                {country.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category pills bar (shown on Live TV & Home, collapsible visually on Settings) */}
      {showFilterBar && (
        <div className="relative">
          <div className="px-4 sm:px-6 lg:px-8 pb-3 pr-10 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {/* Compact mobile country selector */}
            <div className="sm:hidden shrink-0">
              <label htmlFor="country-filter-mobile" className="sr-only">
                Filter by country
              </label>
              <select
                id="country-filter-mobile"
                value={selectedCountry}
                onChange={(e) => onCountryChange(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#111827] border border-[#1F2937] text-xs font-medium text-[#F8FAFC] max-w-[140px]"
              >
                <option value="ALL">All Countries</option>
                {countries.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.flag ? `${country.flag} ` : ''}
                    {country.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onCategoryChange('all')}
              data-tv-focusable="true"
              aria-pressed={selectedCategory === 'all'}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#06B6D4] text-[#0B0F17] font-semibold'
                  : 'bg-[#111827] text-[#94A3B8] border border-[#1F2937] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
              }`}
            >
              All
            </button>

            {orderedCategories.map((cat) => {
              const isActive = selectedCategory === cat.id.toLowerCase();
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onCategoryChange(cat.id.toLowerCase())}
                  data-tv-focusable="true"
                  aria-pressed={isActive}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#06B6D4] text-[#0B0F17] font-semibold'
                      : 'bg-[#111827] text-[#94A3B8] border border-[#1F2937] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
          <div
            className="pointer-events-none absolute top-0 right-0 bottom-3 w-12 bg-gradient-to-l from-[#0B0F17] to-transparent"
            aria-hidden="true"
          />
        </div>
      )}
    </header>
  );
};
