export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function check(ok: unknown, status: number, message: string): asserts ok {
  if (!ok) throw new HttpError(status, message);
}
export const isCount = (n: unknown, min = 1): n is number => Number.isInteger(n) && (n as number) >= min;
