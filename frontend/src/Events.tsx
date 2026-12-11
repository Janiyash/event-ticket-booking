import { useEffect, useState, type FormEvent } from "react";
import { api, money, when, type Event } from "./api.ts";
import { bookingBlock } from "./rules.ts";

type Run = (job: () => Promise<unknown>, done: string) => void;
const CATEGORIES = ["concert", "conference", "sports", "theatre"];
const localInput = (iso: string) => { const d = new Date(iso); return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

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
    <label>{label}<input name={name} type={type} required min={0} step={name === "price" ? "0.01" : 1} defaultValue={value as string} className="field" /></label>;
  return <form onSubmit={submit} className="grid gap-3 rounded-xl bg-white p-5 sm:grid-cols-2">
    {input("code", "Event code")}{input("name", "Name")}{input("venue", "Venue")}
    <label>Category<Category value={event.category} /></label>
    {input("startsAt", "Date and time", "datetime-local", event.startsAt && localInput(event.startsAt))}
    {input("price", "Ticket price (₹)", "number")}{input("seats", "Seats available", "number")}
    <div className="flex items-end gap-4"><button className="btn">Save event</button><button type="button" className="link" onClick={close}>Close</button></div>
  </form>;
}

function Ticket({ e, admin, run, edit }: { e: Event; admin: boolean; run: Run; edit: () => void }) {
  const [qty, setQty] = useState(1), [extra, setExtra] = useState(10), [confirm, setConfirm] = useState(false);
  const block = bookingBlock(e), date = new Date(e.startsAt);
  return <li className="flex overflow-hidden rounded-xl bg-white">
    <div className="stub flex w-24 shrink-0 flex-col items-center justify-center">
      <span className="text-4xl font-extrabold">{date.getDate()}</span>
      <span className="font-semibold">{date.toLocaleString("en-IN", { month: "short", year: "numeric" })}</span>
    </div>
    <div className="min-w-0 flex-1 p-4">
      <h2 className="text-2xl font-bold break-words">{e.name}</h2>
      <p>{e.venue}, {when(e.startsAt)}</p>
      <p className="text-slate-600 capitalize">{e.category}, code {e.code}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <strong className="text-xl">{money(e.price)}</strong>
        <span className={e.seats ? "text-emerald-800" : "text-berry"}>{e.seats} seats left</span>
        <input type="number" aria-label="Number of tickets" min={1} max={e.seats} value={qty} disabled={!!block} onChange={(x) => setQty(+x.target.value)} className="field !w-20" />
        <button className="btn" disabled={!!block} onClick={() => run(() => api(`/events/${e.id}/book`, "POST", { tickets: qty }), `Booked ${qty} for ${e.name}`)}>{block ?? "Book"}</button>
      </div>
      {admin && <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-ink/15 pt-3">
        <input type="number" aria-label="Seats to add" min={1} value={extra} onChange={(x) => setExtra(+x.target.value)} className="field !w-20" />
        <button className="link" onClick={() => run(() => api(`/events/${e.id}/add-seats`, "POST", { seats: extra }), "Seats added")}>Add seats</button>
        <button className="link" onClick={edit}>Edit</button>
        <button className="link text-berry" onBlur={() => setConfirm(false)} onClick={() => confirm ? run(() => api(`/events/${e.id}`, "DELETE"), "Event deleted") : setConfirm(true)}>{confirm ? "Click again to delete" : "Delete"}</button>
      </div>}
    </div>
  </li>;
}

export default function Events({ admin, run, version }: { admin: boolean; run: Run; version: number }) {
  const [events, setEvents] = useState<Event[] | null>(null), [query, setQuery] = useState(""), [form, setForm] = useState<Partial<Event> | null>(null), [error, setError] = useState("");
  useEffect(() => {
    api<Event[]>(`/events/search?${query}`).then((d) => { setEvents(d); setError(""); }, (e) => setError(e.message));
  }, [query, version]);
  function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setQuery(new URLSearchParams(new FormData(e.currentTarget) as never).toString());
  }
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-4xl font-extrabold">Upcoming events</h1>
      {admin && <button className="btn" onClick={() => setForm({})}>Add event</button>}</div>
    {form && <EventForm key={form.id ?? "new"} event={form} run={run} close={() => setForm(null)} />}
    <form onSubmit={search} onReset={() => setQuery("")} className="grid grid-cols-2 items-end gap-3 lg:grid-cols-4">
      <input name="name" placeholder="Event name" aria-label="Event name" className="field" />
      <input name="venue" placeholder="Venue" aria-label="Venue" className="field" />
      <Category any />
      <input name="minPrice" type="number" min={0} placeholder="Min price" aria-label="Minimum price" className="field" />
      <input name="maxPrice" type="number" min={0} placeholder="Max price" aria-label="Maximum price" className="field" />
      <label>From<input name="from" type="date" className="field" /></label>
      <label>To<input name="to" type="date" className="field" /></label>
      <div className="flex items-end gap-4"><button className="btn">Search</button><button type="reset" className="link">Clear</button></div>
    </form>
    {error && <p role="alert" className="text-berry">{error}</p>}
    {!events ? <p>Loading events…</p> : !events.length ? <p>No events match. Clear the search to see everything.</p> :
      <ul className="grid gap-4 lg:grid-cols-2">{events.map((e) => <Ticket key={e.id} e={e} admin={admin} run={run} edit={() => { setForm(e); scrollTo(0, 0); }} />)}</ul>}
  </section>;
}
