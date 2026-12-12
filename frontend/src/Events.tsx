import { useEffect, useState, type FormEvent } from "react";
import { api, money, when, type Event } from "./api.ts";
import { bookingBlock } from "./rules.ts";

export type Run = (job: () => Promise<unknown>, done: string) => Promise<boolean>;
const CATEGORIES = ["concert", "conference", "sports", "theatre"];
const localInput = (iso: string) => { const d = new Date(iso); return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

/** Decorative barcode derived from a code, so each ticket looks unique. */
export function Barcode({ value, className = "" }: { value: string; className?: string }) {
  let x = 0;
  const bars = [...value].map((c, i) => { const w = 1 + ((c.charCodeAt(0) + i) % 3), bar = <rect key={i} x={x} width={w} height={28} />; x += w + 1 + (i % 2); return bar; });
  return <svg aria-hidden viewBox={`0 0 ${x} 28`} preserveAspectRatio="none" className={className} fill="currentColor">{bars}</svg>;
}

function Category({ name = "category", value = "", any = false }) {
  return <select name={name} defaultValue={value} aria-label="Category" className="field" required={!any}>
    <option value="">{any ? "All categories" : "Choose category"}</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>;
}

function EventForm({ event, run, close }: { event: Partial<Event>; run: Run; close: () => void }) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body = { ...f, price: Number(f.price), seats: Number(f.seats), startsAt: new Date(f.startsAt).toISOString() };
    run(async () => { await api(event.id ? `/events/${event.id}` : "/events", event.id ? "PUT" : "POST", body); close(); }, "Event saved");
  }
  const input = (name: keyof Event, label: string, type = "text", value: unknown = event[name]) =>
    <label className="lbl">{label}<input name={name} type={type} required min={0} step={name === "price" ? "0.01" : 1} defaultValue={value as string} className="field" /></label>;
  return <form onSubmit={submit} className="rise grid gap-4 rounded-2xl border-2 border-marigold bg-white p-6 shadow-lg sm:grid-cols-2">
    <h2 className="display text-3xl sm:col-span-2">{event.id ? "Edit event" : "Add event"}</h2>
    {input("code", "Event code")}{input("name", "Name")}{input("venue", "Venue")}
    <label className="lbl">Category<Category value={event.category} /></label>
    {input("startsAt", "Date and time", "datetime-local", event.startsAt && localInput(event.startsAt))}
    {input("price", "Ticket price (₹)", "number")}{input("seats", "Seats available", "number")}
    <div className="flex items-end gap-4"><button className="btn">Save event</button><button type="button" className="link" onClick={close}>Close</button></div>
  </form>;
}

