import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  MusicNotes,
  Tent,
  Trophy,
  MaskHappy,
  Smiley,
  ForkKnife,
  SquaresFour,
  Armchair,
  Lightning,
  ArrowUUpLeft,
  MagnifyingGlass,
  Ticket,
  SealCheck,
} from '@phosphor-icons/react'
import { api } from '../services/api'
import { useAuth } from '../context/auth'
import { Hero, PrimaryCta } from '../components/Hero'
import { EventCard } from '../components/EventCard'
import { Reveal } from '../components/Reveal'
import { TaglineReveal } from '../components/TaglineReveal'
import { CountUp } from '../components/CountUp'
import { Faq, type QA } from '../components/Faq'
import { Loading, ErrorState, Empty } from '../components/States'
import { usePageTitle } from '../utils/title'
import { money } from '../utils/format'

const cats = [
  [MusicNotes, 'Music'],
  [Tent, 'Festival'],
  [Trophy, 'Sport'],
  [MaskHappy, 'Theatre'],
  [Smiley, 'Comedy'],
  [ForkKnife, 'Food & Drinks'],
  [SquaresFour, 'All events'],
] as const

const benefits = [
  [
    Armchair,
    'Live seat counts',
    'The number of seats left is the real number, updated the moment someone books.',
  ],
  [Lightning, 'Instant confirmation', 'Your booking is confirmed on the spot and saved to your account.'],
  [
    ArrowUUpLeft,
    'Cancel before it starts',
    'Change of plan? Cancel any time before the event begins and your seats go back on sale.',
  ],
] as const

const steps = [
  [MagnifyingGlass, 'Find an event', 'Search by name or venue, or filter by category, date and price.'],
  [Ticket, 'Choose your tickets', 'Pick how many tickets you need and see the total before you confirm.'],
  [SealCheck, 'Get confirmed', 'Your booking appears in My bookings straight away, ready to cancel if plans change.'],
] as const

const faq: QA[] = [
  {
    q: 'Do I need an account?',
    a: 'Yes. A free account lets you browse events, book tickets and manage your bookings.',
  },
  {
    q: 'How many tickets can I book at once?',
    a: 'As many as there are seats left. You can also make more than one booking for the same event.',
  },
  {
    q: 'Can I cancel a booking?',
    a: 'Yes, any time before the event starts. Open My bookings and choose Cancel. Your seats go back on sale. Once an event has started, its bookings can no longer be cancelled.',
  },
  {
    q: 'Are the seat counts up to date?',
    a: 'Yes. Each event shows the seats left at the moment you open it, and booking checks the count again so two people cannot take the same seat.',
  },
  {
    q: 'What happens when an event sells out?',
    a: 'The event is marked Sold out and the Book button is disabled. If someone cancels, those seats return to the count.',
  },
  {
    q: 'Where can I see what I have booked?',
    a: 'In My bookings. It lists every booking with the date, ticket count and total price, and separates upcoming, past and cancelled bookings.',
  },
]

