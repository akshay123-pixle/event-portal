import type { ReactNode } from 'react';

/** The full-screen opening of a page. The site header lies on top of it. */
export const Stage = ({ photo, children }: { photo: ReactNode; children: ReactNode }) => (
  <div
    data-stage
    className="relative isolate flex min-h-[max(100svh,38rem)] flex-col justify-end overflow-hidden bg-tone-deep text-white"
  >
    {photo}
    {/* Shades in the photo's own colour keep the header and the title readable. */}
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-tone-deep from-5% via-tone-deep/60 via-35% to-transparent to-70%"
    />
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-r from-tone-deep/75 to-transparent to-90% md:to-60%"
    />
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-linear-to-b from-tone-deep/90 to-transparent"
    />
    {children}
  </div>
);
