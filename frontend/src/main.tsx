import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { api, money, when, type Booking } from "./api.ts";
import { canCancel } from "./rules.ts";
import Auth from "./Auth.tsx";
import Events from "./Events.tsx";
import "./index.css";

function Bookings({ run, version }: { run: (j: () => Promise<unknown>, d: string) => void; version: number }) {
  const [list, setList] = useState<Booking[] | null>(null), [error, setError] = useState("");
  useEffect(() => { api<Booking[]>("/bookings/me").then(setList, (e) => setError(e.message)); }, [version]);
  return <section className="space-y-4"><h1 className="text-4xl font-extrabold">My bookings</h1>
    {error && <p role="alert">{error}</p>}
    {list?.length === 0 && <p>No bookings yet. <a href="#" className="link">Find an event</a></p>}
    <ul className="space-y-3">{list?.map((b) => <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4">
      <div><h2 className="text-xl font-bold">{b.eventName}</h2><p>{b.venue}, {when(b.startsAt)}</p>
        <p>{b.tickets} tickets, {money(b.totalPrice)}, booked {when(b.bookedAt)}</p></div>
      <div className="flex items-center gap-4"><span className="capitalize">{b.status}</span>
        {canCancel(b) && <button className="btn" onClick={() => run(() => api(`/bookings/${b.id}/cancel`, "POST"), "Booking cancelled")}>Cancel</button>}</div>
    </li>)}</ul></section>;
}

function App() {
  const [role, setRole] = useState(localStorage.getItem("role")), [page, setPage] = useState(location.hash);
  const [note, setNote] = useState(""), [version, setVersion] = useState(0);
  useEffect(() => { const f = () => setPage(location.hash); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  /** Runs an action, reports the outcome and refreshes lists. */
  const run = async (job: () => Promise<unknown>, done: string) => {
    try { await job(); setNote(done); } catch (e) { setNote((e as Error).message); }
    setVersion((v) => v + 1);
  };
  return <>
    <header className="bg-ink text-white"><nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-6 px-4 py-4">
      <a href="#" className="mr-auto text-2xl font-extrabold">Stub</a>
      {role && <><a href="#" className="link">Events</a><a href="#bookings" className="link">My bookings</a>
        <button className="link" onClick={() => { localStorage.clear(); setRole(null); setNote(""); }}>Log out</button></>}
    </nav></header>
    <main className="mx-auto max-w-6xl px-4 py-8">
      {!role ? <Auth onLogin={setRole} /> : page === "#bookings" ? <Bookings run={run} version={version} /> : <Events admin={role === "admin"} run={run} version={version} />}
    </main>
    <p role="status" className={note ? "fixed inset-x-4 bottom-4 mx-auto max-w-md rounded-md bg-ink p-3 text-center text-white" : "sr-only"} onClick={() => setNote("")}>{note}</p>
  </>;
}
createRoot(document.getElementById("root")!).render(<App />);
