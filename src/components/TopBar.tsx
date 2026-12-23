import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Globe, Users, Plus, Pencil, Trash2, Check, Tv, ChevronDown } from 'lucide-react';
import type { HouseholdProfile, NavSection, RawCountry } from '../types/iptv';
import { BrandLogo } from './BrandLogo';
import { Button } from './Button';
import { MultiSelectDropdown } from './MultiSelectDropdown';

interface TopBarProps {
  profiles: HouseholdProfile[];
  activeProfileId: string;
  onSwitchProfile: (profileId: string) => void;
  onCreateProfile: (name: string) => void;
  onRenameProfile: (profileId: string, name: string) => void;
  onDeleteProfile: (profileId: string) => void;
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCountries: string[];
  onCountriesChange: (codes: string[]) => void;
  countries: RawCountry[];
}

export const TopBar: React.FC<TopBarProps> = ({
  profiles,
  activeProfileId,
  onSwitchProfile,
  onCreateProfile,
  onRenameProfile,
  onDeleteProfile,
  activeSection,
  searchQuery,
  onSearchChange,
  selectedCountries,
  onCountriesChange,
  countries,
}) => {
  const [manageOpen, setManageOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const mobileProfileRef = useRef<HTMLDivElement>(null);
  const [newProfileName, setNewProfileName] = useState('');
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  useEffect(() => {
    if (!mobileProfileOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (mobileProfileRef.current && !mobileProfileRef.current.contains(event.target as Node)) {
        setMobileProfileOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileProfileOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileProfileOpen]);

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
          : activeSection === 'unavailable'
          ? 'Unavailable'
          : activeSection === 'about'
            ? 'About'
            : 'Settings';

  const renderSearchInput = (inputId: string) => (
    <>
      <label htmlFor={inputId} className="sr-only">
        Search channels by name
      </label>
      <Search
        className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden={true}
      />
      <input
        id={inputId}
        type="search"
        value={searchQuery}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search channels..."
        data-tv-focusable="true"
        className="w-full h-11 pl-10 pr-9 rounded-xl bg-[#1A1A1A] border border-[#262626] text-[15px] text-[#FFFFFF] placeholder:text-[#A1A1AA]/75 hover:border-[#3A3A3A] focus:border-[#06B6D4] transition-colors focus-visible:ring-2 focus-visible:ring-cyan-400"
      />
      {searchQuery && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onSearchChange('')}
          aria-label="Clear search"
          title="Clear search"
          className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
        >
          <X className="w-4 h-4" aria-hidden={true} />
        </Button>
      )}
    </>
  );

  return (
    <header className="relative shrink-0 z-30 bg-[#111111] border-b border-[#262626]">
      <div className="min-h-[68px] py-2 px-3 sm:px-6 lg:px-8 flex items-center gap-2 sm:gap-5 lg:h-[68px] lg:py-0 lg:flex-nowrap lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex items-center lg:hidden shrink-0">
          <BrandLogo compact />
        </div>

        <span className="hidden lg:block font-display text-lg font-semibold text-[#FFFFFF] whitespace-nowrap shrink-0 min-w-[84px]">
          {sectionLabel}
        </span>

        <div className="hidden lg:flex flex-1 min-w-0 items-center justify-center gap-2 sm:gap-3 lg:col-start-2 lg:w-full">
          <div className="flex-1 min-w-0 max-w-2xl relative">{renderSearchInput('channel-search')}</div>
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

        <div className="flex items-center justify-end gap-1.5 sm:gap-2 min-w-0 flex-1 lg:flex-none lg:col-start-3">
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setMobileSearchOpen((open) => !open)}
            aria-label={mobileSearchOpen ? 'Close channel search' : 'Search channels'}
            aria-expanded={mobileSearchOpen}
            aria-controls="mobile-channel-search"
            title="Search channels"
            className="lg:hidden"
          >
            {mobileSearchOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
          </Button>

          <div className="lg:hidden">
            <MultiSelectDropdown
              id="mobile-country-filter"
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
              iconOnlyOnMobile
              triggerTestId="topbar-country-filter-mobile"
            />
          </div>

          <div className="relative lg:hidden" ref={mobileProfileRef}>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={() => setMobileProfileOpen((open) => !open)}
              aria-label="Switch household profile"
              aria-haspopup="listbox"
              aria-expanded={mobileProfileOpen}
              title="Switch profile"
              className="rounded-full"
            >
              <Tv className="h-4 w-4" aria-hidden="true" />
              <ChevronDown className={`-mr-1 h-3 w-3 transition-transform ${mobileProfileOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </Button>
            {mobileProfileOpen && (
              <div
                role="listbox"
                aria-label="Household profiles"
                className="absolute right-0 top-[calc(100%+8px)] z-50 min-w-44 overflow-hidden rounded-xl border border-[#262626] bg-[#111111] p-1.5 shadow-2xl"
              >
                {profiles.map((profile) => (
                  <button
                    key={profile.id}
                    type="button"
                    role="option"
                    aria-selected={profile.id === activeProfileId}
                    onClick={() => {
                      onSwitchProfile(profile.id);
                      setMobileProfileOpen(false);
                    }}
                    className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                      profile.id === activeProfileId
                        ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                        : 'text-white hover:bg-[#1A1A1A]'
                    }`}
                  >
                    <span className="truncate">{profile.name}</span>
                    {profile.id === activeProfileId && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <label htmlFor="active-profile" className="sr-only">Active profile</label>
          <select
            id="active-profile"
            value={activeProfileId}
            onChange={(event) => onSwitchProfile(event.target.value)}
            aria-label="Switch household profile"
            className="hidden lg:block lg:max-w-[112px] h-11 rounded-xl bg-[#1A1A1A] border border-[#262626] px-2 text-xs sm:text-sm text-white focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
          </select>
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setManageOpen(true)}
            title="Manage profiles"
            aria-label="Manage profiles"
            className="text-[#22D3EE]"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {mobileSearchOpen && (
        <div id="mobile-channel-search" className="lg:hidden absolute left-3 right-3 top-full z-50 mt-2 rounded-xl border border-[#262626] bg-[#111111] p-2 shadow-2xl">
          <div className="relative">{renderSearchInput('mobile-channel-search-input')}</div>
        </div>
      )}

      {manageOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setManageOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="profiles-title" className="w-full max-w-md rounded-2xl border border-[#333333] bg-[#111111] p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="profiles-title" className="text-lg font-semibold text-white">Household profiles</h2>
                <p className="mt-1 text-sm text-[#A1A1AA]">Each profile keeps its own favorites, filters, history, and playlists.</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setManageOpen(false)} aria-label="Close profiles" title="Close profiles">
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
            <div className="mt-5 space-y-2">
              {profiles.map((profile) => (
                <div key={profile.id} className="flex items-center gap-2 rounded-xl border border-[#262626] bg-[#0A0A0A] p-3">
                  {editingProfileId === profile.id ? (
                    <>
                      <input autoFocus aria-label="Profile name" value={editingName} onChange={(event) => setEditingName(event.target.value)} maxLength={32} className="min-w-0 flex-1 rounded-lg border border-[#333333] bg-[#1A1A1A] px-3 py-2 text-sm text-white" />
                      <Button variant="ghost" size="icon" onClick={() => { onRenameProfile(profile.id, editingName); setEditingProfileId(null); }} aria-label="Save profile name" title="Save profile name" className="text-[#22D3EE]"><Check className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setEditingProfileId(null)} aria-label="Cancel rename" title="Cancel rename"><X className="h-4 w-4" /></Button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => { onSwitchProfile(profile.id); setManageOpen(false); }} className="min-w-0 flex-1 truncate text-left text-sm font-medium text-white hover:text-[#22D3EE]">{profile.name}{profile.id === activeProfileId ? ' · Active' : ''}</button>
                      <Button variant="ghost" size="icon" onClick={() => { setEditingProfileId(profile.id); setEditingName(profile.name); }} aria-label={`Rename ${profile.name}`} title={`Rename ${profile.name}`}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="danger" size="icon" disabled={profiles.length <= 1} onClick={() => { if (window.confirm(`Delete profile '${profile.name}' and its local favorites, history, and playlists?`)) onDeleteProfile(profile.id); }} aria-label={`Delete ${profile.name}`} title={`Delete ${profile.name}`}><Trash2 className="h-4 w-4" /></Button>
                    </>
                  )}
                </div>
              ))}
            </div>
            <form className="mt-4 flex gap-2" onSubmit={(event) => { event.preventDefault(); const name = newProfileName.trim(); if (name && profiles.length < 12) { onCreateProfile(name); setNewProfileName(''); setManageOpen(false); } }}>
              <label htmlFor="new-profile-name" className="sr-only">New profile name</label>
              <input id="new-profile-name" value={newProfileName} onChange={(event) => setNewProfileName(event.target.value)} maxLength={32} placeholder="Create a profile..." className="min-w-0 flex-1 rounded-xl border border-[#333333] bg-[#1A1A1A] px-3 py-2.5 text-sm text-white placeholder:text-[#777777] focus:border-[#06B6D4] focus-visible:ring-2 focus-visible:ring-cyan-400" />
              <Button type="submit" variant="primary" disabled={!newProfileName.trim() || profiles.length >= 12} size="md"><Plus className="h-4 w-4" /> Add</Button>
            </form>
            <p className="mt-3 text-xs text-[#777777]">Up to 12 profiles. Profile data stays in this browser for now.</p>
          </section>
        </div>
      )}
    </header>
  );
};
