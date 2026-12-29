import type { Photo } from '../../lib/types';

interface PictureProps {
  photo: Pick<Photo, 'url' | 'width' | 'height'> | undefined;
  className: string;
  eager?: boolean;
}

/** An event's cover photo. The box keeps its shape while the photo loads. */
export function Picture({ photo, className, eager }: PictureProps) {
  return (
    <div className={`overflow-hidden bg-line ${className}`}>
      {photo && (
        <img
          src={photo.url}
          alt=""
          width={photo.width}
          height={photo.height}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
          className="size-full object-cover transition-transform duration-300 ease-out motion-safe:[@media(hover:hover)]:group-hover:scale-[1.02]"
        />
      )}
    </div>
  );
}

export const CategoryPath = ({ path }: { path: string[] }) => (
  <p className="text-sm wrap-anywhere text-muted">{path.join(' / ')}</p>
);
