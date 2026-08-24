'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export const ROOM_TYPES = [
  'exterior',
  'kitchen',
  'living_room',
  'bedroom',
  'dining_room',
  'bathroom',
  'other',
] as const;

export type RoomType = (typeof ROOM_TYPES)[number];

export interface ListingPhoto {
  id: string;
  src: string;
  sortOrder: number;
  roomType: RoomType | null;
  alt?: string;
}

interface ImageGalleryProps {
  photos: ListingPhoto[];
  className?: string;
  emptyMessage?: string;
}

type PhotoFilter = 'all' | RoomType;

const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  exterior: 'Exterior',
  kitchen: 'Kitchen',
  living_room: 'Living room',
  bedroom: 'Bedroom',
  dining_room: 'Dining room',
  bathroom: 'Bathroom',
  other: 'Other',
};

export function ImageGallery({
  photos,
  className,
  emptyMessage = 'No photos yet',
}: ImageGalleryProps) {
  const [activeFilter, setActiveFilter] = useState<PhotoFilter>('all');
  const [currentIndex, setCurrentIndex] = useState(0);

  const orderedPhotos = useMemo(
    () => [...photos].sort((left, right) => left.sortOrder - right.sortOrder),
    [photos],
  );

  const roomTypeCounts = useMemo(() => {
    const counts = new Map<RoomType, number>();

    for (const photo of orderedPhotos) {
      if (photo.roomType) {
        counts.set(photo.roomType, (counts.get(photo.roomType) ?? 0) + 1);
      }
    }

    return counts;
  }, [orderedPhotos]);

  const availableRoomTypes = ROOM_TYPES.filter((roomType) => roomTypeCounts.has(roomType));
  const filteredPhotos =
    activeFilter === 'all'
      ? orderedPhotos
      : orderedPhotos.filter((photo) => photo.roomType === activeFilter);
  const visibleIndex = Math.min(currentIndex, Math.max(filteredPhotos.length - 1, 0));
  const currentPhoto = filteredPhotos[visibleIndex];

  function selectFilter(filter: PhotoFilter) {
    setActiveFilter(filter);
    setCurrentIndex(0);
  }

  if (orderedPhotos.length === 0) {
    return (
      <div className={cn('flex aspect-[2/1] w-full items-center justify-center rounded-xl bg-muted', className)}>
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <ImageIcon aria-hidden="true" className="h-6 w-6" />
          <span>{emptyMessage}</span>
        </div>
      </div>
    );
  }

  return (
    <section className={cn('w-full', className)} aria-label="Listing photos">
      <div className="mb-4 flex flex-wrap gap-2" aria-label="Filter photos by room type">
        <FilterButton
          active={activeFilter === 'all'}
          count={orderedPhotos.length}
          label="All"
          onClick={() => selectFilter('all')}
        />
        {availableRoomTypes.map((roomType) => (
          <FilterButton
            key={roomType}
            active={activeFilter === roomType}
            count={roomTypeCounts.get(roomType) ?? 0}
            label={ROOM_TYPE_LABELS[roomType]}
            onClick={() => selectFilter(roomType)}
          />
        ))}
      </div>

      <div className="relative aspect-[2/1] w-full overflow-hidden rounded-xl bg-muted">
        {currentPhoto ? (
          <img
            key={currentPhoto.id}
            src={currentPhoto.src}
            alt={
              currentPhoto.alt ??
              (currentPhoto.roomType
                ? `${ROOM_TYPE_LABELS[currentPhoto.roomType]} photo`
                : 'Listing photo')
            }
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            {emptyMessage}
          </div>
        )}

        {filteredPhotos.length > 1 && (
          <>
            <CarouselButton
              direction="previous"
              disabled={visibleIndex === 0}
              onClick={() => setCurrentIndex((index) => Math.max(index - 1, 0))}
            />
            <CarouselButton
              direction="next"
              disabled={visibleIndex === filteredPhotos.length - 1}
              onClick={() =>
                setCurrentIndex((index) => Math.min(index + 1, filteredPhotos.length - 1))
              }
            />
          </>
        )}

        {currentPhoto && (
          <div
            aria-live="polite"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-3 py-1 text-xs font-medium text-white"
          >
            {visibleIndex + 1} / {filteredPhotos.length}
          </div>
        )}
      </div>
    </section>
  );
}

interface FilterButtonProps {
  active: boolean;
  count: number;
  label: string;
  onClick: () => void;
}

function FilterButton({ active, count, label, onClick }: FilterButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground',
      )}
    >
      {label} ({count})
    </button>
  );
}

interface CarouselButtonProps {
  direction: 'previous' | 'next';
  disabled: boolean;
  onClick: () => void;
}

function CarouselButton({ direction, disabled, onClick }: CarouselButtonProps) {
  const isPrevious = direction === 'previous';
  const label = isPrevious ? 'Previous photo' : 'Next photo';

  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white shadow-sm transition-colors hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-35',
        isPrevious ? 'left-3' : 'right-3',
      )}
    >
      {isPrevious ? (
        <ChevronLeft aria-hidden="true" className="h-5 w-5" />
      ) : (
        <ChevronRight aria-hidden="true" className="h-5 w-5" />
      )}
    </button>
  );
}
