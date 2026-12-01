import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { SubsonicArtist } from '@/lib/api/subsonicTypes';
import { getArtists } from '@/lib/api/subsonicArtists';
import { useAuthStore } from '@/store/authStore';
import { ArtistCoverArtImage } from '@/cover/ArtistCoverArtImage';
import { coverServerScopeForServerId } from '@/cover/serverScope';
import { COVER_DENSE_ARTIST_LIST_CSS_PX } from '@/cover/layoutSizes';
import { nameColor, nameInitial } from '@/features/artist/utils/artistsHelpers';
import { useFrogArtistFilterStore } from './frogArtistFilterStore';

export const FROG_ARTIST_PANEL_SCROLL_ID = 'frog-artist-panel-scroll';

function sortKey(name: string): string {
  return name.replace(/^the\s+/i, '').toLocaleLowerCase();
}

function ArtistAvatar({ artist, showImages }: { artist: SubsonicArtist; showImages: boolean }) {
  if (showImages && (artist.coverArt || artist.id)) {
    return (
      <span className="frog-artist-avatar">
        <ArtistCoverArtImage
          artistId={artist.id}
          coverArt={artist.coverArt}
          serverScope={coverServerScopeForServerId(artist.serverId)}
          displayCssPx={COVER_DENSE_ARTIST_LIST_CSS_PX}
          surface="dense"
          alt=""
          observeScrollRootId={FROG_ARTIST_PANEL_SCROLL_ID}
        />
      </span>
    );
  }
  const color = nameColor(artist.name);
  return (
    <span className="frog-artist-avatar frog-artist-avatar--initial" style={{ color }}>
      {nameInitial(artist.name)}
    </span>
  );
}

/**
 * frogsonic: MusicBee-style artist column. Picking an artist filters the
 * All Albums wall to that artist; "All Artists" clears the filter.
 */
export default function FrogArtistPanel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const activeServerId = useAuthStore(s => s.activeServerId ?? '');
  const isLoggedIn = useAuthStore(s => s.isLoggedIn);
  const libraryVersion = useAuthStore(s => s.musicLibraryFilterVersion);
  const showImages = useAuthStore(s => s.showArtistImages);
  const selected = useFrogArtistFilterStore(s => s.selected);
  const select = useFrogArtistFilterStore(s => s.select);
  const clear = useFrogArtistFilterStore(s => s.clear);
  const [artists, setArtists] = useState<SubsonicArtist[]>([]);

  useEffect(() => {
    if (!isLoggedIn || !activeServerId) {
      setArtists([]);
      return;
    }
    let cancelled = false;
    getArtists()
      .then(list => { if (!cancelled) setArtists(list); })
      .catch(() => { if (!cancelled) setArtists([]); });
    return () => { cancelled = true; };
  }, [isLoggedIn, activeServerId, libraryVersion]);

  // A server or library switch invalidates the picked artist.
  useEffect(() => { clear(); }, [activeServerId, libraryVersion, clear]);

  const sorted = useMemo(
    () => [...artists].sort((a, b) => sortKey(a.name).localeCompare(sortKey(b.name))),
    [artists],
  );

  const openAll = () => {
    clear();
    navigate('/albums');
  };

  return (
    <aside className="frog-artist-panel" aria-label={t('sidebar.artists')}>
      <div className="frog-artist-panel-scroll" id={FROG_ARTIST_PANEL_SCROLL_ID}>
        <button
          type="button"
          className={`frog-artist-row frog-artist-row--all${selected ? '' : ' active'}`}
          onClick={openAll}
        >
          <span className="frog-artist-avatar frog-artist-avatar--all" aria-hidden="true" />
          <span className="frog-artist-name">{t('frog.allArtists', 'All Artists')}</span>
        </button>
        {sorted.map(artist => {
          const isActive = selected?.id === artist.id;
          return (
            <button
              key={artist.serverId ? `${artist.serverId}:${artist.id}` : artist.id}
              type="button"
              className={`frog-artist-row${isActive ? ' active' : ''}`}
              onClick={() => {
                if (isActive) {
                  openAll();
                  return;
                }
                select({ id: artist.id, name: artist.name, serverId: artist.serverId });
                navigate('/albums');
              }}
              title={artist.name}
            >
              <ArtistAvatar artist={artist} showImages={showImages} />
              <span className="frog-artist-name">{artist.name}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
