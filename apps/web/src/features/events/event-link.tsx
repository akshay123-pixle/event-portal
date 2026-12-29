import type { ReactNode } from 'react';
import { Link, useViewTransitionState } from 'react-router';

const pathOf = (id: string) => `/events/${id}`;

/** Opens an event. The link covers its whole card, which needs `relative`. */
export const EventLink = ({ id, children }: { id: string; children: ReactNode }) => (
  <Link to={pathOf(id)} viewTransition className="after:absolute after:inset-0">
    {children}
  </Link>
);

/** True while moving between a list and this event's page. */
export const useMorph = (id: string) => useViewTransitionState(pathOf(id));
