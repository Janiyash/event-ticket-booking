import { useState, type FormEvent } from "react";
import { api } from "./api.ts";

export default function Auth({ onLogin }: { onLogin: (role: string) => void }) {
  const [isNew, setNew] = useState(false), [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (isNew) await api("/auth/register", "POST", body);
      const { token, role } = await api<{ token: string; role: string }>("/auth/login", "POST", body);
      localStorage.setItem("token", token); localStorage.setItem("role", role); onLogin(role);
    } catch (err) { setError((err as Error).message); }
  }
  return (
    <form onSubmit={submit} className="mx-auto mt-12 max-w-sm space-y-4 rounded-xl bg-white p-6">
      <h1 className="text-3xl font-extrabold">{isNew ? "Create your account" : "Welcome back"}</h1>
      <label className="block">Email<input name="email" type="email" required className="field" /></label>
      <label className="block">Password<input name="password" type="password" minLength={8} required className="field" /></label>
      {error && <p role="alert" className="text-berry">{error}</p>}
      <button className="btn w-full">{isNew ? "Register" : "Log in"}</button>
      <button type="button" className="link" onClick={() => { setNew(!isNew); setError(""); }}>{isNew ? "I already have an account" : "Create an account"}</button>
    </form>
  );
}
