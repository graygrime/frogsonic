import { create } from 'zustand';

/**
 * frogsonic: the artist picked in the left artist panel. When set, the
 * All Albums wall shows only that artist's albums (MusicBee-style).
 * Session-only on purpose: the app always opens on the full wall.
 */
export interface FrogArtistFilter {
  id: string;
  name: string;
  serverId?: string;
}

interface FrogArtistFilterState {
  selected: FrogArtistFilter | null;
  select: (artist: FrogArtistFilter) => void;
  clear: () => void;
}

export const useFrogArtistFilterStore = create<FrogArtistFilterState>(set => ({
  selected: null,
  select: artist => set({ selected: artist }),
  clear: () => set({ selected: null }),
}));
