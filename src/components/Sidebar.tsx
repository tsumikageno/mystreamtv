import React, { useMemo } from 'react';
import {
  Home,
  Tv,
  Star,
  Settings,
  X,
  ChevronLeft,
  ChevronRight,
  Info,
  LayoutGrid,
  Newspaper,
  Trophy,
  Film,
  Music,
  BookOpen,
  Clapperboard,
  Baby,
  Sparkles,
  GraduationCap,
  FlaskConical,
  Briefcase,
  Globe,
  Smile,
  Utensils,
  Plane,
  CloudSun,
  Car,
  Users,
  Landmark,
  Trees,
  Radio,
  ShoppingBag,
  Heart,
  History,
  Tv2,
  Compass,
  Podcast,
  Lock,
} from 'lucide-react';
import type { NavSection, RawCategory } from '../types/iptv';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  totalChannels: number;
  favoritesCount: number;
  categories: RawCategory[];
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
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
  { id: 'unavailable', label: 'Unavailable', icon: Lock },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const CATEGORY_ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
> = {
  all: LayoutGrid,
  news: Newspaper,
  sports: Trophy,
  movies: Film,
  music: Music,
  documentary: BookOpen,
  entertainment: Clapperboard,
  kids: Baby,
  general: Tv2,
  lifestyle: Heart,
  education: GraduationCap,
  science: FlaskConical,
  business: Briefcase,
  culture: Globe,
  animation: Sparkles,
  classic: History,
  comedy: Smile,
  cooking: Utensils,
  travel: Plane,
  weather: CloudSun,
  auto: Car,
  family: Users,
  legislative: Landmark,
  outdoor: Trees,
  public: Radio,
  shop: ShoppingBag,
  series: Clapperboard,
  relax: Compass,
  'talk-podcasts': Podcast,
};

