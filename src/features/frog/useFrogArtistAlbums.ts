import { useEffect, useState } from 'react';
import type { SubsonicAlbum } from '@/lib/api/subsonicTypes';
import { getArtist } from '@/lib/api/subsonicArtists';
import type { FrogArtistFilter } from './frogArtistFilterStore';

/** Albums for the artist selected in the artist panel (null while loading or when no artist is selected). */
export function useFrogArtistAlbums(artist: FrogArtistFilter | null): SubsonicAlbum[] | null {
  const [albums, setAlbums] = useState<SubsonicAlbum[] | null>(null);
  const artistId = artist?.id ?? null;

  useEffect(() => {
    setAlbums(null);
    if (!artistId) return;
    let cancelled = false;
    getArtist(artistId)
      .then(res => {
        if (cancelled) return;
        const sorted = [...res.albums].sort((a, b) => (a.year ?? 0) - (b.year ?? 0) || a.name.localeCompare(b.name));
        setAlbums(sorted);
      })
      .catch(() => {
        if (!cancelled) setAlbums([]);
      });
    return () => { cancelled = true; };
  }, [artistId]);

  return albums;
}
