import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { GRID_COVER_WARM_LIMIT } from '@/cover/layoutSizes';
import { useWarmGridCovers } from '@/cover/useWarmGridCovers';
import { useVirtualizer } from '@tanstack/react-virtual';
import { APP_MAIN_SCROLL_VIEWPORT_ID } from '@/constants/appScroll';
import { useElementClientHeightById } from '@/lib/hooks/useResizeClientHeight';
import { useCardGridMetrics } from '@/lib/hooks/useCardGridMetrics';
import { useRemeasureGridVirtualizer } from '@/lib/hooks/useRemeasureGridVirtualizer';
import { useVirtualizerScrollMargin } from '@/lib/hooks/useVirtualizerScrollMargin';
import { CARD_GRID_GAP_PX, type CardGridRowHeightVariant } from '@/lib/util/cardGridLayout';

export type VirtualCardGridProps<T> = {
  items: readonly T[];
  itemKey: (item: T, flatIndex: number) => string;
  renderItem: (item: T) => React.ReactNode;
  rowVariant: CardGridRowHeightVariant;
  disableVirtualization: boolean;
  /** Bumps layout when list shape changes (e.g. `items.length`). */
  layoutSignal: number;
  wrapClassName?: string;
  /** Optional styles on the outer measurement wrapper (e.g. enter animation). */
  wrapStyle?: React.CSSProperties;
  /** Defaults to `var(--space-4)`; composer grid uses `var(--space-2)`. */
  gridGap?: string;
  /**
   * Pins the layout to one item per row, bypassing the width-derived column
   * count. `computeCardGridColumnCount` floors its cap at four columns, so a
   * full-width row (album table) can only be had by opting out of the
   * derivation — it is not reachable by any container width above ~296px.
   */
  singleColumn?: boolean;
  /**
   * Marks the three layout wrappers this component owns as `presentation`, so
   * an ARIA structure the caller builds around them (a table wrapping rows)
   * keeps its parent/child relationship across them.
   */
  presentationalWrappers?: boolean;
  /** When set, row virtualization uses this scroll container instead of the main route viewport. */
  scrollRootId?: string;
  /** Pre-peek disk WebP for the first viewport of cards (one IPC batch before cells ensure). */
  warmGridCovers?: {
    /** Stable album/entity id for the disk cache slot (prefer over fetch-only `mf-*`). */
    pickAlbumId?: (item: T) => string | null | undefined;
    pickCoverArtId: (item: T) => string | null | undefined;
    displayCssPx: number;
    limit?: number;
  };
  /**
   * frogsonic: key (as returned by `itemKey`) of the item whose inline panel
   * is open. The panel is rendered as an extra full-width row directly under
   * that item's row, MusicBee-style.
   */
  expandedKey?: string | null;
  renderExpanded?: (item: T) => React.ReactNode;
  /** Height of the inline panel row in CSS px (row gap included by the grid). */
  expandedHeightPx?: number;
};

/**
 * Album-/playlist-style card grids: at most six columns, proportional stretch,
 * optional row virtualization with scroll root `#APP_MAIN_SCROLL_VIEWPORT_ID`
 * (or `scrollRootId` when the grid lives in an in-page overlay viewport).
 */
