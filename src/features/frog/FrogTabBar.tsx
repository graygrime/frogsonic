import { useMemo } from 'react';
import { NavLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PanelLeft } from 'lucide-react';
import { ALL_NAV_ITEMS } from '@/config/navItems';
import { useSidebarStore } from '@/features/sidebar/store/sidebarStore';
import { getLibraryItemsForReorder, getSystemItemsForReorder } from '@/features/sidebar/utils/sidebarNavReorder';
import { useAuthStore } from '@/store/authStore';
import PSmallLogo from '@/ui/PSmallLogo';
import { useFrogArtistFilterStore } from './frogArtistFilterStore';

interface Tab {
  id: string;
  to: string;
  label: string;
  end?: boolean;
}

/**
 * frogsonic: MusicBee-style tab row under the player bar. Shows the same
 * items (and order/visibility) as the upstream sidebar, plus Now Playing
 * and Settings.
 */
export default function FrogTabBar({ onToggleArtistPanel }: { onToggleArtistPanel: () => void }) {
  const { t } = useTranslation();
  const items = useSidebarStore(s => s.items);
  const randomNavMode = useAuthStore(s => s.randomNavMode);
  const clearArtist = useFrogArtistFilterStore(s => s.clear);

  const tabs = useMemo<Tab[]>(() => {
    const visible = [
      ...getLibraryItemsForReorder(items, randomNavMode),
      ...getSystemItemsForReorder(items),
    ].filter(cfg => cfg.visible && ALL_NAV_ITEMS[cfg.id]);
    const out: Tab[] = visible.map(cfg => {
      const meta = ALL_NAV_ITEMS[cfg.id]!;
      return {
        id: cfg.id,
        to: meta.to,
        label: t(meta.labelKey, meta.defaultLabel ?? cfg.id),
        end: meta.to === '/',
      };
    });
    out.push({ id: 'nowPlaying', to: '/now-playing', label: t('sidebar.nowPlaying') });
    out.push({ id: 'settings', to: '/settings', label: t('sidebar.settings', 'Settings') });
    return out;
  }, [items, randomNavMode, t]);

  return (
    <nav className="frog-tab-bar" aria-label="Main navigation">
      <button
        type="button"
        className="frog-tab-bar-toggle"
        onClick={onToggleArtistPanel}
        aria-label={t('sidebar.artists')}
        data-tooltip={t('sidebar.artists')}
        data-tooltip-pos="bottom"
      >
        <PanelLeft size={14} />
      </button>
      <PSmallLogo className="frog-tab-bar-logo" />
      <div className="frog-tab-bar-tabs">
        {tabs.map(tab => (
          <NavLink
            key={tab.id}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) => `frog-tab${isActive ? ' active' : ''}`}
            onClick={tab.id === 'allAlbums' ? clearArtist : undefined}
          >
            {tab.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
