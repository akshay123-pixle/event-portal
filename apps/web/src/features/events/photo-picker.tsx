import { ArrowLeft, ArrowRight, ImagePlus, X } from 'lucide-react';
import { type DragEvent, useRef, useState } from 'react';
import { FieldError } from '../../components/field';

const MAX_PHOTOS = 10;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export interface ChosenPhoto {
  id: string;
  file: File;
  url: string;
}

interface PhotoPickerProps {
  photos: ChosenPhoto[];
  onChange: (photos: ChosenPhoto[]) => void;
  error: string | undefined;
}

/**
 * Checks files early for quick feedback. The server checks what is really inside them, so a file
 * whose type the browser does not know is let through.
 */
function choose(current: ChosenPhoto[], files: File[]) {
  const problems: string[] = [];
  const accepted = files.filter((file) => {
    if (file.type && !TYPES.includes(file.type))
      problems.push(`${file.name} is not a JPEG, PNG or WebP photo.`);
    else if (file.size > MAX_BYTES) problems.push(`${file.name} is larger than 5 MB.`);
    else return true;
    return false;
  });
  const room = MAX_PHOTOS - current.length;
  if (accepted.length > room)
    problems.push(`Only ${MAX_PHOTOS} photos fit, so some were left out.`);
  const added = accepted.slice(0, room).map((file) => ({
    id: crypto.randomUUID(),
    file,
    url: URL.createObjectURL(file),
  }));
  return { photos: [...current, ...added], problems };
}

const tool =
  'press grid size-10 place-items-center rounded-full bg-black/75 text-white hover:bg-white hover:text-black disabled:invisible';

export function PhotoPicker({ photos, onChange, error }: PhotoPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [dropping, setDropping] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);

  const add = (files: FileList | null) => {
    const result = choose(photos, [...(files ?? [])]);
    setProblems(result.problems);
    onChange(result.photos);
  };
  const move = (from: number, to: number) => {
    const next = [...photos];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  const remove = (photo: ChosenPhoto) => {
    URL.revokeObjectURL(photo.url);
    onChange(photos.filter(({ id }) => id !== photo.id));
    input.current?.focus();
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDropping(false);
    if (event.dataTransfer.files.length > 0) add(event.dataTransfer.files);
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDropping(event.dataTransfer.types.includes('Files'));
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={onDrop}
        className={`relative grid min-h-44 place-items-center rounded-box border-2 border-dashed p-6 text-center has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-signal ${dropping ? 'border-ink bg-signal text-on-signal' : error ? 'border-danger bg-surface' : 'border-control bg-surface hover:border-ink'}`}
      >
        <input
          ref={input}
          id="photos"
          type="file"
          accept={TYPES.join(',')}
          multiple
          aria-label="Photos"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'photos-hint photos-error' : 'photos-hint'}
          onChange={(event) => {
            add(event.target.files);
            event.target.value = '';
          }}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
        <div className="pointer-events-none flex flex-col items-center gap-2">
          <ImagePlus size={28} aria-hidden />
          <p className="text-lg font-semibold">Drop photos here, or choose files</p>
          <p id="photos-hint" className="text-sm opacity-80">
            1 to 10 photos. JPEG, PNG or WebP, up to 5&nbsp;MB each.
          </p>
        </div>
      </div>
      <FieldError id="photos">{error}</FieldError>
      {problems.length > 0 && (
        <ul role="alert" className="text-sm font-medium wrap-anywhere text-danger">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}

      {photos.length > 0 && (
        <ol aria-label="Chosen photos" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo, index) => (
            <li
              key={photo.id}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', photo.id);
                setDragged(photo.id);
              }}
              onDragEnter={() => {
                const from = photos.findIndex(({ id }) => id === dragged);
                if (from !== -1 && from !== index) move(from, index);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => event.preventDefault()}
              onDragEnd={() => setDragged(null)}
              className={`relative aspect-[3/2] cursor-grab overflow-hidden rounded-box bg-line ${dragged === photo.id ? 'opacity-40' : ''}`}
            >
              <img
                src={photo.url}
                alt={photo.file.name}
                draggable={false}
                className="size-full object-cover"
              />
              {index === 0 && (
                <span className="absolute top-1.5 left-1.5 rounded-full bg-signal px-3 py-1 text-sm font-semibold text-on-signal">
                  Cover
                </span>
              )}
              <button
                type="button"
                aria-label={`Remove photo ${index + 1}`}
                title="Remove"
                onClick={() => remove(photo)}
                className={`${tool} absolute top-1 right-1`}
              >
                <X size={18} aria-hidden />
              </button>
              <span className="absolute right-1 bottom-1 flex gap-1">
                <button
                  type="button"
                  aria-label={`Move photo ${index + 1} earlier`}
                  title="Move earlier"
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                  className={tool}
                >
                  <ArrowLeft size={18} aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={`Move photo ${index + 1} later`}
                  title="Move later"
                  disabled={index === photos.length - 1}
                  onClick={() => move(index, index + 1)}
                  className={tool}
                >
                  <ArrowRight size={18} aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
