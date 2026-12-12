import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'

/** Shown for any address that matches no page. */
export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" intro="That address doesn't match any page on Stubhouse." />
      <div className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-ink-2">The link may be old, or the event may have been removed.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/events" className="btn btn-primary">
            Browse events
          </Link>
          <Link to="/" className="btn btn-ghost">
            Go home
          </Link>
        </div>
      </div>
    </>
  )
}
