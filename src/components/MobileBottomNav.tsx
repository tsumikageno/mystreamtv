import React from 'react';
import { Home, Tv, Star, Settings, MoreHorizontal } from 'lucide-react';
import { Button } from './Button';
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
    <div className="grid grid-cols-5 min-h-16 items-center">
      {items.map(({ id, label, icon: Icon }) => {
        const active = activeSection === id;
        return (
          <div key={id} className="flex items-center justify-center py-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onSelectSection(id)}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              title={label}
              data-tv-focusable="true"
              className={active ? 'bg-cyan-400/15 text-[#22D3EE] hover:bg-cyan-400/20 hover:text-[#22D3EE]' : 'text-[#A1A1AA] hover:bg-white/10 hover:text-white'}
            >
              <Icon className={`h-5 w-5 ${active ? 'stroke-[2.5]' : ''}`} aria-hidden={true} />
            </Button>
          </div>
        );
      })}
      <div className="flex items-center justify-center py-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenMore}
          aria-label="More navigation options"
          aria-current={activeSection === 'about' || activeSection === 'unavailable' ? 'page' : undefined}
          title="More"
          data-tv-focusable="true"
          className={activeSection === 'about' || activeSection === 'unavailable' ? 'bg-cyan-400/15 text-[#22D3EE] hover:bg-cyan-400/20 hover:text-[#22D3EE]' : 'text-[#A1A1AA] hover:bg-white/10 hover:text-white'}
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden={true} />
        </Button>
      </div>
    </div>
  </nav>
);
