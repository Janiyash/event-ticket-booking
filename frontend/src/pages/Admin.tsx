import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Armchair, MagnifyingGlass as Search, PencilSimple as Pencil, Plus, Trash as Trash2 } from '@phosphor-icons/react'
import { api, ApiError, type Event } from '../services/api'
import { PageHeader } from '../components/PageHeader'
import { Field } from '../components/Field'
import { EventCard } from '../components/EventCard'
import { Loading, ErrorState, Empty } from '../components/States'
import { money, parts, started } from '../utils/format'
import { usePageTitle } from '../utils/title'

const iconBtn =
  'grid size-9 place-items-center rounded-lg border border-line bg-surface transition-colors duration-300 ease-base hover:border-ink active:scale-[0.98]'

/** One event row. Owns its own "add seats" panel and two-step delete state. */
function Row({ e }: { e: Event }) {
  const qc = useQueryClient(),
    [seatsOpen, setSeatsOpen] = useState(false),
    [seats, setSeats] = useState(10),
    [sure, setSure] = useState(false)
  const done = () => {
    qc.invalidateQueries()
    setSeatsOpen(false)
    setSure(false)
  }
  const add = useMutation({ mutationFn: () => api.addSeats(e.id, seats), onSuccess: done })
  const del = useMutation({ mutationFn: () => api.deleteEvent(e.id), onSuccess: done })
  const err = (add.error ?? del.error) as Error | null
  const p = parts(e.dateTime),
    sold = e.totalSeats - e.availableSeats,
    pct = Math.round((sold / e.totalSeats) * 100),
    st = started(e)
      ? ['Past', 'bg-line text-ink-2']
      : e.availableSeats === 0
        ? ['Sold out', 'bg-brick/10 text-brick']
        : ['On sale', 'bg-pine/10 text-pine']
  return (
    <>
      <tr className="border-t border-line align-middle transition-colors hover:bg-paper/70 duration-300 ease-base">
        <td className="p-3">
          <div className="flex items-center gap-3">
            <div className="grid w-12 shrink-0 place-items-center rounded-lg bg-cobalt/10 py-1 text-cobalt">
              <span className="title-2">{p.day}</span>
              <span className="caption-3">{p.mon}</span>
            </div>
            <div className="min-w-0">
              <p className="truncate body-1">{e.name}</p>
              <p className="truncate body-6 text-ink-2">
                {e.venue}, {e.category}
              </p>
              <p className="mt-0.5 whitespace-nowrap font-mono caption-5 text-ink-2">{e.eventCode}</p>
            </div>
          </div>
        </td>
        <td className="whitespace-nowrap p-3 body-6">
          {p.time}
          <br />
          <span
            className={`mt-1 inline-block rounded-full px-2 py-0.5 caption-3 ${st[1]}`}
          >
            {st[0]}
          </span>
        </td>
        <td className="whitespace-nowrap p-3 body-1">{money(e.ticketPrice)}</td>
        <td className="min-w-40 p-3">
          <div
            role="img"
            aria-label={`${sold} of ${e.totalSeats} seats booked`}
            className="h-2 overflow-hidden rounded-full bg-line"
          >
            <motion.div
              className="h-full origin-left rounded-full bg-cobalt"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: pct / 100 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <p className="mt-1 whitespace-nowrap body-6">
            {e.availableSeats} / {e.totalSeats} left
          </p>
        </td>
        <td className="p-3">
          <div className="flex justify-end gap-2">
            <Link
              to={`/admin/events/${e.id}/edit`}
              className={iconBtn}
              aria-label={`Edit ${e.name}`}
              title="Edit"
            >
              <Pencil className="size-4" aria-hidden />
            </Link>
            <button
              className={`${iconBtn}  ${seatsOpen ? 'border-cobalt bg-cobalt/10 text-cobalt' : ''}`}
              onClick={() => setSeatsOpen((o) => !o)}
              aria-expanded={seatsOpen}
              aria-label={`Add seats to ${e.name}`}
              title="Add seats"
            >
              <Armchair className="size-4" aria-hidden />
            </button>
            {sure ? (
              <>
                <button
                  className="btn h-9 bg-brick px-3 button-sm text-white"
                  onClick={() => del.mutate()}
                  disabled={del.isPending}
                  aria-label={`Confirm delete ${e.name}`}
                >
                  Delete
                </button>
                <button className="btn btn-ghost h-9 px-3 button-sm" onClick={() => setSure(false)}>
                  Keep
                </button>
              </>
            ) : (
              <button
                className={`${iconBtn} text-brick hover:border-brick`}
                onClick={() => setSure(true)}
                aria-label={`Delete ${e.name}`}
                title="Delete"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            )}
          </div>
        </td>
      </tr>
      {(seatsOpen || err) && (
        <tr className="bg-paper/70">
          <td colSpan={5} className="px-3 pb-4 pt-1">
            {seatsOpen && (
              <motion.form
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-wrap items-end gap-3"
                onSubmit={(ev) => {
                  ev.preventDefault()
                  add.mutate()
                }}
              >
                <label className="body-4">
                  Seats to add
                  <input
                    type="number"
                    min={1}
                    step={1}
                    className="field mt-1 w-28 body-3"
                    value={seats}
                    onChange={(ev) => setSeats(Number(ev.target.value))}
                  />
                </label>
                <div className="flex gap-2" aria-label="Quick amounts">
                  {[10, 50, 100].map((n) => (
                    <button
                      type="button"
                      key={n}
                      onClick={() => setSeats(n)}
                      className={`h-11 rounded-full border px-4 body-4 ${seats === n ? 'border-cobalt bg-cobalt text-white' : 'border-line bg-surface'}`}
                    >
                      +{n}
                    </button>
                  ))}
                </div>
                <button
                  className="btn btn-primary h-11"
                  disabled={add.isPending || !Number.isInteger(seats) || seats < 1}
                >
                  Add
                </button>
                <p className="pb-3 body-6 text-ink-2">
                  New total: {e.totalSeats + (Number.isInteger(seats) && seats > 0 ? seats : 0)}{' '}
                  seats
                </p>
              </motion.form>
            )}
            {err && (
              <p role="alert" className="mt-2 body-6 text-brick">
                {err.message}
              </p>
            )}
          </td>
        </tr>
      )}
    </>
  )
}

