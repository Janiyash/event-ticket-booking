export type Event = { id: number; code: string; name: string; venue: string; category: string; startsAt: string; price: number; seats: number };
export type Booking = { id: number; eventName: string; venue: string; startsAt: string; tickets: number; totalPrice: number; bookedAt: string; status: string };

export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api${path}`, { method, body: body ? JSON.stringify(body) : undefined,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) } });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && token) { localStorage.clear(); location.reload(); }
  if (!res.ok) throw new Error(data?.error ?? "Could not reach the server. Try again.");
  return data as T;
}
export const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n);
export const when = (s: string) => new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
