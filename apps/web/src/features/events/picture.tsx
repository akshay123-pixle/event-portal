import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import type { PortalEvent, Photo } from '../../lib/types';

const JUST_LIVE_MS = 10_000;

/** True for an event that is going live in front of the user, not for one that was live before. */
export function useJustLive(event: Pick<PortalEvent, 'status' | 'publishAt'>, clockOffset: number) {
  const live = event.status === 'published';
  const [openedAt] = useState(Date.now);
  return live && new Date(event.publishAt.utc).getTime() > openedAt + clockOffset - JUST_LIVE_MS;
}

interface PictureProps {
  photo: Pick<Photo, 'url' | 'width' | 'height'> | undefined;
  /** Waiting events are black and white. "going-live" draws the colour over it. */
  look?: 'colour' | 'mono' | 'going-live';
  className?: string;
  imageClass?: string;
  alt?: string;
  eager?: boolean;
  /** Set while this photo grows into the photo of the next page. */
  morph?: boolean;
  onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void;
}

/** An event's photo. It fills its box, which keeps its shape while the photo loads. */
export function Picture({
  photo,
  look = 'colour',
  className = '',
  imageClass = '',
  alt = '',
  eager,
  morph,
  onLoad,
}: PictureProps) {
  const image = (kind: string, text: string) =>
    photo && (
      <img
        src={photo.url}
        alt={text}
        width={photo.width}
        height={photo.height}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding={eager ? 'sync' : 'async'}
        onLoad={onLoad}
        className={`absolute inset-0 size-full object-cover ${kind} ${imageClass}`}
      />
    );
  return (
    <div
      className={`relative overflow-hidden bg-tone ${className}`}
      style={morph ? { viewTransitionName: 'event-photo' } : undefined}
    >
      {image(look === 'colour' ? '' : 'mono', alt)}
      {look === 'going-live' && image('wipe', '')}
    </div>
  );
}

export const CategoryPath = ({ path, className = '' }: { path: string[]; className?: string }) => (
  <p className={`text-sm wrap-anywhere ${className}`}>{path.join(' / ')}</p>
);

/** Longer titles are set smaller, so each one fills its poster. */
export function titleSize(title: string, place: 'stage' | 'poster' | 'card') {
  const longestWord = Math.max(...title.split(/\s+/).map((word) => word.length));
  const step = title.length > 70 || longestWord > 18 ? 2 : title.length > 26 ? 1 : 0;
  return {
    stage: [
      'text-[clamp(4rem,min(13vw,24svh),15rem)]',
      'text-[clamp(3.5rem,min(10vw,18svh),11rem)]',
      'text-[clamp(2.25rem,min(5.5vw,10svh),6rem)]',
    ],
    poster: [
      'text-[clamp(3.25rem,6.6vw,7.5rem)]',
      'text-[clamp(2.75rem,5vw,5.75rem)]',
      'text-[clamp(2rem,3.2vw,3.5rem)]',
    ],
    card: ['text-5xl', 'text-[2.625rem]', 'text-3xl'],
  }[place][step];
}
