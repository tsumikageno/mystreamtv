import React from 'react';
import { Home, Tv, Star, Settings, X } from 'lucide-react';
import type { NavSection } from '../types/iptv';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  totalChannels: number;
  favoritesCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  meta?: (total: number, favs: number) => string | undefined;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'home', label: 'Home', icon: Home },
  {
    id: 'live',
    label: 'Live TV',
    icon: Tv,
    meta: (total) => (total > 0 ? total.toLocaleString() : undefined),
  },
  {
    id: 'favorites',
    label: 'Favorites',
    icon: Star,
    meta: (_total, favs) => (favs > 0 ? String(favs) : undefined),
  },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  totalChannels,
  favoritesCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#111827] border-r border-[#1F2937]">
      <div className="h-[72px] px-5 flex items-center justify-between border-b border-[#1F2937] shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          data-tv-focusable="true"
          className="rounded-lg p-1 -ml-1 cursor-pointer"
          aria-label="MyStreamTV Home"
        >
          <BrandLogo />
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B] transition-colors cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" aria-hidden={true} />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const count = item.meta?.(totalChannels, favoritesCount);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              data-tv-focusable="true"
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#06B6D4]/14 text-[#22D3EE] ring-1 ring-[#06B6D4]/35'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B]'
              }`}
            >
              <span className="flex items-center gap-3.5">
                <Icon
                  className={`w-5 h-5 shrink-0 ${isActive ? 'text-[#22D3EE]' : 'text-[#94A3B8]'}`}
                  aria-hidden={true}
                />
                <span>{item.label}</span>
              </span>
              {count && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive ? 'text-[#22D3EE]' : 'text-[#94A3B8]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-[#1F2937] text-xs text-[#94A3B8] shrink-0">
        <p className="font-medium text-[#F8FAFC]/80 mb-0.5">Public Broadcast Guide</p>
        <p className="leading-relaxed">Data from iptv-org directory</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sticky rail */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen z-20">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[82vw] h-full z-10 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
