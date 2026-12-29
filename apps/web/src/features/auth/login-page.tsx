import { Eye, EyeOff } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router';
import { Button } from '../../components/button';
import { describeField, Field, inputClass } from '../../components/field';
import { PageTitle } from '../../components/page-title';
import { ApiError } from '../../lib/api';
import {
  browserTimezone,
  clockTime,
  dayAndMonth,
  useNow,
  zoneCity,
  zoneOffset,
} from '../../lib/time';
import { useAuth, useLogin } from './use-auth';

const otherZones = ['Asia/Kolkata', 'Europe/London', 'America/New_York', 'Asia/Tokyo'];

/**
 * One moment, told in several places: the idea behind the whole portal.
 * After a login from another browser, the clock stands still at the moment it happened.
 */
function TimeBoard({ stoppedAt }: { stoppedAt: string | null }) {
  const running = useNow();
  const now = stoppedAt ? new Date(stoppedAt).getTime() : running;
  const here = browserTimezone();
  const [hours, minutes] = clockTime(now, here).split(':');
  const zones = otherZones
    .filter((zone) => zoneOffset(now, zone) !== zoneOffset(now, here))
    .slice(0, 3);

  const photo = `bg-[url(/harbour.webp)] bg-cover bg-center ${stoppedAt ? 'mono' : ''}`;

  return (
    <section
      aria-label={stoppedAt ? 'When you were logged out' : 'Current time'}
      className="relative isolate flex flex-col justify-between gap-6 overflow-hidden bg-[#07161b] p-6 text-white md:p-10 lg:min-h-dvh"
    >
      <div aria-hidden className={`absolute inset-0 -z-10 opacity-15 ${photo}`} />
      <p className="display text-3xl">Event Portal</p>

      {/* The numerals are windows onto the photo. */}
      <div
        className={`clock flex bg-clip-text text-[46vw] leading-[0.76]! text-transparent lg:flex-col lg:text-[min(37vw,46dvh)] lg:[font-stretch:125%] ${photo}`}
      >
        <span>{hours}</span>
        <span className="lg:hidden">:</span>
        <span>{minutes}</span>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <p className="text-lg leading-tight font-semibold">
          {stoppedAt && (
            <>
              Logged out
              <br />
            </>
          )}
          {dayAndMonth(now, here)}
          <br />
          {zoneCity(here)}, {zoneOffset(now, here)}
        </p>
        <dl className="hidden gap-8 sm:flex">
          {zones.map((zone) => (
            <div key={zone}>
              <dt className="text-sm">{zoneCity(zone)}</dt>
              <dd className="clock mt-1.5 text-4xl">{clockTime(now, zone)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Explains what happened before offering the form again. */
function ReplacedNotice({ onContinue }: { onContinue: () => void }) {
  return (
    <div role="alert" className="flex max-w-xl flex-col items-start gap-6">
      <h1 className="display text-4xl md:text-6xl">
        You have been logged out because your account was logged in from another browser
      </h1>
      <p className="text-lg text-muted">
        Only one browser can be logged in at a time. If that was you, carry on there. Logging in
        here will log the other browser out.
      </p>
      <p className="text-lg text-muted">If it was not you, tell your administrator.</p>
      <Button look="primary" onClick={onContinue} className="h-13 px-8 text-lg">
        Log in here instead
      </Button>
    </div>
  );
}

export function LoginPage() {
  const auth = useAuth();
  const [dismissed, setDismissed] = useState(false);

  if (auth.data?.user) return <Navigate to="/" replace />;

  const replacedAt = dismissed ? null : (auth.data?.replacedAt ?? null);
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <PageTitle>{replacedAt ? 'Logged out' : 'Log in'}</PageTitle>
      <TimeBoard stoppedAt={replacedAt} />
      <main className="flex items-start px-6 py-10 md:px-10 lg:items-center lg:px-[clamp(3rem,7vw,8rem)]">
        {replacedAt ? (
          <ReplacedNotice onContinue={() => setDismissed(true)} />
        ) : (
          <LoginForm focusFirst={dismissed} />
        )}
      </main>
    </div>
  );
}

function LoginForm({ focusFirst }: { focusFirst: boolean }) {
  const login = useLogin();
  const [showPassword, setShowPassword] = useState(false);

  const error = login.error instanceof ApiError ? login.error : null;
  const fieldError = (name: string) => error?.fields[name]?.[0];
  const generalError = error && Object.keys(error.fields).length === 0 ? error.message : null;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({
      username: form.get('username') as string,
      password: form.get('password') as string,
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex w-full max-w-md flex-col gap-6">
      <div>
        <h1 className="display text-7xl md:text-9xl">Log in</h1>
        <p className="mt-3 text-lg text-balance text-muted">
          Add an event, choose its moment, and it goes live on time.
        </p>
      </div>

      {generalError && (
        <p role="alert" className="border-l-4 border-danger bg-surface p-4 font-medium">
          {generalError}
        </p>
      )}

      <Field id="username" label="Username" error={fieldError('username')}>
        <input
          id="username"
          name="username"
          autoComplete="username"
          autoFocus={focusFirst}
          autoCapitalize="none"
          spellCheck={false}
          className={`${inputClass} h-13`}
          {...describeField('username', fieldError('username'))}
        />
      </Field>
      <Field id="password" label="Password" error={fieldError('password')}>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            className={`${inputClass} h-13 pr-14`}
            {...describeField('password', fieldError('password'))}
          />
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-1 right-1 grid w-11 place-items-center rounded-box text-muted hover:text-ink"
          >
            {showPassword ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
          </button>
        </div>
      </Field>

      <Button type="submit" look="primary" busy={login.isPending} className="h-13 text-lg">
        {login.isPending ? 'Logging in…' : 'Log in'}
      </Button>
    </form>
  );
}
