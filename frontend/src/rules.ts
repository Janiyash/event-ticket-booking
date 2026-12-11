export const bookingBlock = (e: { seats: number; startsAt: string }, now = new Date()) =>
  new Date(e.startsAt) <= now ? "Already started" : e.seats < 1 ? "Sold out" : null;
export const canCancel = (b: { status: string; startsAt: string }, now = new Date()) =>
  b.status === "confirmed" && new Date(b.startsAt) > now;