function getCategoryIcon(
  categoryId: string
): React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }> {
  return CATEGORY_ICON_MAP[categoryId.toLowerCase()] || Radio;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  totalChannels,
  favoritesCount,
  categories,
  selectedCategory,
  onSelectCategory,
  isCollapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const orderedCategories = useMemo(
    () =>
      [...categories].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, {
          sensitivity: 'base',
          numeric: true,
        })
      ),
    [categories]
  );

  const handleSelectNav = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const handleSelectCategory = (categoryId: string) => {
    onSelectCategory(categoryId);
    onCloseMobile();
  };

  const renderSidebarBody = (collapsed: boolean, isMobileDrawer: boolean) => {
    const allIsActive =
      selectedCategory === 'all' &&
      (activeSection === 'live' || activeSection === 'home');

    return (
      <div className="flex flex-col h-full bg-[#111111] border-r border-[#262626]">
        {/* Header / Brand / Collapse Trigger */}
        <div
          className={`h-[68px] flex items-center border-b border-[#262626] shrink-0 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {collapsed ? (
            /* In collapsed mode, hide the arrow button completely and make the logo itself the expand trigger */
            <button
              type="button"
              onClick={onToggleCollapse}
              data-tv-focusable="true"
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="w-11 h-11 rounded-xl flex items-center justify-center hover:bg-[#1A1A1A] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <BrandLogo iconOnly />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleSelectNav('home')}
                data-tv-focusable="true"
                className="rounded-lg p-1 -ml-1 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                aria-label="MyStreamTV Home"
              >
                <BrandLogo />
              </button>

              {isMobileDrawer ? (
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="p-2 rounded-lg text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#1A1A1A] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400"
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5" aria-hidden={true} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  data-tv-focusable="true"
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                  className="p-2 rounded-lg text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#1A1A1A] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400 shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden={true} />
                </button>
              )}
            </>
          )}
        </div>

        {/* Main Navigation Links */}
        <nav
          className={`py-4 space-y-1 shrink-0 ${collapsed ? 'px-2.5' : 'px-3'}`}
          aria-label="Main navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const count = item.meta?.(totalChannels, favoritesCount);
            const tooltip = count ? `${item.label} (${count})` : item.label;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                data-tv-focusable="true"
                title={collapsed ? tooltip : undefined}
                aria-label={collapsed ? tooltip : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`relative w-full flex items-center rounded-xl text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  collapsed
                    ? 'h-11 justify-center px-0'
                    : 'justify-between gap-3 px-3.5 py-2.5'
                } ${
                  isActive
                    ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                    : 'text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#1A1A1A]'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#06B6D4]"
                    aria-hidden="true"
                  />
                )}
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isActive ? 'text-[#22D3EE]' : 'text-[#A1A1AA]'
                    }`}
                    aria-hidden={true}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && count && (
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      isActive ? 'text-[#22D3EE]' : 'text-[#A1A1AA]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Scrollable CATEGORIES Section */}
        <div className="flex-1 min-h-0 flex flex-col border-t border-[#262626] pt-3">
          {!collapsed && (
            <h2 className="px-4 pb-2 text-[11px] font-semibold tracking-wider text-[#A1A1AA] uppercase shrink-0">
              Categories
            </h2>
          )}

          <div
            className={`flex-1 min-h-0 overflow-y-auto sidebar-scroll pb-3 space-y-0.5 ${
              collapsed ? 'px-2.5' : 'px-3'
            }`}
            role="group"
            aria-label="Channel categories"
          >
            {/* All Categories button */}
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              data-tv-focusable="true"
              title={collapsed ? 'All Categories' : undefined}
              aria-label={collapsed ? 'All Categories' : undefined}
              aria-pressed={allIsActive}
              className={`relative w-full flex items-center rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                collapsed ? 'h-10 justify-center px-0' : 'gap-3 px-3.5 py-2'
              } ${
                allIsActive
                  ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                  : 'text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#1A1A1A]'
              }`}
            >
              {allIsActive && (
                <span
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#06B6D4]"
                  aria-hidden="true"
                />
              )}
              <LayoutGrid
                className={`w-4 h-4 shrink-0 ${
                  allIsActive ? 'text-[#22D3EE]' : 'text-[#A1A1AA]'
                }`}
                aria-hidden={true}
              />
              {!collapsed && <span className="truncate">All</span>}
            </button>

            {orderedCategories.map((cat) => {
              const catId = cat.id.toLowerCase();
              const isActive = selectedCategory === catId;
              const CatIcon = getCategoryIcon(catId);

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(catId)}
                  data-tv-focusable="true"
                  title={collapsed ? cat.name : undefined}
                  aria-label={collapsed ? cat.name : undefined}
                  aria-pressed={isActive}
                  className={`relative w-full flex items-center rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    collapsed ? 'h-10 justify-center px-0' : 'gap-3 px-3.5 py-2'
                  } ${
                    isActive
                      ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                      : 'text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#1A1A1A]'
                  }`}
                >
                  {isActive && (
                    <span
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#06B6D4]"
                      aria-hidden="true"
                    />
                  )}
                  <CatIcon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#22D3EE]' : 'text-[#A1A1AA]'
                    }`}
                    aria-hidden={true}
                  />
                  {!collapsed && <span className="truncate">{cat.name}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pinned Footer Link -> About Mini Landing Page */}
        <div className={`border-t border-[#262626] shrink-0 ${collapsed ? 'p-2.5' : 'p-3'}`}>
          <button
            type="button"
            onClick={() => handleSelectNav('about')}
            data-tv-focusable="true"
            data-testid="sidebar-about-btn"
            title={collapsed ? 'About MyStreamTV' : undefined}
            aria-label={collapsed ? 'About MyStreamTV' : undefined}
            aria-current={activeSection === 'about' ? 'page' : undefined}
            className={`relative w-full flex items-center rounded-xl transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              collapsed ? 'h-10 justify-center px-0' : 'justify-between gap-2.5 px-3 py-2.5 text-left'
            } ${
              activeSection === 'about'
                ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                : 'text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#1A1A1A]'
            }`}
          >
            {activeSection === 'about' && (
              <span
                className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#06B6D4]"
                aria-hidden="true"
              />
            )}
            <span className="flex items-center gap-2.5 min-w-0">
              <Info
                className={`w-4 h-4 shrink-0 ${
                  activeSection === 'about' ? 'text-[#22D3EE]' : 'text-[#A1A1AA]'
                }`}
                aria-hidden={true}
              />
              {!collapsed && (
                <span className="min-w-0">
                  <span
                    className={`block text-xs font-semibold truncate ${
                      activeSection === 'about' ? 'text-[#22D3EE]' : 'text-[#FFFFFF]/90'
                    }`}
                  >
                    About MyStreamTV
                  </span>
                  <span className="block text-[11px] text-[#A1A1AA] truncate">
                    Overview, guide &amp; credits
                  </span>
                </span>
              )}
            </span>
            {!collapsed && (
              <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden={true} />
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop pinned collapsible rail */}
      <aside
        className={`hidden lg:block shrink-0 h-full z-20 transition-[width] duration-200 ease-out ${
          isCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarBody(isCollapsed, false)}
      </aside>

      {/* Mobile slide-over drawer (always expanded) */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[84vw] h-full z-10 shadow-2xl">
            {renderSidebarBody(false, true)}
          </aside>
        </div>
      )}
    </>
  );
};