export function VirtualCardGrid<T>({
  items,
  itemKey,
  renderItem,
  rowVariant,
  disableVirtualization,
  layoutSignal,
  wrapClassName = 'album-grid-wrap',
  wrapStyle,
  gridGap = 'var(--space-4)',
  singleColumn = false,
  presentationalWrappers = false,
  scrollRootId,
  warmGridCovers,
  expandedKey = null,
  renderExpanded,
  expandedHeightPx = 0,
}: VirtualCardGridProps<T>): React.JSX.Element {
  const warmLimit = warmGridCovers?.limit ?? GRID_COVER_WARM_LIMIT;
  const warmItems = useMemo(() => {
    if (!warmGridCovers) return [];
    return items.slice(0, warmLimit).map(item => {
      const id = warmGridCovers.pickAlbumId?.(item)?.trim() || undefined;
      const coverArt = warmGridCovers.pickCoverArtId(item) ?? null;
      return { id, coverArt };
    });
  }, [items, warmGridCovers, warmLimit]);
  const warmPeekKey = useMemo(
    () => warmItems.map(i => `${i.id ?? ''}\u0002${i.coverArt ?? ''}`).join('\u0001'),
    [warmItems],
  );
  useWarmGridCovers(warmItems, warmGridCovers?.displayCssPx ?? 0, {
    enabled: Boolean(warmGridCovers && warmGridCovers.displayCssPx > 0),
    limit: warmLimit,
    warmKey: warmPeekKey,
  });

  const wrapRef = useRef<HTMLDivElement>(null);
  const { gridCols, rowHeightEst } = useCardGridMetrics(wrapRef, true, rowVariant, layoutSignal);
  const cols = singleColumn ? 1 : Math.max(1, gridCols);
  const dataRowCount = Math.max(0, Math.ceil(items.length / cols));
  const expandedIndex = useMemo(() => {
    if (expandedKey == null || !renderExpanded) return -1;
    return items.findIndex((item, i) => itemKey(item, i) === expandedKey);
  }, [expandedKey, renderExpanded, items, itemKey]);
  /** Data row the inline panel sits under, or -1. */
  const expandedRow = expandedIndex >= 0 ? Math.floor(expandedIndex / cols) : -1;
  const virtualRowCount = dataRowCount + (expandedRow >= 0 ? 1 : 0);
  const scrollMetricsElementId = scrollRootId ?? APP_MAIN_SCROLL_VIEWPORT_ID;
  const scrollViewportClientHeight = useElementClientHeightById(scrollMetricsElementId);
  const overscan = Math.max(2, Math.ceil(scrollViewportClientHeight / Math.max(1, rowHeightEst)));

  const getScrollElement = useCallback((): HTMLElement | null => {
    if (scrollRootId) {
      return (
        document.getElementById(scrollRootId) as HTMLElement | null
        ?? (document.getElementById(APP_MAIN_SCROLL_VIEWPORT_ID) as HTMLElement | null)
      );
    }
    return document.getElementById(APP_MAIN_SCROLL_VIEWPORT_ID) as HTMLElement | null;
  }, [scrollRootId]);

  const scrollMargin = useVirtualizerScrollMargin(wrapRef, getScrollElement, {
    active: !disableVirtualization,
    deps: [layoutSignal, virtualRowCount, scrollRootId],
  });

  // React Compiler incompatible-library rule: third-party hook/value the compiler cannot analyze; usage is correct.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: disableVirtualization ? 0 : virtualRowCount,
    getScrollElement,
    estimateSize: index => (expandedRow >= 0 && index === expandedRow + 1
      ? expandedHeightPx + CARD_GRID_GAP_PX
      : rowHeightEst),
    overscan,
    scrollMargin,
  });

  useRemeasureGridVirtualizer(virtualizer, {
    active: !disableVirtualization && virtualRowCount > 0,
    gridCols: cols,
    rowHeightEst,
    virtualRowCount,
  });

  useEffect(() => {
    if (disableVirtualization || virtualRowCount === 0) return;
    virtualizer.measure();
  }, [expandedRow, expandedHeightPx, disableVirtualization, virtualRowCount, virtualizer]);

  const wrapperRole = presentationalWrappers ? 'presentation' : undefined;
  const expandedItem = expandedIndex >= 0 ? items[expandedIndex] : undefined;
  const expandedPanel = expandedItem !== undefined && renderExpanded ? renderExpanded(expandedItem) : null;

  if (disableVirtualization) {
    return (
      <div
        ref={wrapRef}
        className={wrapClassName}
        role={wrapperRole}
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gap: gridGap,
          alignItems: 'start',
          ...wrapStyle,
        }}
      >
        {items.map((item, i) => (
          <React.Fragment key={itemKey(item, i)}>
            {renderItem(item)}
            {expandedPanel && expandedRow >= 0
              && i === Math.min(items.length - 1, (expandedRow + 1) * cols - 1) && (
              <div className="frog-flyout-row" style={{ gridColumn: '1 / -1' }}>{expandedPanel}</div>
            )}
          </React.Fragment>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      className={wrapClassName}
      role={wrapperRole}
      style={{ display: 'block', position: 'relative', width: '100%', ...wrapStyle }}
    >
      <div
        role={wrapperRole}
        style={{
          height: virtualRowCount === 0 ? 0 : virtualizer.getTotalSize(),
          width: '100%',
          position: 'relative',
        }}
      >
        {virtualizer.getVirtualItems().map(vRow => {
          if (expandedRow >= 0 && vRow.index === expandedRow + 1) {
            return (
              <div
                key={vRow.key}
                role={wrapperRole}
                className="frog-flyout-row"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${vRow.start - scrollMargin}px)`,
                }}
              >
                {expandedPanel}
              </div>
            );
          }
          const dataRow = expandedRow >= 0 && vRow.index > expandedRow + 1 ? vRow.index - 1 : vRow.index;
          const start = dataRow * cols;
          const rowItems = items.slice(start, start + cols);
          // `vRow.start` is measured from the scroll element's top; our wrapper
          // already sits `scrollMargin` below that, so subtract to land back
          // in wrapper-local coordinates.
          return (
            <div
              key={vRow.key}
              role={wrapperRole}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${vRow.start - scrollMargin}px)`,
                display: 'grid',
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gap: gridGap,
                alignItems: 'start',
              }}
            >
              {rowItems.map((item, i) => (
                <React.Fragment key={itemKey(item, start + i)}>{renderItem(item)}</React.Fragment>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