function Ticket({ e, admin, run, edit, i }: { e: Event; admin: boolean; run: Run; edit: () => void; i: number }) {
  const [qty, setQty] = useState(1), [extra, setExtra] = useState(10), [confirm, setConfirm] = useState(false), [stamp, setStamp] = useState(false);
  const block = bookingBlock(e), date = new Date(e.startsAt), low = e.seats > 0 && e.seats <= 10;
  const pick = (n: number) => setQty(Math.min(Math.max(1, n || 1), Math.max(e.seats, 1)));
  const book = async () => { if (await run(() => api(`/events/${e.id}/book`, "POST", { tickets: qty }), `Booked ${qty} for ${e.name}`)) { setStamp(true); setTimeout(() => setStamp(false), 1400); } };
  return <li style={{ "--i": i } as never} className="rise ticket">
    <div className="stub" data-cat={e.category}>
      <span className="text-5xl font-extrabold leading-none">{date.getDate()}</span>
      <span className="mt-1 font-semibold">{date.toLocaleString("en-IN", { month: "short", year: "numeric" })}</span>
    </div>
    <div className="min-w-0 flex-1 p-5">
      <h2 className="text-2xl font-bold break-words">{e.name}</h2>
      <p>{e.venue}, {when(e.startsAt)}</p>
      <p className="text-slate-600 capitalize">{e.category}, code {e.code}</p>
      <Barcode value={e.code} className="mt-2 h-5 w-32 text-ink/60" />
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <strong className="text-2xl">{money(e.price)}</strong>
        <span className={"badge " + (!e.seats || low ? "bg-berry/10 text-berry" : "bg-pine/15 text-pine")}>
          {low && <span aria-hidden className="beat size-2 rounded-full bg-berry" />}{low ? `Only ${e.seats} seats left` : `${e.seats} seats left`}</span>
        <div className="flex items-center rounded-full border border-ink/20 bg-white">
          <button type="button" aria-label="Fewer tickets" disabled={!!block || qty <= 1} onClick={() => pick(qty - 1)} className="size-9 cursor-pointer rounded-full text-xl transition active:scale-90 enabled:hover:bg-marigold disabled:opacity-30">−</button>
          <input type="number" aria-label="Number of tickets" min={1} max={e.seats} value={qty} disabled={!!block} onChange={(x) => pick(+x.target.value)} className="w-10 bg-transparent text-center font-semibold [appearance:textfield] focus-visible:outline-offset-4 disabled:opacity-40 [&::-webkit-inner-spin-button]:appearance-none" />
          <button type="button" aria-label="More tickets" disabled={!!block || qty >= e.seats} onClick={() => pick(qty + 1)} className="size-9 cursor-pointer rounded-full text-xl transition active:scale-90 enabled:hover:bg-marigold disabled:opacity-30">+</button>
        </div>
        <button className="btn" disabled={!!block} onClick={book}>{block ?? `Book ${qty > 1 ? `· ${money(e.price * qty)}` : ""}`}</button>
      </div>
      {admin && <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-dashed border-ink/20 pt-4">
        <input type="number" aria-label="Seats to add" min={1} value={extra} onChange={(x) => setExtra(+x.target.value)} className="field !w-20 !py-1.5" />
        <button className="btn-ghost !py-1.5" onClick={() => run(() => api(`/events/${e.id}/add-seats`, "POST", { seats: extra }), "Seats added")}>Add seats</button>
        <button className="btn-ghost !py-1.5" onClick={edit}>Edit</button>
        <button className="btn-ghost !py-1.5 !border-berry/40 !text-berry hover:!bg-berry hover:!text-white" onBlur={() => setConfirm(false)} onClick={() => confirm ? run(() => api(`/events/${e.id}`, "DELETE"), "Event deleted") : setConfirm(true)}>{confirm ? "Click again to delete" : "Delete"}</button>
      </div>}
    </div>
    {stamp && <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center bg-white/70"><span className="stamp rounded-xl border-4 border-pine px-6 py-2 text-4xl font-extrabold uppercase text-pine">Booked</span></div>}
  </li>;
}

export default function Events({ admin, run, version }: { admin: boolean; run: Run; version: number }) {
  const [events, setEvents] = useState<Event[] | null>(null), [query, setQuery] = useState(""), [form, setForm] = useState<Partial<Event> | null>(null), [error, setError] = useState(""), [open, setOpen] = useState(false);
  useEffect(() => {
    api<Event[]>(`/events/search?${query}`).then((d) => { setEvents(d); setError(""); }, (e) => setError(e.message));
  }, [query, version]);
  function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setQuery(new URLSearchParams(new FormData(e.currentTarget) as never).toString());
  }
  return <section className="space-y-6">
    <div className="relative overflow-hidden rounded-3xl bg-ink p-7 text-white sm:p-10">
      <div className="relative z-10 max-w-xl">
        <h1 className="display text-5xl sm:text-7xl">Upcoming events</h1>
        <p className="mt-4 text-lg text-white/75">{events ? `${events.length} ${events.length === 1 ? "event" : "events"} to book. Pick one, choose your tickets, and you're in.` : "Finding what's on…"}</p>
        {admin && <button className="btn-gold mt-6" onClick={() => setForm({})}>Add event</button>}
      </div>
      <div aria-hidden className="fan pointer-events-none absolute right-16 top-1/2 hidden -translate-y-1/2 md:block">
        {[0, 1, 2].map((i) => <span key={i} style={{ "--i": i } as never} className={"absolute -top-14 h-28 w-52 rounded-2xl border-2 border-dashed border-ink/30 " + ["bg-berry", "bg-marigold", "bg-white"][i]} />)}
      </div>
    </div>
    {form && <EventForm key={form.id ?? "new"} event={form} run={run} close={() => setForm(null)} />}
    <form id="search" onSubmit={search} onReset={() => setQuery("")} className="grid grid-cols-2 items-end gap-3 rounded-2xl bg-white p-4 shadow-sm lg:grid-cols-4">
      <label className="lbl col-span-2">Event name<input name="name" placeholder="Search by name" className="field" /></label>
      <div className="col-span-2 flex items-center gap-3"><button className="btn flex-1 lg:flex-none">Search</button><button type="reset" className="link">Clear</button>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn-ghost ml-auto lg:hidden">Filters</button></div>
      <div className={(open ? "contents" : "hidden") + " lg:contents"}>
        <label className="lbl">Venue<input name="venue" placeholder="Any venue" className="field" /></label>
        <label className="lbl">Category<Category any /></label>
        <label className="lbl">Minimum price<input name="minPrice" type="number" min={0} placeholder="₹0" className="field" /></label>
        <label className="lbl">Maximum price<input name="maxPrice" type="number" min={0} placeholder="Any" className="field" /></label>
        <label className="lbl">From<input name="from" type="date" className="field" /></label>
        <label className="lbl">To<input name="to" type="date" className="field" /></label>
      </div>
    </form>
    {error && <p role="alert" className="text-berry">{error}</p>}
    {!events ? <div className="grid gap-5 lg:grid-cols-2"><p className="sr-only">Loading events…</p>{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-44" />)}</div>
      : !events.length ? <div className="rise rounded-2xl border-2 border-dashed border-ink/25 p-10 text-center"><p className="text-xl font-semibold">No events match. Clear the search to see everything.</p><button type="reset" form="search" className="btn mt-4">Clear search</button></div>
      : <ul className="grid gap-5 lg:grid-cols-2">{events.map((e, i) => <Ticket key={e.id} i={Math.min(i, 8)} e={e} admin={admin} run={run} edit={() => { setForm(e); scrollTo({ top: 0, behavior: "smooth" }); }} />)}</ul>}
  </section>;
}
