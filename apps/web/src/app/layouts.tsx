import { CalendarDays, FolderTree, LogOut, Plus } from 'lucide-react';
import { Link, Navigate, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { Button } from '../components/button';
import { Message } from '../components/message';
import { ThemeToggle } from '../components/theme-toggle';
import { useAuth, useLogout, useUser } from '../features/auth/use-auth';
import { useSessionSocket } from '../features/auth/use-session-socket';
import { LocalClock, TimezoneOffer } from '../features/auth/timezone';

function LoggedIn() {
  useSessionSocket();
  return (
    <>
      <a
        href="#content"
        className="fixed top-2 left-2 z-50 rounded-sign bg-signal px-4 py-3 font-semibold text-on-signal not-focus:sr-only"
      >
        Skip to content
      </a>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}

export function RequireLogin() {
  const { data, error, refetch } = useAuth();
  if (error && !data) {
    return (
      <Message
        heading="h1"
        title="The portal is not responding"
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      >
        {error.message}
      </Message>
    );
  }
  if (!data) return null;
  return data.user ? <LoggedIn /> : <Navigate to="/login" replace />;
}

function LogoutButton({ className = '' }: { className?: string }) {
  const logout = useLogout();
  return (
    <button
      type="button"
      aria-label="Log out"
      title="Log out"
      onClick={() => logout.mutate()}
      className={`press grid size-11 place-items-center rounded-sign ${className}`}
    >
      <LogOut size={20} aria-hidden />
    </button>
  );
}

const topLink =
  'flex min-h-11 items-center border-b-4 border-transparent font-semibold whitespace-nowrap text-muted hover:text-ink aria-[current=page]:border-signal aria-[current=page]:text-ink';

export function UserLayout() {
  const user = useUser();
  return (
    <>
      <header className="border-b border-line bg-bg">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-4 px-5 py-2 md:gap-x-8 md:px-10">
          <Link to="/" className="sign mr-auto py-2 text-xl md:mr-0">
            Event Portal
          </Link>
          {/* On phones the links move to a second line. */}
          <span aria-hidden className="order-last basis-full md:hidden" />
          <nav aria-label="Main" className="order-last mr-auto flex gap-5 md:order-none md:gap-6">
            <NavLink to="/" end className={topLink}>
              Events
            </NavLink>
            <NavLink to="/mine" className={topLink}>
              My events
            </NavLink>
            {user.role === 'ADMIN' && (
              <NavLink to="/admin/events" className={topLink}>
                Admin
              </NavLink>
            )}
          </nav>
          <LocalClock />
          <div className="flex items-center">
            <ThemeToggle className="hover:bg-line" />
            <LogoutButton className="hover:bg-line" />
          </div>
          <Link
            to="/events/new"
            aria-label="Add event"
            className="press order-last inline-flex min-h-11 items-center gap-1.5 rounded-sign bg-signal px-3 font-semibold text-on-signal hover:bg-[#f2b800] md:gap-2 md:px-5"
          >
            <Plus size={18} strokeWidth={2.5} aria-hidden />
            <span>
              Add <span className="max-md:hidden">event</span>
            </span>
          </Link>
        </div>
      </header>
      <TimezoneOffer />
      <main id="content" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
    </>
  );
}

const sideLink =
  'flex min-h-11 items-center gap-3 rounded-sign px-3 font-semibold text-board-muted hover:text-on-board aria-[current=page]:bg-signal aria-[current=page]:text-on-signal';

export function AdminLayout() {
  const user = useUser();
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_minmax(0,1fr)]">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-board p-3 text-on-board lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-8 lg:p-5">
        <Link to="/" className="sign mr-auto px-2 text-xl lg:mr-0 lg:px-3">
          Event Portal
        </Link>
        <nav aria-label="Admin" className="order-last flex w-full gap-1 lg:order-none lg:flex-col">
          <NavLink to="/admin/events" className={sideLink}>
            <CalendarDays size={18} aria-hidden /> Events
          </NavLink>
          <NavLink to="/admin/categories" className={sideLink}>
            <FolderTree size={18} aria-hidden /> Categories
          </NavLink>
        </nav>
        <div className="flex items-center gap-2 lg:mt-auto lg:flex-col lg:items-stretch lg:gap-4 lg:px-3">
          <LocalClock />
          <div className="flex items-center lg:-mx-3 lg:justify-between">
            <span className="hidden px-3 text-sm lg:block">{user.name}</span>
            <span className="flex">
              <ThemeToggle className="hover:bg-white/10" />
              <LogoutButton className="hover:bg-white/10" />
            </span>
          </div>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="min-w-0 outline-none">
        <TimezoneOffer />
        <Outlet />
      </main>
    </div>
  );
}
