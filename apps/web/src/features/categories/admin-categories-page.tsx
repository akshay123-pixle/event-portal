import { ChevronRight, Plus } from 'lucide-react';
import { type FormEvent, useId, useRef, useState } from 'react';
import { Button } from '../../components/button';
import { describeField, FieldError, inputClass } from '../../components/field';
import { Message } from '../../components/message';
import { PageTitle } from '../../components/page-title';
import { ApiError } from '../../lib/api';
import type { Category } from '../../lib/types';
import { flattenCategories, useAddCategory, useCategories } from './use-categories';

interface AddFormProps {
  parent: Category | null;
  onAdded?: () => void;
  onCancel?: () => void;
}

/** Stays open after adding, so several categories can be typed in a row. */
function AddForm({ parent, onAdded, onCancel }: AddFormProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const add = useAddCategory();
  const [name, setName] = useState('');
  const error =
    add.error instanceof ApiError
      ? (Object.values(add.error.fields)[0]?.[0] ?? add.error.message)
      : undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (add.isPending) return;
    add.mutate(
      { name, parentId: parent?.id ?? null },
      {
        onSuccess: () => {
          setName('');
          onAdded?.();
        },
        onSettled: () => input.current?.focus(),
      },
    );
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex max-w-xl flex-col gap-2"
      onKeyDown={(event) => event.key === 'Escape' && onCancel?.()}
    >
      <label htmlFor={id} className="font-semibold wrap-anywhere">
        {parent ? `New category in ${parent.name}` : 'New top-level category'}
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          id={id}
          value={name}
          maxLength={100}
          autoComplete="off"
          // The form opens because the user asked for it, so typing can start at once.
          autoFocus={parent !== null}
          onChange={(event) => {
            setName(event.target.value);
            if (add.error) add.reset();
          }}
          className={`${inputClass} h-11 min-w-40 flex-1`}
          {...describeField(id, error)}
        />
        <Button type="submit" look="primary" aria-disabled={add.isPending}>
          Add
        </Button>
        {onCancel && <Button onClick={onCancel}>Done</Button>}
      </div>
      <FieldError id={id}>{error}</FieldError>
      <p role="status" className="sr-only">
        {add.data && `Added ${add.data.data.name}`}
      </p>
    </form>
  );
}

interface TreeState {
  closed: ReadonlySet<string>;
  addingTo: string | null;
  toggle: (id: string) => void;
  open: (id: string) => void;
  startAdding: (id: string | null) => void;
}

function Branch({ category, tree }: { category: Category; tree: TreeState }) {
  const { id, name, children } = category;
  const isOpen = !tree.closed.has(id);
  const adding = tree.addingTo === id;
  return (
    <li className="branch relative">
      <div className="flex min-h-12 items-center gap-1">
        {children.length > 0 ? (
          <button
            type="button"
            aria-expanded={isOpen}
            aria-label={`${name}, ${children.length} inside`}
            onClick={() => tree.toggle(id)}
            className="press relative z-10 grid size-11 shrink-0 place-items-center rounded-full bg-bg hover:bg-line"
          >
            <ChevronRight
              size={18}
              aria-hidden
              className={`transition-transform duration-150 ${isOpen ? 'rotate-90' : ''}`}
            />
          </button>
        ) : (
          <span className="grid size-11 shrink-0 place-items-center" aria-hidden>
            <span className="size-2 rounded-full bg-signal" />
          </span>
        )}
        <span className="min-w-24 text-lg leading-snug font-semibold wrap-anywhere">{name}</span>
        {children.length > 0 && !isOpen && (
          <span className="ml-1 text-sm text-muted" aria-hidden>
            {children.length}
          </span>
        )}
        <button
          type="button"
          aria-label={`Add a category inside ${name}`}
          title="Add inside"
          aria-expanded={adding}
          onClick={() => tree.startAdding(adding ? null : id)}
          className="press ml-1 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-line hover:text-ink"
        >
          <Plus size={18} aria-hidden />
        </button>
      </div>
      {adding && (
        <div className="py-3 pl-12">
          <AddForm
            parent={category}
            onAdded={() => tree.open(id)}
            onCancel={() => tree.startAdding(null)}
          />
        </div>
      )}
      {isOpen && children.length > 0 && (
        <ul className="ml-[1.3125rem] pl-(--indent)">
          {children.map((child) => (
            <Branch key={child.id} category={child} tree={tree} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function AdminCategoriesPage() {
  const { data, error, refetch } = useCategories();
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const [addingTo, setAddingTo] = useState<string | null>(null);

  const all = data ? flattenCategories(data) : [];
  const parents = all.filter((category) => category.children.length > 0);
  const change = (id: string, close: boolean) => {
    const next = new Set(closed);
    if (close) next.add(id);
    else next.delete(id);
    setClosed(next);
  };
  const tree: TreeState = {
    closed,
    addingTo,
    toggle: (id) => change(id, !closed.has(id)),
    open: (id) => change(id, false),
    startAdding: setAddingTo,
  };

  return (
    <div className="px-5 py-8 md:px-10 md:py-10">
      <PageTitle>Categories</PageTitle>
      <h1 className="display text-6xl md:text-8xl">Categories</h1>
      <p className="mt-2 text-muted">
        {data
          ? `${all.length} ${all.length === 1 ? 'category' : 'categories'}. Any category can hold others.`
          : 'Loading…'}
      </p>

      <div className="mt-8 border-t border-ink pt-6">
        <AddForm parent={null} />
      </div>

      {error && !data && (
        <Message
          title="Categories could not be loaded"
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        >
          {error.message}
        </Message>
      )}
      {data?.length === 0 && (
        <Message title="No categories yet">
          Add the first one above. Events need a category.
        </Message>
      )}
      {data && data.length > 0 && (
        <section aria-label="All categories" className="mt-10">
          {parents.length > 0 && (
            <div className="mb-3 flex gap-2">
              <Button onClick={() => setClosed(new Set())}>Open all</Button>
              <Button onClick={() => setClosed(new Set(parents.map((category) => category.id)))}>
                Close all
              </Button>
            </div>
          )}
          <div className="-mx-2 overflow-x-auto px-2 pb-4">
            <ul>
              {data.map((category) => (
                <Branch key={category.id} category={category} tree={tree} />
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
