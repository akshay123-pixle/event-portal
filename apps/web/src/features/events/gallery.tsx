import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type KeyboardEvent, useState } from 'react';
import type { Photo } from '../../lib/types';

interface GalleryProps {
  photos: Photo[];
  title: string;
  selected: number;
  onSelect: (index: number) => void;
}

const arrow =
  'press grid size-12 place-items-center rounded-sign bg-board text-on-board hover:bg-signal hover:text-on-signal';

/** The large photo. The left and right arrow keys work whenever focus is inside it. */
export function Gallery({ photos, title, selected, onSelect }: GalleryProps) {
  const [loaded, setLoaded] = useState<string>();
  const photo = photos[selected];
  const many = photos.length > 1;
  const move = (step: number) => onSelect((selected + step + photos.length) % photos.length);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') move(-1);
    else if (event.key === 'ArrowRight') move(1);
    else return;
    event.preventDefault();
  };

  return (
    <section
      aria-label="Photos"
      {...(many && { tabIndex: 0, onKeyDown })}
      className="relative h-[min(75vw,72dvh)] min-h-72 bg-board focus-visible:-outline-offset-4"
    >
      {photo && (
        <img
          key={photo.id}
          src={photo.url}
          alt={many ? `${title}, photo ${selected + 1} of ${photos.length}` : title}
          width={photo.width}
          height={photo.height}
          fetchPriority="high"
          onLoad={() => setLoaded(photo.id)}
          className={`size-full object-contain transition-opacity duration-200 ${loaded === photo.id ? '' : 'opacity-0'}`}
        />
      )}
      {many && (
        <div className="absolute right-5 bottom-16 flex items-center gap-1 md:right-10 md:bottom-6">
          <p aria-live="polite" className="clock mr-2 bg-board px-3 py-4 text-on-board">
            <span className="sr-only">Photo </span>
            {selected + 1}
            <span aria-hidden>/</span>
            <span className="sr-only"> of </span>
            {photos.length}
          </p>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => move(-1)}
            className={arrow}
          >
            <ChevronLeft aria-hidden />
          </button>
          <button type="button" aria-label="Next photo" onClick={() => move(1)} className={arrow}>
            <ChevronRight aria-hidden />
          </button>
        </div>
      )}
    </section>
  );
}

export function Thumbnails({ photos, selected, onSelect }: Omit<GalleryProps, 'title'>) {
  if (photos.length < 2) return null;
  return (
    <ul aria-label="All photos" className="flex flex-wrap gap-2">
      {photos.map((photo, index) => (
        <li key={photo.id}>
          <button
            type="button"
            aria-label={`Show photo ${index + 1}`}
            aria-current={index === selected}
            onClick={() => onSelect(index)}
            className="press block border-b-4 border-transparent pb-1 aria-[current=true]:border-signal"
          >
            <img
              src={photo.url}
              alt=""
              width={96}
              height={64}
              className="h-16 w-24 bg-line object-cover"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
