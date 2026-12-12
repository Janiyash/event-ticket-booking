import { Warning, MagnifyingGlass } from '@phosphor-icons/react'

/** Skeleton loaders shaped like what is loading. `cards` mirrors event cards, `rows` mirrors list rows. */
export const Loading = ({ rows = 4, kind = 'rows' }: { rows?: number; kind?: 'rows' | 'cards' }) =>
  kind === 'cards' ? (
    <div role="status" aria-label="Loading" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl bg-surface shadow-lift">
          <div className="skeleton h-40 rounded-none" />
          <div className="space-y-2 p-4">
            <div className="skeleton h-6 w-3/4" />
            <div className="skeleton h-4 w-1/2" />
            <div className="skeleton h-8 w-full" />
          </div>
        </div>
      ))}
    </div>
  ) : (
    <div role="status" aria-label="Loading" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-4 rounded-2xl bg-surface p-4 shadow-lift">
          <div className="skeleton h-16 w-16 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-6 w-2/3" />
            <div className="skeleton h-4 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  )

export const ErrorState = ({ message, retry }: { message: string; retry?: () => void }) => (
  <div role="alert" className="flex gap-3 rounded-2xl border border-brick/40 bg-surface p-6">
    <Warning aria-hidden weight="bold" className="size-6 shrink-0 text-brick" />
    <div>
      <p className="body-1">This did not load</p>
      <p className="body-3 text-ink-2">{message}</p>
      {retry && (
        <button className="btn btn-ghost mt-3" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  </div>
)

export const Empty = ({
  title,
  hint,
  action,
}: {
  title: string
  hint: string
  action?: React.ReactNode
}) => (
  <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
    <span className="mx-auto grid size-12 place-items-center rounded-full bg-paper text-ink-2">
      <MagnifyingGlass aria-hidden weight="bold" className="size-6" />
    </span>
    <p className="heading-6 mt-3">{title}</p>
    <p className="body-3 mx-auto mt-1 max-w-[48ch] text-ink-2">{hint}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
)
