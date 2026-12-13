import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/auth'
import { Field } from '../components/Field'

const login = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
})
const reg = login.extend({
  name: z.string().min(2, 'Enter your full name'),
  password: z.string().min(8, 'Use at least 8 characters'),
})

/** Decorative barcode strip for the ticket illustration. */
const Bars = () => (
  <div aria-hidden className="flex h-9 items-stretch gap-[2px]">
    {[3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 3, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 3].map((w, i) => (
      <span key={i} className="bg-ink" style={{ width: w }} />
    ))}
  </div>
)

type Mode = 'login' | 'register'

const COPY: Record<Mode, { headline: string; points: string[] }> = {
  login: {
    headline: 'Welcome back.',
    points: [
      'Your bookings, one tap away',
      'Live seat counts on every event',
      'Cancel any time before the event starts',
    ],
  },
  register: {
    headline: 'Your seat is one account away.',
    points: [
      'Book for your whole group in one go',
      'See every booking and its total price',
      'Free to join, no card needed',
    ],
  },
}

/** Panels swap sides with this curve: slow start, fast middle, soft landing. */
const SLIDE = 'transition-transform duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none'

/**
 * Split screen with ONE persistent stage. Register shows the blue panel on the left and the form on
 * the right; Login mirrors it. Because the same stage stays mounted when the route changes, the two
 * panels slide past each other instead of the page being replaced.
 */
/** Content rides with its panel: it leaves in the direction of travel and the new text catches up. */
const drift = {
  enter: (d: number) => ({ opacity: 0, x: -d * 80 }),
  center: { opacity: 1, x: 0 },
  exit: (d: number) => ({ opacity: 0, x: d * 80 }),
}

function Stage({ mode }: { mode: Mode }) {
  const login = mode === 'login'
  const copy = COPY[mode]
  // +1 = moving right, -1 = moving left. The blue panel goes right when we land on login.
  const blueDir = login ? 1 : -1
  const formDir = -blueDir
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] overflow-x-clip lg:grid-cols-2">
      <aside
        className={`relative z-0 hidden overflow-hidden bg-cobalt p-12 text-white will-change-transform lg:col-start-1 lg:row-start-1 lg:flex lg:flex-col lg:justify-between ${SLIDE} ${
          login ? 'lg:translate-x-full' : 'lg:translate-x-0'
        }`}
      >
        <div aria-hidden className="grid-lines absolute inset-0" />
        <AnimatePresence mode="wait" initial={false} custom={blueDir}>
          <motion.p
            key={mode}
            custom={blueDir}
            variants={drift}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="display relative max-w-[12ch] text-6xl"
          >
            {copy.headline}
          </motion.p>
        </AnimatePresence>
        <motion.div
          aria-hidden
          initial={{ rotate: -10, y: 30, opacity: 0 }}
          animate={{ rotate: login ? 5 : -5, y: 0, opacity: 1 }}
          whileHover={{ rotate: 0, scale: 1.03 }}
          transition={{ type: 'spring', stiffness: 120, damping: 14 }}
          className="relative my-10 w-72 self-start rounded-[var(--radius-stub)] bg-surface text-ink shadow-lift"
        >
          <div className="p-5">
            <p className="display text-3xl">Admit one</p>
            <p className="mt-1 text-sm text-ink-2">Stubhouse</p>
          </div>
          <div className="relative border-t-2 border-dashed border-line">
            <span className="absolute -left-3 -top-3 size-6 rounded-full bg-cobalt" />
            <span className="absolute -right-3 -top-3 size-6 rounded-full bg-cobalt" />
          </div>
          <div className="p-5">
            <Bars />
          </div>
        </motion.div>
        <AnimatePresence mode="wait" initial={false} custom={blueDir}>
          <motion.ul
            key={mode}
            custom={blueDir}
            variants={drift}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: 'easeInOut', delay: 0.04 }}
            className="relative space-y-3"
          >
            {copy.points.map((p) => (
              <li key={p} className="flex items-center gap-3 text-white/90">
                <Check aria-hidden className="size-5 shrink-0 text-flare" />
                {p}
              </li>
            ))}
          </motion.ul>
        </AnimatePresence>
      </aside>
      <section
        className={`flex items-center justify-center relative z-10 px-4 py-12 will-change-transform sm:px-8 lg:col-start-2 lg:row-start-1 ${SLIDE} ${
          login ? 'lg:-translate-x-full' : 'lg:translate-x-0'
        }`}
      >
        <div className="w-full max-w-md">
          <AnimatePresence mode="wait" initial={false} custom={formDir}>
            <motion.div
              key={mode}
              custom={formDir}
              variants={drift}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: 'easeInOut' }}
            >
              {login ? <LoginForm /> : <RegisterForm />}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  )
}