type Filter = 'all' | 'onsale' | 'soldout' | 'past'
const FILTERS: [Filter, string][] = [
  ['all', 'All'],
  ['onsale', 'On sale'],
  ['soldout', 'Sold out'],
  ['past', 'Past'],
]
const status = (e: Event): Exclude<Filter, 'all'> =>
  started(e) ? 'past' : e.availableSeats === 0 ? 'soldout' : 'onsale'
const PER_PAGE = 10

export function AdminEvents() {
  usePageTitle('Manage events')
  const [page, setPage] = useState(1),
    [q, setQ] = useState(''),
    [filter, setFilter] = useState<Filter>('all')
  // The API serves at most 50 events per request, so search and filters run in the browser.
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-events'],
    queryFn: () => api.adminEvents({ page: 1, pageSize: 50, sort: 'dateDesc' }),
  })
  const all = data?.data ?? []
  const count = (f: Filter) =>
    f === 'all' ? all.length : all.filter((e) => status(e) === f).length
  const needle = q.trim().toLowerCase()
  const rows = all.filter(
    (e) =>
      (filter === 'all' || status(e) === filter) &&
      (!needle ||
        [e.name, e.eventCode, e.venue, e.category].some((v) => v.toLowerCase().includes(needle))),
  )
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE)),
    cur = Math.min(page, pages),
    visible = rows.slice((cur - 1) * PER_PAGE, cur * PER_PAGE)
  const sold = all.reduce((n, e) => n + e.totalSeats - e.availableSeats, 0)
  const stats = [
    ['Events', String(data?.meta.total ?? 0)],
    ['On sale now', String(count('onsale'))],
    ['Tickets sold', sold.toLocaleString('en-IN')],
    [
      'Ticket sales',
      money(all.reduce((n, e) => n + (e.totalSeats - e.availableSeats) * Number(e.ticketPrice), 0)),
    ],
  ]
  return (
    <>
      <PageHeader
        title="Manage events"
        intro="Create, edit and remove events, and add seats to existing ones."
      >
        <Link to="/admin/events/new" className="btn btn-primary mt-6">
          <Plus className="size-4" aria-hidden />
          New event
        </Link>
      </PageHeader>
      <div className="mx-auto max-w-6xl px-4 pb-10">
        {all.length > 0 && (
          <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-surface p-4 shadow-lift">
                <dt className="body-6 text-ink-2">{k}</dt>
                <dd className="mt-1 heading-4">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className={all.length ? 'mt-8' : 'mt-10'}>
          {isLoading ? (
            <Loading />
          ) : error ? (
            <ErrorState message={(error as Error).message} retry={refetch} />
          ) : !all.length ? (
            <Empty
              title="No events yet"
              hint="Create the first event to get started."
              action={
                <Link to="/admin/events/new" className="btn btn-primary">
                  New event
                </Link>
              }
            />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <label className="relative block w-full sm:w-80">
                  <span className="sr-only">Search events</span>
                  <Search
                    aria-hidden
                    className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-2"
                  />
                  <input
                    type="search"
                    placeholder="Search name, code or venue"
                    className="field pl-10"
                    value={q}
                    onChange={(ev) => {
                      setQ(ev.target.value)
                      setPage(1)
                    }}
                  />
                </label>
                <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
                  {FILTERS.map(([f, label]) => (
                    <button
                      key={f}
                      aria-pressed={filter === f}
                      onClick={() => {
                        setFilter(f)
                        setPage(1)
                      }}
                      className={`h-10 rounded-full border px-4 body-4 transition-colors duration-300 ease-base ${filter === f ? 'border-cobalt bg-cobalt text-white' : 'border-line bg-surface hover:border-ink'}`}
                    >
                      {label}
                      <span className="ml-2 opacity-70">{count(f)}</span>
                    </button>
                  ))}
                </div>
              </div>
              {data && data.meta.total > all.length && (
                <p className="mb-3 body-6 text-ink-2">
                  Showing the first {all.length} of {data.meta.total} events.
                </p>
              )}
              {!visible.length ? (
                <Empty title="No events match" hint="Try a different search or status." />
              ) : (
                <div className="overflow-x-auto rounded-2xl bg-surface shadow-lift">
                  <table className="w-full min-w-[52rem] text-left">
                    <thead className="bg-paper body-6 text-ink-2">
                      <tr>
                        <th className="p-3 body-1">Event</th>
                        <th className="p-3 body-1">Time and status</th>
                        <th className="p-3 body-1">Price</th>
                        <th className="p-3 body-1">Seats</th>
                        <th className="p-3 text-right body-1">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((e) => (
                        <Row key={e.id} e={e} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <nav aria-label="Pagination" className="mt-4 flex items-center justify-between">
                <button
                  className="btn btn-ghost"
                  disabled={cur <= 1}
                  onClick={() => setPage(cur - 1)}
                >
                  Previous
                </button>
                <span className="body-6">
                  Page {cur} of {pages}
                </span>
                <button
                  className="btn btn-ghost"
                  disabled={cur >= pages}
                  onClick={() => setPage(cur + 1)}
                >
                  Next
                </button>
              </nav>
            </>
          )}
        </div>
      </div>
    </>
  )
}

const schema = z.object({
  eventCode: z.string().trim().min(3, 'Use at least 3 characters'),
  name: z.string().trim().min(2, 'Enter an event name'),
  venue: z.string().trim().min(2, 'Enter a venue'),
  category: z.string().trim().min(2, 'Enter a category'),
  description: z.string().optional(),
  imageUrl: z.string().trim().url('Enter a valid URL').or(z.literal('')).optional(),
  dateTime: z.string().min(1, 'Choose a date and time'),
  ticketPrice: z.number({ message: 'Enter a price' }).min(0, 'Price cannot be negative'),
  totalSeats: z
    .number({ message: 'Enter the number of seats' })
    .int('Use a whole number')
    .min(1, 'At least 1 seat'),
})
type Form = z.infer<typeof schema>
const toLocal = (iso: string) => {
  const d = new Date(iso)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}
const Err = ({ m }: { m?: string }) =>
  m ? (
    <p role="alert" className="mt-1 body-6 text-brick">
      {m}
    </p>
  ) : null

const CATEGORIES = [
  'Music',
  'Festival',
  'Sport',
  'Theatre',
  'Comedy',
  'Conference',
  'Food & Drinks',
]

/** A titled group of fields. */
const Section = ({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: React.ReactNode
}) => (
  <fieldset className="rounded-2xl bg-surface p-6 shadow-lift">
    <legend className="sr-only">{title}</legend>
    <h2 className="title-1">{title}</h2>
    {hint && <p className="mt-1 body-6 text-ink-2">{hint}</p>}
    <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
  </fieldset>
)

function EventForm({ event }: { event?: Event }) {
  const nav = useNavigate(),
    qc = useQueryClient(),
    [serverErr, setServerErr] = useState('')
  const f = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: event
      ? {
          eventCode: event.eventCode,
          name: event.name,
          venue: event.venue,
          category: event.category,
          description: event.description ?? '',
          imageUrl: event.imageUrl ?? '',
          dateTime: toLocal(event.dateTime),
          ticketPrice: Number(event.ticketPrice),
          totalSeats: event.totalSeats,
        }
      : {},
  })
  const { errors, isSubmitting } = f.formState
  const submit = f.handleSubmit(async (v) => {
    const body = {
      ...v,
      dateTime: new Date(v.dateTime).toISOString(),
      description: v.description || null,
      imageUrl: v.imageUrl || null,
    }
    try {
      event ? await api.updateEvent(event.id, body) : await api.createEvent(body)
      qc.invalidateQueries()
      nav('/admin')
    } catch (e) {
      const a = e as ApiError
      Object.entries(a.fields ?? {}).forEach(
        ([k, m]) => k in schema.shape && f.setError(k as keyof Form, { message: m }),
      )
      setServerErr(a.message)
    }
  })
  const text = (
    k: keyof Form,
    label: string,
    extra: React.InputHTMLAttributes<HTMLInputElement> = {},
    opts: object = {},
    hint?: string,
    className?: string,
  ) => (
    <Field label={label} error={errors[k]?.message} hint={hint} className={className}>
      {(id, bad) => (
        <input id={id} className="field" aria-invalid={bad} {...extra} {...f.register(k, opts)} />
      )}
    </Field>
  )

  // Live preview: the same card visitors will see on the events page.
  const w = f.watch()
  const when =
    w.dateTime && !isNaN(Date.parse(w.dateTime))
      ? new Date(w.dateTime)
      : new Date(Date.now() + 7 * 864e5)
  const seats = Number.isInteger(w.totalSeats) && w.totalSeats > 0 ? w.totalSeats : 0
  const preview = {
    id: 'preview',
    eventCode: w.eventCode || 'CODE-000',
    name: w.name || 'Your event name',
    venue: w.venue || 'Venue',
    category: w.category || 'Category',
    dateTime: when.toISOString(),
    ticketPrice: String(Number.isFinite(w.ticketPrice) ? w.ticketPrice : 0),
    totalSeats: seats,
    availableSeats: event ? Math.max(0, event.availableSeats + seats - event.totalSeats) : seats,
    imageUrl: /^https?:\/\//.test(w.imageUrl ?? '') ? w.imageUrl : null,
    description: w.description ?? null,
  } as Event

  return (
    <>
      <PageHeader
        title={event ? 'Edit event' : 'New event'}
        intro={
          event
            ? 'Changes go live as soon as you save. Existing bookings keep the price they were made at.'
            : 'Fill in the details. The card on the right shows how visitors will see it.'
        }
      />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1fr_20rem]">
        <form noValidate onSubmit={submit} className="space-y-6">
          <Section title="The basics">
            {text(
              'eventCode',
              'Event code',
              { autoCapitalize: 'characters' },
              {},
              'Unique for every event, e.g. ROCK-2026.',
            )}
            {text('name', 'Event name')}
            <Field label="Category" error={errors.category?.message}>
              {(id, bad) => (
                <>
                  <input
                    id={id}
                    list="cats"
                    className="field"
                    aria-invalid={bad}
                    {...f.register('category')}
                  />
                  <datalist id="cats">
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </>
              )}
            </Field>
            <Field label="Description (optional)" className="sm:col-span-2">
              {(id) => (
                <textarea
                  id={id}
                  rows={4}
                  className="field h-auto py-2"
                  {...f.register('description')}
                />
              )}
            </Field>
          </Section>
          <Section title="When and where">
            {text('venue', 'Venue')}
            {text('dateTime', 'Date and time', { type: 'datetime-local' })}
          </Section>
          <Section title="Tickets">
            {text(
              'ticketPrice',
              'Ticket price (₹)',
              { type: 'number', step: '0.01', min: 0 },
              { valueAsNumber: true },
            )}
            {text(
              'totalSeats',
              event ? 'Total seats' : 'Seats available',
              { type: 'number', step: 1, min: 1 },
              { valueAsNumber: true },
              event ? 'Cannot go below the seats already booked.' : undefined,
            )}
          </Section>
          <Section title="Poster image" hint="Optional. Without one, a generated poster is used.">
            {text(
              'imageUrl',
              'Image URL (optional)',
              { type: 'url', placeholder: 'https://' },
              {},
              undefined,
              'sm:col-span-2',
            )}
          </Section>
          {serverErr && (
            <p
              role="alert"
              className="rounded-lg bg-brick/10 px-4 py-3 text-brick"
            >
              {serverErr}
            </p>
          )}
          <div className="flex gap-3">
            <button className="btn btn-primary h-12 px-8" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : event ? 'Save changes' : 'Create event'}
            </button>
            <Link to="/admin" className="btn btn-ghost h-12">
              Cancel
            </Link>
          </div>
        </form>
        <aside aria-label="Preview" className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 body-4 text-ink-2">Preview on the events page</p>
          <div aria-hidden className="pointer-events-none">
            <ul>
              <EventCard e={preview} />
            </ul>
          </div>
        </aside>
      </div>
    </>
  )
}
export function EventFormPage() {
  usePageTitle('Event form')
  const { id } = useParams(),
    q = useQuery({ queryKey: ['event', id], queryFn: () => api.event(id!), enabled: !!id })
  if (id && q.isLoading)
    return (
      <div className="mx-auto max-w-2xl px-4 pt-24">
        <Loading rows={2} />
      </div>
    )
  if (id && q.error)
    return (
      <div className="mx-auto max-w-2xl px-4 pt-24">
        <ErrorState message={(q.error as Error).message} retry={q.refetch} />
      </div>
    )
  return <EventForm event={q.data?.data} />
}
