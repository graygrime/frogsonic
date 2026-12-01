import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, X } from 'lucide-react';
import type { SubsonicAlbum } from '@/lib/api/subsonicTypes';
import type { Track } from '@/lib/media/trackTypes';
import { fetchAlbumTracks, playAlbum } from '@/features/playback/utils/playback/playAlbum';
import { usePlayerStore } from '@/features/playback/store/playerStore';
import { useNavigateToAlbum } from '@/features/album/hooks/useNavigateToAlbum';
import { CoverArtImage } from '@/cover/CoverArtImage';
import { useAlbumCoverRef } from '@/cover/useLibraryCoverRef';
import { coverServerScopeForServerId } from '@/cover/serverScope';
import { albumArtistDisplayName } from '@/features/album/utils/deriveAlbumHeaderArtistRefs';
import { formatTrackTime } from '@/lib/format/formatDuration';

export const FROG_FLYOUT_HEIGHT_PX = 236;

interface Props {
  album: SubsonicAlbum;
  onClose: () => void;
}

/**
 * frogsonic: MusicBee-style inline album panel shown under a row of the
 * album wall. Cover, title, play button, and the tracklist in columns;
 * clicking a track plays the album from there.
 */
export default function FrogAlbumFlyout({ album, onClose }: Props) {
  const { t } = useTranslation();
  const navigateToAlbum = useNavigateToAlbum();
  const currentTrackId = usePlayerStore(s => s.currentTrack?.id ?? null);
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const coverScope = useMemo(() => coverServerScopeForServerId(album.serverId), [album.serverId]);
  const coverRef = useAlbumCoverRef(album.id, album.coverArt, coverScope);
  const artist = useMemo(() => albumArtistDisplayName(album), [album]);

  useEffect(() => {
    let cancelled = false;
    setTracks(null);
    fetchAlbumTracks(album.id, album.serverId)
      .then(list => { if (!cancelled) setTracks(list); })
      .catch(() => { if (!cancelled) setTracks([]); });
    return () => { cancelled = true; };
  }, [album.id, album.serverId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const multiDisc = useMemo(
    () => new Set((tracks ?? []).map(tr => tr.discNumber ?? 1)).size > 1,
    [tracks],
  );

  const playFrom = (index: number) => {
    if (!tracks || !tracks[index]) return;
    usePlayerStore.getState().playTrack(tracks[index], tracks, true);
  };

  return (
    <div
      className="frog-flyout"
      style={{ height: FROG_FLYOUT_HEIGHT_PX }}
      onClick={e => e.stopPropagation()}
      onContextMenu={e => e.stopPropagation()}
    >
      <div className="frog-flyout-cover">
        {coverRef && (
          <CoverArtImage
            coverRef={coverRef}
            displayCssPx={FROG_FLYOUT_HEIGHT_PX}
            surface="sparse"
            ensurePriority="high"
            alt=""
            loading="eager"
          />
        )}
      </div>
      <div className="frog-flyout-body">
        <div className="frog-flyout-head">
          <button
            type="button"
            className="frog-flyout-title"
            onClick={() => navigateToAlbum(album.id, {})}
            title={t('hero.goToAlbum', 'Open album')}
          >
            {album.name}
          </button>
          <button
            type="button"
            className="frog-flyout-play"
            onClick={() => { void playAlbum(album.id, album.serverId ? { serverId: album.serverId } : undefined); }}
            aria-label={t('hero.playAlbumTooltip')}
            data-tooltip={t('hero.playAlbumTooltip')}
          >
            <Play size={14} />
          </button>
        </div>
        <div className="frog-flyout-sub">
          {artist}{album.year ? ` (${album.year})` : ''}
        </div>
        <ol className="frog-flyout-tracks">
          {(tracks ?? []).map((tr, i) => (
            <li key={tr.id}>
              <button
                type="button"
                className={`frog-flyout-track${tr.id === currentTrackId ? ' playing' : ''}`}
                onClick={() => playFrom(i)}
                title={tr.title}
              >
                <span className="frog-flyout-track-num">
                  {multiDisc ? `${tr.discNumber ?? 1}.${tr.track ?? i + 1}` : (tr.track ?? i + 1)}
                </span>
                <span className="frog-flyout-track-title">{tr.title}</span>
                <span className="frog-flyout-track-time">{formatTrackTime(tr.duration)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <button type="button" className="frog-flyout-close" onClick={onClose} aria-label={t('common.close', 'Close')}>
        <X size={14} />
      </button>
    </div>
  );
}