/** Heading, switch-link and the white card that holds a form. */
function FormPanel({
  title,
  sub,
  children,
}: {
  title: string
  sub: ReactNode
  children: ReactNode
}) {
  return (
    <>
      <h1 className="display text-4xl sm:text-5xl">{title}</h1>
      <p className="mt-3 text-ink-2">{sub}</p>
      <div className="mt-8 rounded-[var(--radius-stub)] bg-surface p-6 shadow-lift sm:p-8">
        {children}
      </div>
    </>
  )
}

/** Password input with a show/hide toggle. */
function PasswordInput({
  id,
  invalid,
  auto,
  reg,
}: {
  id: string
  invalid: boolean
  auto: string
  reg: object
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        autoComplete={auto}
        className="field pr-12"
        aria-invalid={invalid}
        {...reg}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        aria-pressed={show}
        className="absolute right-1 top-1 grid size-9 place-items-center rounded-[var(--radius-ctl)] text-ink-2 hover:text-ink"
      >
        {show ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
      </button>
    </div>
  )
}

const ServerError = ({ m }: { m: string }) =>
  m ? (
    <p
      role="alert"
      className="rounded-[var(--radius-ctl)] bg-brick/10 px-3 py-2 text-sm text-brick"
    >
      {m}
    </p>
  ) : null

function LoginForm() {
  const { login: go } = useAuth(),
    nav = useNavigate(),
    loc = useLocation(),
    [err, setErr] = useState('')
  const f = useForm<z.infer<typeof login>>({ resolver: zodResolver(login) })
  const { errors, isSubmitting } = f.formState
  return (
    <FormPanel
      title="Log in"
      sub={
        <>
          New here?{' '}
          <Link className="font-semibold text-cobalt" to="/register">
            Create an account
          </Link>
        </>
      }
    >
      <form
        className="space-y-5"
        noValidate
        onSubmit={f.handleSubmit(async (v) => {
          setErr('')
          try {
            await go(v.email, v.password)
            nav((loc.state as { from?: string })?.from ?? '/events')
          } catch (e) {
            setErr((e as Error).message)
          }
        })}
      >
        <Field label="Email" error={errors.email?.message}>
          {(id, bad) => (
            <input
              id={id}
              type="email"
              autoComplete="email"
              className="field"
              aria-invalid={bad}
              {...f.register('email')}
            />
          )}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(id, bad) => (
            <PasswordInput
              id={id}
              invalid={bad}
              auto="current-password"
              reg={f.register('password')}
            />
          )}
        </Field>
        <ServerError m={err} />
        <button className="btn btn-primary h-12 w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </FormPanel>
  )
}

function RegisterForm() {
  const { register: go } = useAuth(),
    nav = useNavigate(),
    [err, setErr] = useState('')
  const f = useForm<z.infer<typeof reg>>({ resolver: zodResolver(reg) })
  const { errors, isSubmitting } = f.formState
  const pw = f.watch('password') ?? ''
  const long = pw.length >= 8
  return (
    <FormPanel
      title="Create your account"
      sub={
        <>
          Already registered?{' '}
          <Link className="font-semibold text-cobalt" to="/login">
            Log in
          </Link>
        </>
      }
    >
      <form
        className="space-y-5"
        noValidate
        onSubmit={f.handleSubmit(async (v) => {
          setErr('')
          try {
            await go(v.name, v.email, v.password)
            nav('/events')
          } catch (e) {
            setErr((e as Error).message)
          }
        })}
      >
        <Field label="Full name" error={errors.name?.message}>
          {(id, bad) => (
            <input
              id={id}
              autoComplete="name"
              className="field"
              aria-invalid={bad}
              {...f.register('name')}
            />
          )}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(id, bad) => (
            <input
              id={id}
              type="email"
              autoComplete="email"
              className="field"
              aria-invalid={bad}
              {...f.register('email')}
            />
          )}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(id, bad) => (
            <PasswordInput id={id} invalid={bad} auto="new-password" reg={f.register('password')} />
          )}
        </Field>
        <p
          aria-live="polite"
          className={`flex items-center gap-2 text-sm ${long ? 'text-pine' : 'text-ink-2'}`}
        >
          <Check aria-hidden className={`size-4 ${long ? '' : 'opacity-30'}`} />
          At least 8 characters
        </p>
        <ServerError m={err} />
        <button className="btn btn-primary h-12 w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </FormPanel>
  )
}

/** Standalone entry points (used by tests and anywhere a single page is wanted). */
export const Login = () => <Stage mode="login" />
export const Register = () => <Stage mode="register" />

/** Mounted once for both /login and /register so the stage persists and the panels can slide. */
export function AuthLayout() {
  const { pathname } = useLocation()
  return <Stage mode={pathname.startsWith('/register') ? 'register' : 'login'} />
}
