import React, { useMemo, useState } from 'react';
import { Search, X, Globe, Users, Plus, Pencil, Trash2, Check } from 'lucide-react';
import type { HouseholdProfile, NavSection, RawCountry } from '../types/iptv';
import { BrandLogo } from './BrandLogo';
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
  const [newProfileName, setNewProfileName] = useState('');
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const activeProfile = profiles.find((profile) => profile.id === activeProfileId) ?? profiles[0];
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
      <div className="min-h-[68px] py-2 px-3 sm:px-6 lg:px-8 flex items-center gap-2 sm:gap-5 lg:h-[68px] lg:py-0 lg:flex-nowrap lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
        {/* Compact mobile brand; navigation lives in the bottom bar */}
        <div className="flex items-center lg:hidden shrink-0">
          <BrandLogo compact />
        </div>

        {/* Desktop current view heading */}
        <span className="hidden lg:block font-display text-lg font-semibold text-[#FFFFFF] whitespace-nowrap shrink-0 min-w-[84px]">
          {sectionLabel}
        </span>

        {/* Centered search and country controls */}
        <div className="flex flex-1 min-w-0 items-center justify-center gap-2 sm:gap-3 lg:col-start-2 lg:w-full">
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

        <div className="flex items-center justify-end gap-2 min-w-0 lg:col-start-3">
          <label htmlFor="active-profile" className="sr-only">Active profile</label>
          <select
            id="active-profile"
            value={activeProfileId}
            onChange={(event) => onSwitchProfile(event.target.value)}
            aria-label="Switch household profile"
            className="max-w-[112px] sm:max-w-[160px] h-10 rounded-xl bg-[#1A1A1A] border border-[#262626] px-2 text-xs sm:text-sm text-white focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setManageOpen(true)}
            title="Manage profiles"
            aria-label="Manage profiles"
            className="h-10 w-10 shrink-0 rounded-xl border border-[#262626] bg-[#1A1A1A] text-[#22D3EE] hover:bg-[#262626] flex items-center justify-center focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Users className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      {manageOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setManageOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="profiles-title" className="w-full max-w-md rounded-2xl border border-[#333333] bg-[#111111] p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="profiles-title" className="text-lg font-semibold text-white">Household profiles</h2>
                <p className="mt-1 text-sm text-[#A1A1AA]">Each profile keeps its own favorites, filters, history, and playlists.</p>
              </div>
              <button type="button" onClick={() => setManageOpen(false)} aria-label="Close profiles" className="rounded-lg p-2 text-[#A1A1AA] hover:bg-[#262626]"><X className="h-5 w-5" /></button>
            </div>
            <div className="mt-5 space-y-2">
              {profiles.map((profile) => (
                <div key={profile.id} className="flex items-center gap-2 rounded-xl border border-[#262626] bg-[#0A0A0A] p-3">
                  {editingProfileId === profile.id ? (
                    <>
                      <input autoFocus aria-label="Profile name" value={editingName} onChange={(event) => setEditingName(event.target.value)} maxLength={32} className="min-w-0 flex-1 rounded-lg border border-[#333333] bg-[#1A1A1A] px-3 py-2 text-sm text-white" />
                      <button type="button" onClick={() => { onRenameProfile(profile.id, editingName); setEditingProfileId(null); }} aria-label="Save profile name" className="rounded-lg p-2 text-[#22D3EE] hover:bg-[#262626]"><Check className="h-4 w-4" /></button>
                      <button type="button" onClick={() => setEditingProfileId(null)} aria-label="Cancel rename" className="rounded-lg p-2 text-[#A1A1AA] hover:bg-[#262626]"><X className="h-4 w-4" /></button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => { onSwitchProfile(profile.id); setManageOpen(false); }} className="min-w-0 flex-1 truncate text-left text-sm font-medium text-white hover:text-[#22D3EE]">{profile.name}{profile.id === activeProfileId ? ' · Active' : ''}</button>
                      <button type="button" onClick={() => { setEditingProfileId(profile.id); setEditingName(profile.name); }} aria-label={`Rename ${profile.name}`} className="rounded-lg p-2 text-[#A1A1AA] hover:bg-[#262626] hover:text-white"><Pencil className="h-4 w-4" /></button>
                      <button type="button" disabled={profiles.length <= 1} onClick={() => { if (window.confirm(`Delete profile '${profile.name}' and its local favorites, history, and playlists?`)) onDeleteProfile(profile.id); }} aria-label={`Delete ${profile.name}`} className="rounded-lg p-2 text-[#A1A1AA] hover:bg-red-500/15 hover:text-red-300 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
                    </>
                  )}
                </div>
              ))}
            </div>
            <form className="mt-4 flex gap-2" onSubmit={(event) => { event.preventDefault(); const name = newProfileName.trim(); if (name && profiles.length < 12) { onCreateProfile(name); setNewProfileName(''); setManageOpen(false); } }}>
              <label htmlFor="new-profile-name" className="sr-only">New profile name</label>
              <input id="new-profile-name" value={newProfileName} onChange={(event) => setNewProfileName(event.target.value)} maxLength={32} placeholder="Create a profile..." className="min-w-0 flex-1 rounded-xl border border-[#333333] bg-[#1A1A1A] px-3 py-2.5 text-sm text-white placeholder:text-[#777777] focus:border-[#06B6D4] focus-visible:ring-2 focus-visible:ring-cyan-400" />
              <button type="submit" disabled={!newProfileName.trim() || profiles.length >= 12} className="inline-flex items-center gap-1 rounded-xl bg-[#06B6D4] px-3 py-2.5 text-sm font-semibold text-black hover:bg-[#22D3EE] disabled:opacity-40"><Plus className="h-4 w-4" /> Add</button>
            </form>
            <p className="mt-3 text-xs text-[#777777]">Up to 12 profiles. Profile data stays in this browser for now.</p>
          </section>
        </div>
      )}
      </div>
    </header>
  );
};
