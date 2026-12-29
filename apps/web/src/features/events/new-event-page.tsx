import { ChevronDown } from 'lucide-react';
import { type FormEvent, type ReactNode, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '../../components/button';
import { EventTime } from '../../components/event-time';
import { describeField, Field, FieldError, inputClass } from '../../components/field';
import { PageTitle } from '../../components/page-title';
import { ApiError } from '../../lib/api';
import {
  clockTime,
  dayAndMonth,
  inputValue,
  localToUtc,
  useNow,
  zoneCity,
  zoneOffset,
} from '../../lib/time';
import { useUser } from '../auth/use-auth';
import { flattenCategories, useCategories } from '../categories/use-categories';
import { type ChosenPhoto, PhotoPicker } from './photo-picker';
import { CategoryPath } from './picture';
import { useCreateEvent } from './use-events';

const FIELD_ORDER = ['photos', 'title', 'description', 'categoryId', 'publishAt'] as const;
type FieldName = (typeof FIELD_ORDER)[number];
type FieldErrors = Partial<Record<FieldName, string>>;

interface Draft {
  title: string;
  description: string;
  categoryId: string;
  publishAt: string;
  publishNow: boolean;
}

const emptyDraft: Draft = {
  title: '',
  description: '',
  categoryId: '',
  publishAt: '',
  publishNow: false,
};

/** Catches what is missing before photos are uploaded. The server repeats every check. */
function findProblems(draft: Draft, photos: ChosenPhoto[], timezone: string): FieldErrors {
  const problems: FieldErrors = {};
  if (photos.length === 0) problems.photos = 'Add at least one photo';
  if (!draft.title.trim()) problems.title = 'Enter a title';
  if (!draft.description.trim()) problems.description = 'Enter a description';
  if (!draft.categoryId) problems.categoryId = 'Choose a category';
  if (!draft.publishNow) {
    const moment = localToUtc(draft.publishAt, timezone);
    if (!draft.publishAt) problems.publishAt = 'Choose when the event goes live';
    else if (!moment) problems.publishAt = 'This time is skipped by a daylight saving change';
  }
  return problems;
}

function toForm(draft: Draft, photos: ChosenPhoto[]): FormData {
  const form = new FormData();
  form.set('title', draft.title);
  form.set('description', draft.description);
  form.set('categoryId', draft.categoryId);
  if (draft.publishNow) form.set('publishNow', 'true');
  else form.set('publishAt', draft.publishAt);
  for (const { file } of photos) form.append('photos', file);
  return form;
}

/** The same moment on the user's clock and in UTC. */
function MomentCheck({ utc, timezone }: { utc: string; timezone: string }) {
  const clocks = [
    { name: `${zoneCity(timezone)} ${zoneOffset(utc, timezone)}`, zone: timezone },
    { name: 'UTC', zone: 'UTC' },
  ];
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4">
      {clocks.map(({ name, zone }) => (
        <div key={name}>
          <dt className="text-sm text-muted">{name}</dt>
          <dd className="mt-1.5 flex items-baseline gap-3">
            <span className="clock text-3xl">{clockTime(utc, zone)}</span>
            <span className="text-sm font-semibold">{dayAndMonth(utc, zone)}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Preview({
  draft,
  cover,
  utc,
  timezone,
  path,
}: {
  draft: Draft;
  cover: ChosenPhoto | undefined;
  utc: string | null;
  timezone: string;
  path: string[] | undefined;
}) {
  return (
    <aside aria-label="Preview" className="lg:sticky lg:top-8 lg:self-start">
      <p className="border-b-2 border-ink pb-3 font-semibold">Preview</p>
      <div className="mt-5 aspect-[3/2] bg-line">
        {cover && <img src={cover.url} alt="" className="size-full object-cover" />}
      </div>
      <div className="mt-5 flex flex-col gap-3">
        {utc ? (
          <EventTime time={{ utc, timezone, local: '', display: '' }} size="card" />
        ) : (
          <p className="clock text-4xl text-muted">--:--</p>
        )}
        <p
          className={`sign text-3xl text-balance wrap-anywhere ${draft.title.trim() ? '' : 'text-muted'}`}
        >
          {draft.title.trim() || 'Your title'}
        </p>
        {draft.description.trim() && (
          <p className="line-clamp-3 wrap-anywhere text-muted">{draft.description}</p>
        )}
        <CategoryPath path={path ?? ['Category']} />
      </div>
    </aside>
  );
}

function Choice({
  checked,
  onChoose,
  children,
}: {
  checked: boolean;
  onChoose: () => void;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-12 flex-1 items-center gap-3 rounded-sign border border-control bg-surface px-4 font-semibold whitespace-nowrap has-checked:border-ink has-checked:ring-1 has-checked:ring-ink">
      <input
        type="radio"
        name="when"
        checked={checked}
        onChange={onChoose}
        className="size-4 accent-ink"
      />
      {children}
    </label>
  );
}

export function NewEventPage() {
  const { timezone, role } = useUser();
  const navigate = useNavigate();
  const create = useCreateEvent();
  const categories = useCategories();
  const now = useNow();
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [photos, setPhotos] = useState<ChosenPhoto[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});

  const options = flattenCategories(categories.data ?? []);
  const utc = draft.publishNow
    ? new Date(now).toISOString()
    : localToUtc(draft.publishAt, timezone);

  const change = (values: Partial<Draft>) => {
    setDraft({ ...draft, ...values });
    const names = Object.keys(values);
    setErrors({
      ...errors,
      ...Object.fromEntries(names.map((name) => [name, undefined])),
      ...('publishNow' in values && { publishAt: undefined }),
    });
  };

  const showErrors = (problems: FieldErrors) => {
    setErrors(problems);
    const first = FIELD_ORDER.find((name) => problems[name]);
    if (first) form.current?.querySelector<HTMLElement>(`#${first}`)?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problems = findProblems(draft, photos, timezone);
    if (Object.keys(problems).length > 0) {
      showErrors(problems);
      return;
    }
    create.mutate(toForm(draft, photos), {
      onSuccess: ({ data }) => void navigate(`/events/${data.id}`, { replace: true }),
      onError: (error) => {
        if (!(error instanceof ApiError)) return;
        const { fields } = error;
        showErrors(
          Object.fromEntries(
            FIELD_ORDER.flatMap((name) => (fields[name] ? [[name, fields[name][0]]] : [])),
          ),
        );
      },
    });
  };

  const isFieldProblem =
    create.error instanceof ApiError && Object.keys(create.error.fields).length > 0;

  return (
    <div className="mx-auto max-w-[1600px] px-5 py-8 pb-24 md:px-10 md:py-12">
      <PageTitle>Add event</PageTitle>
      <h1 className="sign text-4xl md:text-5xl">Add event</h1>
      <div className="mt-8 grid gap-x-20 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,28rem)]">
        <form ref={form} onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-8">
          <PhotoPicker
            photos={photos}
            onChange={(next) => {
              setPhotos(next);
              setErrors({ ...errors, photos: undefined });
            }}
            error={errors.photos}
          />
          <Field id="title" label="Title" error={errors.title}>
            <input
              id="title"
              value={draft.title}
              maxLength={150}
              autoComplete="off"
              onChange={(event) => change({ title: event.target.value })}
              className={`${inputClass} h-13`}
              {...describeField('title', errors.title)}
            />
          </Field>
          <Field id="description" label="Description" error={errors.description}>
            <textarea
              id="description"
              value={draft.description}
              maxLength={5000}
              rows={6}
              onChange={(event) => change({ description: event.target.value })}
              className={`${inputClass} py-3`}
              {...describeField('description', errors.description)}
            />
          </Field>
          <Field id="categoryId" label="Category" error={errors.categoryId}>
            <div className="relative">
              <select
                id="categoryId"
                value={draft.categoryId}
                onChange={(event) => change({ categoryId: event.target.value })}
                className={`${inputClass} h-13 appearance-none truncate pr-12`}
                {...describeField('categoryId', errors.categoryId)}
              >
                <option value="" disabled>
                  {categories.isPending ? 'Loading…' : 'Choose a category'}
                </option>
                {options.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.path.join(' > ')}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={20}
                aria-hidden
                className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
              />
            </div>
            {categories.error && (
              <p role="alert" className="font-medium text-danger">
                Categories could not be loaded.{' '}
                <button
                  type="button"
                  onClick={() => void categories.refetch()}
                  className="underline underline-offset-4"
                >
                  Try again
                </button>
              </p>
            )}
            {categories.data?.length === 0 && (
              <p className="text-muted">
                There are no categories yet.{' '}
                {role === 'ADMIN' ? (
                  <Link to="/admin/categories" className="font-semibold text-ink underline">
                    Add one
                  </Link>
                ) : (
                  'Ask an admin to add one.'
                )}
              </p>
            )}
          </Field>

          <fieldset className="flex min-w-0 flex-col gap-4">
            <legend className="mb-2 font-semibold">When it goes live</legend>
            <div className="flex flex-wrap gap-3">
              <Choice checked={!draft.publishNow} onChoose={() => change({ publishNow: false })}>
                Choose a time
              </Choice>
              <Choice checked={draft.publishNow} onChoose={() => change({ publishNow: true })}>
                Publish now
              </Choice>
            </div>
            {!draft.publishNow && (
              <input
                id="publishAt"
                type="datetime-local"
                aria-label={`Date and time in ${zoneCity(timezone)}`}
                value={draft.publishAt}
                min={inputValue(now, timezone)}
                max="9999-12-31T23:59"
                onChange={(event) => change({ publishAt: event.target.value })}
                className={`${inputClass} h-14 text-xl font-semibold`}
                {...describeField('publishAt', errors.publishAt)}
              />
            )}
            <FieldError id="publishAt">{errors.publishAt}</FieldError>
            {utc ? (
              <MomentCheck utc={utc} timezone={timezone} />
            ) : (
              <p className="text-sm text-muted">
                Use your own clock: {zoneCity(timezone)}, {zoneOffset(now, timezone)}.
              </p>
            )}
          </fieldset>

          {create.error && !isFieldProblem && (
            <p role="alert" className="border-l-4 border-danger bg-surface p-4 font-medium">
              {create.error.message}
            </p>
          )}
          <Button type="submit" look="signal" busy={create.isPending} className="h-14 text-lg">
            {create.isPending
              ? 'Uploading photos…'
              : draft.publishNow
                ? 'Publish now'
                : 'Schedule event'}
          </Button>
        </form>
        <Preview
          draft={draft}
          cover={photos[0]}
          utc={utc}
          timezone={timezone}
          path={options.find((category) => category.id === draft.categoryId)?.path}
        />
      </div>
    </div>
  );
}