export default function Home() {
  usePageTitle('Book live events with real seat counts')
  const { user } = useAuth()
  const { data, isLoading, error, refetch } = useQuery({
    enabled: !!user,
    queryKey: ['home'],
    queryFn: () => api.events({ pageSize: 8, sort: 'date' }),
  })
  // never show a list cached from an earlier session to a visitor
  const ev = (user && data?.data) || []
  const seats = ev.reduce((s, e) => s + e.availableSeats, 0)
  const cheapest = ev.length ? Math.min(...ev.map((e) => Number(e.ticketPrice))) : 0
  return (
    <>
      <Hero events={ev.slice(0, 4)} total={user ? data?.meta.total : undefined} locked={!user} />

      <TaglineReveal text="Every seat count you see is the real number. Book in one step, and change your mind any time before the event starts." />

      <section className="mx-auto max-w-6xl px-4 pb-24">
        <Reveal>
          <h2 className="heading-4 sm:heading-3 max-w-[680px]">Booking that stays out of the way</h2>
        </Reveal>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {benefits.map(([I, t, d], i) => (
            <Reveal key={t} delay={i * 0.08}>
              <li className="lift h-full rounded-2xl border border-line bg-surface p-6 shadow-lift">
                <span className="grid size-12 place-items-center rounded-xl bg-cobalt/10 text-cobalt">
                  <I aria-hidden weight="bold" className="size-6" />
                </span>
                <h3 className="heading-6 mt-4">{t}</h3>
                <p className="body-3 mt-2 text-ink-2">{d}</p>
              </li>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-24">
        <Reveal>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="heading-4 sm:heading-3 max-w-[680px]">Coming up soon</h2>
            <Link to="/events" className="btn btn-ghost button-sm">
              View all events
            </Link>
          </div>
        </Reveal>
        {!user ? (
          <div className="rounded-2xl border border-line bg-surface p-8 text-center">
            <h3 className="heading-5">Log in to browse events</h3>
            <p className="body-3 mt-2 text-ink-2">
              Events, seat counts and booking are available to members. Joining is free.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link to="/login" className="btn btn-primary">
                Log in
              </Link>
              <Link to="/register" className="btn btn-ghost">
                Create an account
              </Link>
            </div>
          </div>
        ) : isLoading ? (
          <Loading kind="cards" rows={4} />
        ) : error ? (
          <ErrorState message={(error as Error).message} retry={refetch} />
        ) : !ev.length ? (
          <Empty
            title="No upcoming events yet"
            hint="New events appear here as soon as they are published."
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ev.map((e, i) => (
              <Reveal key={e.id} delay={(i % 4) * 0.07}>
                <EventCard e={e} />
              </Reveal>
            ))}
          </ul>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-24">
        <Reveal>
          <h2 className="heading-4 sm:heading-3 max-w-[680px]">How it works</h2>
        </Reveal>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map(([I, t, d], i) => (
            <Reveal key={t} delay={i * 0.08}>
              <li className="lift h-full rounded-2xl border border-line bg-surface p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-xl bg-ink text-white">
                    <I aria-hidden weight="bold" className="size-6" />
                  </span>
                  <span className="mono body-4 text-ink-2">Step {i + 1}</span>
                </div>
                <h3 className="heading-6 mt-4">{t}</h3>
                <p className="body-3 mt-2 text-ink-2">{d}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-24">
        <Reveal>
          <h2 className="heading-4 sm:heading-3 max-w-[680px]">Browse by category</h2>
        </Reveal>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {cats.map(([I, c], i) => (
            <Reveal key={c} delay={i * 0.05}>
              <li>
                <Link
                  to={c === 'All events' ? '/events' : `/events?category=${encodeURIComponent(c)}`}
                  className="lift group flex h-32 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface transition-colors duration-300 ease-base hover:border-cobalt"
                >
                  <I
                    aria-hidden
                    weight="bold"
                    className="size-8 text-cobalt transition-transform duration-500 ease-base group-hover:scale-110"
                  />
                  <span className="body-4">{c}</span>
                </Link>
              </li>
            </Reveal>
          ))}
        </ul>
      </section>

      {ev.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-24">
          <Reveal>
            <dl className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
              {[
                [
                  <CountUp value={data?.meta.total ?? ev.length} />,
                  'events on sale right now',
                ],
                [<CountUp value={seats} />, `seats open across the next ${ev.length} events`],
                [<CountUp value={cheapest} format={money} />, `cheapest ticket in the next ${ev.length} events`],
              ].map(([v, l], i) => (
                <div key={i} className="bg-surface p-6">
                  <dt className="body-6 order-2 text-ink-2">{l}</dt>
                  <dd className="heading-3 mt-1">{v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 pb-24">
        <Reveal>
          <h2 className="heading-4 sm:heading-3 max-w-[680px]">Questions before you book</h2>
        </Reveal>
        <Reveal className="mt-8 max-w-[860px]">
          <Faq items={faq} />
        </Reveal>
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <Reveal className="relative overflow-hidden rounded-2xl bg-cobalt p-8 text-white sm:p-12">
          <div aria-hidden className="grid-lines absolute inset-0" />
          <div className="relative">
            <h2 className="heading-4 sm:heading-3 max-w-[680px]">Find your next event and book it today</h2>
            <p className="title-2 mt-4 max-w-[680px] text-white/80">
              Free to join. Cancel any time before the event starts.
            </p>
            <div className="mt-8">
              <PrimaryCta className="!bg-white !text-cobalt hover:!bg-paper" />
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
