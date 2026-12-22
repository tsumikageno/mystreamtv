import React, { useMemo } from 'react';
import { Menu, Search, X, Globe } from 'lucide-react';
import type { NavSection, RawCountry } from '../types/iptv';
import { BrandLogo } from './BrandLogo';
import { MultiSelectDropdown } from './MultiSelectDropdown';

interface TopBarProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCountries: string[];
  onCountriesChange: (codes: string[]) => void;
  countries: RawCountry[];
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  searchQuery,
  onSearchChange,
  selectedCountries,
  onCountriesChange,
  countries,
  onOpenMobileMenu,
}) => {
  const countryOptions = useMemo(
    () =>
      countries.map((country) => ({
        value: country.code,
        label: country.name,
        prefix: country.flag || undefined,
      })),
    [countries]
  );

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
      <div className="min-h-[68px] py-2 px-3 sm:px-6 lg:px-8 flex flex-wrap items-center gap-2 sm:gap-5 lg:h-[68px] lg:py-0 lg:flex-nowrap lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
        {/* Mobile menu trigger + compact logo */}
        <div className="flex items-center gap-2.5 lg:hidden shrink-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            data-tv-focusable="true"
            className="min-h-11 min-w-11 p-2 rounded-xl text-[#FFFFFF] bg-[#1A1A1A] border border-[#262626] hover:bg-[#262626] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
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

        {/* Centered search and country controls */}
        <div className="order-2 basis-full flex min-w-0 items-center justify-center gap-2 sm:order-none sm:basis-auto sm:flex-1 sm:gap-3 lg:col-start-2 lg:w-full">
          <div className="flex-1 min-w-0 max-w-2xl relative">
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

          {/* Multi-select country filter */}
          <MultiSelectDropdown
          id="country-filter"
          label="Filter by countries"
          allLabel="All Countries"
          pluralNoun="Countries"
          searchPlaceholder="Search countries..."
          options={countryOptions}
          selectedValues={selectedCountries}
          onChange={onCountriesChange}
          leadingIcon={<Globe className="w-4 h-4" />}
          align="right"
          compact
            triggerTestId="topbar-country-filter"
          />
        </div>

        {/* Balances the left heading so the controls stay centered in the header */}
        <div className="hidden lg:block" aria-hidden="true" />
      </div>
    </header>
  );
};
