import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message)
  }
}
export const wrap =
  (fn: (req: any, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next)
  }
export const parse = <T>(s: z.ZodType<T>, b: unknown): T => {
  const r = s.safeParse(b)
  if (!r.success) {
    const f: Record<string, string> = {}
    r.error.issues.forEach((i) => {
      f[String(i.path[0] ?? 'body')] ??= i.message
    })
    throw new HttpError(400, Object.values(f)[0] ?? 'Invalid request', f)
  }
  return r.data
}
export const uuid = (v: unknown) => {
  if (!z.string().uuid().safeParse(v).success) throw new HttpError(404, 'Not found')
  return v as string
}
