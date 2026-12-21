import React from 'react';
import { Menu, Search, X, Globe } from 'lucide-react';
import type { NavSection, RawCountry } from '../types/iptv';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCountry: string;
  onCountryChange: (code: string) => void;
  countries: RawCountry[];
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  searchQuery,
  onSearchChange,
  selectedCountry,
  onCountryChange,
  countries,
  onOpenMobileMenu,
}) => {
  const sectionLabel =
    activeSection === 'home'
      ? 'Home'
      : activeSection === 'live'
        ? 'Live TV'
        : activeSection === 'favorites'
          ? 'Favorites'
          : activeSection === 'about'
            ? 'About'
            : 'Settings';

  return (
    <header className="shrink-0 z-30 bg-[#111111] border-b border-[#262626]">
      <div className="h-[68px] px-4 sm:px-6 lg:px-8 flex items-center gap-3 sm:gap-5">
        {/* Mobile menu trigger + compact logo */}
        <div className="flex items-center gap-2.5 lg:hidden shrink-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            data-tv-focusable="true"
            className="p-2 rounded-xl text-[#FFFFFF] bg-[#1A1A1A] border border-[#262626] hover:bg-[#262626] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" aria-hidden={true} />
          </button>
          <BrandLogo compact />
        </div>

        {/* Desktop current view heading */}
        <span className="hidden lg:block font-display text-lg font-semibold text-[#FFFFFF] whitespace-nowrap shrink-0 min-w-[84px]">
          {sectionLabel}
        </span>

        {/* Search input */}
        <div className="flex-1 max-w-2xl relative">
          <label htmlFor="channel-search" className="sr-only">
            Search channels by name
          </label>
          <Search
            className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden={true}
          />
          <input
            id="channel-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search channels..."
            data-tv-focusable="true"
            className="w-full h-11 pl-10 pr-9 rounded-xl bg-[#1A1A1A] border border-[#262626] text-[15px] text-[#FFFFFF] placeholder:text-[#A1A1AA]/75 hover:border-[#3A3A3A] focus:border-[#06B6D4] transition-colors focus-visible:ring-2 focus-visible:ring-cyan-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#262626] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" aria-hidden={true} />
            </button>
          )}
        </div>

        {/* Country dropdown */}
        <div className="relative shrink-0">
          <label htmlFor="country-filter" className="sr-only">
            Filter by country
          </label>
          <Globe
            className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none hidden sm:block"
            aria-hidden={true}
          />
          <select
            id="country-filter"
            value={selectedCountry}
            onChange={(e) => onCountryChange(e.target.value)}
            data-tv-focusable="true"
            className="h-11 px-2.5 sm:pl-9 sm:pr-8 rounded-xl bg-[#1A1A1A] border border-[#262626] text-xs sm:text-sm font-medium text-[#FFFFFF] hover:border-[#3A3A3A] focus:border-[#06B6D4] transition-colors cursor-pointer max-w-[118px] sm:max-w-[205px] focus-visible:ring-2 focus-visible:ring-cyan-400"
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
    </header>
  );
};
