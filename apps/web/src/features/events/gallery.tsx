import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ComponentProps, KeyboardEvent } from 'react';
import type { Photo } from '../../lib/types';
import { Picture } from './picture';

interface GalleryProps {
  photos: Photo[];
  title: string;
  selected: number;
  onSelect: (index: number) => void;
}

/** The photo behind the whole opening screen. An upright photo is shown whole. */
export function StagePhoto({
  photo,
  alt,
  ...picture
}: Pick<ComponentProps<typeof Picture>, 'look' | 'onLoad'> & {
  photo: Photo | undefined;
  alt: string;
}) {
  const upright = photo && photo.height > photo.width;
  const cover = 'absolute! inset-0 -z-20';
  if (!upright)
    return (
      <Picture key={photo?.id} photo={photo} alt={alt} {...picture} eager morph className={cover} />
    );
  return (
    <>
      <Picture photo={photo} {...picture} eager className={cover} imageClass="scale-110 blur-2xl" />
      <Picture
        key={photo.id}
        photo={photo}
        alt={alt}
        {...picture}
        eager
        morph
        className={`${cover} bg-transparent! md:left-1/3!`}
        imageClass="object-contain! md:object-right!"
      />
    </>
  );
}

const arrow =
  'press grid size-12 place-items-center rounded-full border border-white/50 bg-black/30 hover:bg-white hover:text-black';

/** Chooses the photo on the stage. The left and right arrow keys work anywhere inside it. */
export function GalleryControls({ photos, selected, onSelect }: Omit<GalleryProps, 'title'>) {
  const move = (step: number) => onSelect((selected + step + photos.length) % photos.length);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') move(-1);
    else if (event.key === 'ArrowRight') move(1);
    else return;
    event.preventDefault();
  };
  if (photos.length < 2) return null;
  return (
    // Focusable, because Safari does not focus a button that is clicked.
    <section
      aria-label="Photos"
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="flex max-w-full flex-wrap items-center gap-3 rounded-box"
    >
      <ul aria-label="All photos" className="flex flex-wrap gap-2">
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <button
              type="button"
              aria-label={`Show photo ${index + 1}`}
              aria-current={index === selected}
              onClick={() => onSelect(index)}
              className="press block overflow-hidden rounded-box opacity-70 ring-signal hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:ring-3"
            >
              <img
                src={photo.url}
                alt=""
                width={84}
                height={56}
                className="h-14 w-21 object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2">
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
        <p aria-live="polite" className="sr-only">
          Photo {selected + 1} of {photos.length}
        </p>
      </div>
    </section>
  );
}
