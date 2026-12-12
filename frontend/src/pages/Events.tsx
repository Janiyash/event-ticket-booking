import { useSearchParams } from 'react-router-dom'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { MagnifyingGlass as Search, X } from '@phosphor-icons/react'
import { api } from '../services/api'
import { EventCard } from '../components/EventCard'
import { PageHeader } from '../components/PageHeader'
import { Loading, ErrorState, Empty } from '../components/States'
import { usePageTitle } from '../utils/title'

const CATEGORIES = ['Music', 'Festival', 'Sport', 'Theatre', 'Comedy', 'Food & Drinks']
const FIELDS = [
  ['venue', 'Venue', 'text'],
  ['from', 'From', 'date'],
  ['to', 'To', 'date'],
  ['minPrice', 'Min price', 'number'],
  ['maxPrice', 'Max price', 'number'],
] as const

export default function Events() {
  usePageTitle('All events')
  const [sp, setSp] = useSearchParams()
  const params = Object.fromEntries(sp)
  const page = Number(sp.get('page') || 1)
  const category = sp.get('category') ?? ''

  const { data, isLoading, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['events', params],
    queryFn: () => api.events({ ...params, page, pageSize: 9 }),
    placeholderData: keepPreviousData,
  })

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(sp)
    if (v) next.set(k, v)
    else next.delete(k)
    next.delete('page')
    setSp(next)
  }
  const goTo = (p: number) => {
    const next = new URLSearchParams(sp)
    next.set('page', String(p))
    setSp(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const pages = data ? Math.max(1, Math.ceil(data.meta.total / data.meta.pageSize)) : 1
  const filtered = [...sp.keys()].some((k) => k !== 'page')
  const commit = (e: { key: string; currentTarget: HTMLInputElement }, k: string) =>
    e.key === 'Enter' && set(k, e.currentTarget.value)

  return (
    <>
      <PageHeader
        title="All events"
        intro="Pick a night, check the seats left, and book in two clicks."
      >
        <form onSubmit={(e) => e.preventDefault()} role="search" className="mt-8 max-w-xl">
          <label className="relative block">
            <span className="sr-only">Search</span>
            <Search
              aria-hidden
              className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-2"
            />
            <input
              type="search"
              placeholder="Search by event name or keyword"
              className="h-14 w-full rounded-full border border-line bg-surface pl-12 pr-4 text-ink transition-colors duration-300 ease-base hover:border-ink-2"
              defaultValue={sp.get('q') ?? ''}
              onBlur={(e) => set('q', e.target.value)}
              onKeyDown={(e) => commit(e, 'q')}
            />
          </label>
        </form>
        <div role="group" aria-label="Category" className="mt-4 flex flex-wrap gap-2">
          {['', ...CATEGORIES].map((c) => (
            <button
              key={c || 'all'}
              type="button"
              aria-pressed={category === c}
              onClick={() => set('category', c)}
              className={`h-9 rounded-full border px-4 body-4 transition-colors duration-300 ease-base ${
                category === c
                  ? 'border-cobalt bg-cobalt text-white'
                  : 'border-line bg-surface text-ink hover:border-ink'
              }`}
            >
              {c || 'All'}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="mx-auto mt-8 max-w-6xl px-4">
        <form
          aria-label="Filters"
          onSubmit={(e) => e.preventDefault()}
          className="relative z-10 grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-3 lg:grid-cols-6"
        >
          {FIELDS.map(([k, l, t]) => (
            <label key={k} className="block body-4">
              {l}
              <input
                type={t}
                className="field mt-1 body-3"
                defaultValue={sp.get(k) ?? ''}
                onBlur={(e) => set(k, e.target.value)}
                onKeyDown={(e) => commit(e, k)}
              />
            </label>
          ))}
          <label className="block body-4">
            Sort by
            <select
              className="field mt-1 body-3"
              value={sp.get('sort') ?? 'date'}
              onChange={(e) => set('sort', e.target.value)}
            >
              <option value="date">Soonest first</option>
              <option value="priceAsc">Price, low to high</option>
              <option value="priceDesc">Price, high to low</option>
            </select>
          </label>
        </form>

        <section
          aria-live="polite"
          className={`mt-8 pb-4 ${isPlaceholderData ? 'opacity-60 transition-opacity' : ''}`}
        >
          {isLoading ? (
            <Loading />
          ) : error ? (
            <ErrorState message={(error as Error).message} retry={refetch} />
          ) : !data?.data.length ? (
            <Empty
              title="No events match"
              hint="Widen the dates or price range, or clear the filters."
              action={
                filtered && (
                  <button className="btn btn-primary" onClick={() => setSp({})}>
                    Clear filters
                  </button>
                )
              }
            />
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between">
                <p className="body-6 text-ink-2">
                  {data.meta.total} {data.meta.total === 1 ? 'event' : 'events'}
                </p>
                {filtered && (
                  <button className="btn btn-ghost h-9 button-sm" onClick={() => setSp({})}>
                    <X aria-hidden className="size-4" /> Clear filters
                  </button>
                )}
              </div>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.data.map((e) => (
                  <EventCard key={e.id} e={e} />
                ))}
              </ul>
              <nav aria-label="Pagination" className="mt-10 flex items-center justify-between">
                <button
                  className="btn btn-ghost"
                  disabled={page <= 1}
                  onClick={() => goTo(page - 1)}
                >
                  Previous
                </button>
                <span className="body-6">
                  Page {page} of {pages}
                </span>
                <button
                  className="btn btn-ghost"
                  disabled={page >= pages}
                  onClick={() => goTo(page + 1)}
                >
                  Next
                </button>
              </nav>
            </>
          )}
        </section>
      </div>
    </>
  )
}
