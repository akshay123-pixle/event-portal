import { CalendarDays, FolderTree, LogOut, Plus } from 'lucide-react';
import { Link, Navigate, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { Button } from '../components/button';
import { Message } from '../components/message';
import { ThemeToggle } from '../components/theme-toggle';
import { useAuth, useLogout, UserContext, useUser } from '../features/auth/use-auth';
import { useSessionSocket } from '../features/auth/use-session-socket';
import { LocalClock, TimezoneOffer } from '../features/auth/timezone';

function LoggedIn() {
  useSessionSocket();
  return (
    <>
      <a
        href="#content"
        className="fixed top-2 left-2 z-50 rounded-box bg-signal px-4 py-3 font-semibold text-on-signal not-focus:sr-only"
      >
        Skip to content
      </a>
      <Outlet />
      {/* The first page of a visit always has the same key, so it is told apart by its address. */}
      <ScrollRestoration getKey={({ key, pathname }) => (key === 'default' ? pathname : key)} />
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
  if (!data.user) return <Navigate to="/login" replace />;
  return (
    <UserContext value={data.user}>
      <LoggedIn />
    </UserContext>
  );
}

function LogoutButton({ className = '' }: { className?: string }) {
  const logout = useLogout();
  return (
    <button
      type="button"
      aria-label="Log out"
      title="Log out"
      onClick={() => logout.mutate()}
      className={`press grid size-11 place-items-center rounded-full ${className}`}
    >
      <LogOut size={20} aria-hidden />
    </button>
  );
}

function UserName({ className }: { className: string }) {
  return (
    <span className={`truncate ${className}`}>
      <span className="sr-only">Logged in as </span>
      {useUser().name}
    </span>
  );
}

/** For pages that only admins may open. The API refuses everyone else as well. */
export function RequireAdmin() {
  return useUser().role === 'ADMIN' ? <Outlet /> : <Navigate to="/" replace />;
}

const mainLink =
  'press flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full px-3 font-semibold whitespace-nowrap max-md:text-sm md:min-h-11 md:px-3 lg:px-4 lg:text-lg md:hover:underline md:hover:underline-offset-8 aria-[current=page]:underline aria-[current=page]:decoration-signal aria-[current=page]:decoration-3 aria-[current=page]:underline-offset-8';

export function UserLayout() {
  const user = useUser();
  return (
    <>
      <header className="site-header relative z-30 flex items-center gap-4 px-5 md:px-6 lg:gap-6 lg:px-10">
        <div className="mr-auto min-w-0 max-w-40 md:mr-2 lg:mr-4 lg:shrink-0">
          <Link to="/" className="display block pt-1 text-3xl whitespace-nowrap lg:py-2">
            Event Portal
          </Link>
          <UserName className="block text-sm lg:hidden" />
        </div>
        {/* On phones this is a bar at the bottom of the screen, within reach of a thumb. */}
        <nav
          aria-label="Main"
          className="flex items-center gap-1 max-md:fixed max-md:inset-x-3 max-md:bottom-3 max-md:rounded-full max-md:bg-[#17191c] max-md:p-1.5 max-md:text-white max-md:shadow-lg md:mr-auto"
        >
          <NavLink to="/" end className={mainLink}>
            Events
          </NavLink>
          <NavLink to="/mine" className={mainLink}>
            My events
          </NavLink>
          {user.role === 'ADMIN' && (
            <NavLink to="/admin/events" className={mainLink}>
              Admin
            </NavLink>
          )}
          <Link
            to="/events/new"
            aria-label="Add event"
            className="press inline-flex min-h-12 items-center gap-1.5 rounded-full bg-signal px-4 font-semibold whitespace-nowrap text-on-signal hover:bg-[#ff7359] md:ml-2 lg:ml-3 md:min-h-11 md:gap-2 md:px-5"
          >
            <Plus size={18} strokeWidth={2.5} aria-hidden />
            <span>
              Add <span className="max-lg:hidden">event</span>
            </span>
          </Link>
        </nav>
        <LocalClock />
        <UserName className="max-w-48 font-semibold max-lg:hidden" />
        <div className="flex items-center">
          <ThemeToggle className="hover:bg-black/20" />
          <LogoutButton className="hover:bg-black/20" />
        </div>
      </header>
      <main id="content" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <div aria-hidden className="site-end" />
      <TimezoneOffer />
    </>
  );
}

const sideLink =
  'flex min-h-11 items-center gap-3 rounded-box px-3 font-semibold text-muted hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-bg';

export function AdminLayout() {
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_minmax(0,1fr)]">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-line bg-surface p-3 max-lg:border-b lg:border-r lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-8 lg:p-5">
        <div className="mr-auto min-w-0 px-2 lg:mr-0 lg:px-3">
          <Link to="/" className="display block text-3xl whitespace-nowrap">
            Event Portal
          </Link>
          <UserName className="block text-sm lg:hidden" />
        </div>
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
            <UserName className="hidden px-3 text-sm font-semibold lg:block" />
            <span className="flex">
              <ThemeToggle className="hover:bg-line" />
              <LogoutButton className="hover:bg-line" />
            </span>
          </div>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="min-w-0 outline-none">
        <Outlet />
      </main>
      <TimezoneOffer />
    </div>
  );
}
