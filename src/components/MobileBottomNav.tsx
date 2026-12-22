import React from 'react';
import { Home, Tv, Star, Settings, MoreHorizontal } from 'lucide-react';
import type { NavSection } from '../types/iptv';

interface MobileBottomNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onOpenMore: () => void;
}

const items = [
  { id: 'home' as const, label: 'Home', icon: Home },
  { id: 'live' as const, label: 'Live TV', icon: Tv },
  { id: 'favorites' as const, label: 'Favorites', icon: Star },
  { id: 'settings' as const, label: 'Settings', icon: Settings },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeSection,
  onSelectSection,
  onOpenMore,
}) => (
  <nav
    aria-label="Primary navigation"
    className="lg:hidden z-40 shrink-0 border-t border-[#262626] bg-[#111111]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
  >
    <div className="grid grid-cols-5 min-h-16">
      {items.map(({ id, label, icon: Icon }) => {
        const active = activeSection === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectSection(id)}
            aria-current={active ? 'page' : undefined}
            data-tv-focusable="true"
            className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 ${
              active ? 'text-[#22D3EE]' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Icon className={`h-5 w-5 ${active ? 'stroke-[2.5]' : ''}`} aria-hidden={true} />
            <span className="truncate max-w-full">{label}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onOpenMore}
        aria-label="More navigation options"
        aria-current={activeSection === 'about' ? 'page' : undefined}
        data-tv-focusable="true"
        className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 ${
          activeSection === 'about' ? 'text-[#22D3EE]' : 'text-[#A1A1AA] hover:text-white'
        }`}
      >
        <MoreHorizontal className="h-5 w-5" aria-hidden={true} />
        <span>More</span>
      </button>
    </div>
  </nav>
);
