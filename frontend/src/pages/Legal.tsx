import { PageHeader } from '../components/PageHeader'
import { usePageTitle } from '../utils/title'

/** Privacy and terms pages. The legal wording is a marked placeholder until real text is supplied. */
export function Legal({ kind }: { kind: 'privacy' | 'terms' }) {
  const privacy = kind === 'privacy'
  usePageTitle(privacy ? 'Privacy policy' : 'Terms of service')
  return (
    <>
      <PageHeader
        title={privacy ? 'Privacy policy' : 'Terms of service'}
        intro={
          privacy
            ? 'What Stubhouse stores about you and why.'
            : 'The rules for booking and cancelling on Stubhouse.'
        }
      />
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="max-w-[680px] space-y-4">
          {privacy ? (
            <>
              <p className="body-3">
                When you create an account, Stubhouse stores your name, your email address and a
                hashed password. When you book, it stores the event, the number of tickets and the
                total price so that you can see and cancel your bookings.
              </p>
              <p className="body-3 text-ink-2">{'{{full privacy policy text}}'}</p>
            </>
          ) : (
            <>
              <p className="body-3">
                You can book up to 10 tickets per booking while seats remain, and you can cancel a
                booking at any time before the event starts. Cancelled seats go back on sale.
              </p>
              <p className="body-3 text-ink-2">{'{{full terms of service text}}'}</p>
            </>
          )}
        </div>
      </div>
    </>
  )
}
