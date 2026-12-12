import { useState, type FormEvent } from "react";
import { api } from "./api.ts";

export default function Auth({ onLogin }: { onLogin: (role: string) => void }) {
  const [isNew, setNew] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      if (isNew) await api("/auth/register", "POST", body);
      const { token, role } = await api<{ token: string; role: string }>("/auth/login", "POST", body);
      localStorage.setItem("token", token); localStorage.setItem("role", role); onLogin(role);
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <div className="rise mx-auto mt-4 grid max-w-4xl overflow-hidden rounded-3xl bg-white shadow-[0_30px_60px_-30px_#14213d99] md:mt-10 md:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-10 text-white md:block">
        <p className="display text-6xl">Your seat is waiting.</p>
        <p className="mt-4 max-w-xs text-white/75">Browse upcoming concerts, conferences, sports and theatre. Book in a few taps.</p>
        <div aria-hidden className="fan mt-14 h-40">
          {[0, 1, 2].map((i) => <span key={i} style={{ "--i": i } as never} className={"absolute h-28 w-56 rounded-2xl border-2 border-dashed border-ink/30 " + ["bg-berry", "bg-marigold", "bg-white"][i]} />)}
        </div>
      </aside>
      <form onSubmit={submit} className="space-y-4 p-7 sm:p-10">
        <h1 className="display text-5xl">{isNew ? "Create your account" : "Welcome back"}</h1>
        <label className="lbl">Email<input name="email" type="email" required autoComplete="email" className="field" /></label>
        <label className="lbl">Password<input name="password" type="password" minLength={8} required autoComplete={isNew ? "new-password" : "current-password"} className="field" /></label>
        {error && <p role="alert" className="toast rounded-xl bg-berry/10 px-3 py-2 text-berry">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : isNew ? "Register" : "Log in"}</button>
        <button type="button" className="link" onClick={() => { setNew(!isNew); setError(""); }}>{isNew ? "I already have an account" : "Create an account"}</button>
      </form>
    </div>
  );
}
