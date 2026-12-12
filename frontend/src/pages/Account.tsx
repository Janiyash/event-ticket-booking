import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Avatar } from '../components/Avatar'
import { Field } from '../components/Field'
import { PageHeader } from '../components/PageHeader'
import { useAuth } from '../context/auth'
import { api, ApiError } from '../services/api'
import { usePageTitle } from '../utils/title'

const input = 'w-full rounded-lg border border-line bg-surface px-3 py-2'
const card = 'rounded-xl border border-line bg-surface p-6 space-y-4'

const profile = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().email('Enter a valid email address'),
  currentPassword: z.string().optional(),
})
const password = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().min(8, 'Use at least 8 characters'),
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, {
    path: ['confirm'],
    message: 'Passwords do not match',
  })

type Status = { ok: boolean; text: string } | null
const Message = ({ status }: { status: Status }) =>
  status && (
    <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'text-ink' : 'text-brick'}>
      {status.text}
    </p>
  )
const failed = (e: unknown): Status => ({
  ok: false,
  text: e instanceof ApiError ? e.message : 'Something went wrong. Try again.',
})

function ProfileForm() {
  const { user, updateUser } = useAuth(),
    [status, setStatus] = useState<Status>(null),
    {
      register,
      handleSubmit,
      watch,
      reset,
      formState: { errors, isSubmitting },
    } = useForm({
      resolver: zodResolver(profile),
      defaultValues: { name: user!.name, email: user!.email, currentPassword: '' },
    }),
    emailChanged = watch('email').trim().toLowerCase() !== user!.email.toLowerCase()

  const save = handleSubmit(async ({ name, email, currentPassword }) => {
    setStatus(null)
    try {
      const { data } = await api.updateProfile({
        name,
        email,
        ...(emailChanged ? { currentPassword } : {}),
      })
      updateUser(data)
      reset({ name: data.name, email: data.email, currentPassword: '' })
      setStatus({ ok: true, text: 'Profile saved' })
    } catch (e) {
      setStatus(failed(e))
    }
  })

  return (
    <form onSubmit={save} noValidate className={card} aria-label="Profile">
      <h2 className="heading-3">Profile</h2>
      <Field label="Full name" error={errors.name?.message}>
        {(id) => <input id={id} className={input} autoComplete="name" {...register('name')} />}
      </Field>
      <Field label="Email" error={errors.email?.message}>
        {(id) => (
          <input id={id} type="email" className={input} autoComplete="email" {...register('email')} />
        )}
      </Field>
      {emailChanged && (
        <Field label="Password to confirm the email change">
          {(id) => (
            <input
              id={id}
              type="password"
              className={input}
              autoComplete="current-password"
              {...register('currentPassword')}
            />
          )}
        </Field>
      )}
      <Message status={status} />
      <button className="btn btn-primary" disabled={isSubmitting}>
        Save profile
      </button>
    </form>
  )
}

function PasswordForm() {
  const [status, setStatus] = useState<Status>(null),
    {
      register,
      handleSubmit,
      reset,
      formState: { errors, isSubmitting },
    } = useForm({
      resolver: zodResolver(password),
      defaultValues: { currentPassword: '', newPassword: '', confirm: '' },
    })

  const save = handleSubmit(async ({ currentPassword, newPassword }) => {
    setStatus(null)
    try {
      await api.changePassword({ currentPassword, newPassword })
      reset()
      setStatus({ ok: true, text: 'Password changed' })
    } catch (e) {
      setStatus(failed(e))
    }
  })

  const fields = [
    ['currentPassword', 'Current password', 'current-password'],
    ['newPassword', 'New password', 'new-password'],
    ['confirm', 'Confirm new password', 'new-password'],
  ] as const

  return (
    <form onSubmit={save} noValidate className={card} aria-label="Password">
      <h2 className="heading-3">Password</h2>
      {fields.map(([key, label, auto]) => (
        <Field key={key} label={label} error={errors[key]?.message}>
          {(id) => (
            <input id={id} type="password" className={input} autoComplete={auto} {...register(key)} />
          )}
        </Field>
      ))}
      <Message status={status} />
      <button className="btn btn-primary" disabled={isSubmitting}>
        Change password
      </button>
    </form>
  )
}

export default function Account() {
  const { user } = useAuth()
  usePageTitle('Account settings')
  if (!user) return null
  return (
    <>
      <PageHeader title="Account settings" intro="Manage your name, email and password." />
      <div className="mx-auto max-w-3xl px-4 py-10 space-y-6">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} large />
          <div className="min-w-0">
            <p className="heading-3 truncate">{user.name}</p>
            <p className="text-ink-2 truncate">{user.email}</p>
          </div>
        </div>
        <ProfileForm />
        <PasswordForm />
      </div>
    </>
  )
}
