import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'

const initialForm = { name: '', email: '', password: '', confirmPassword: '' }

function validateForm(form, mode) {
  const errors = {}
  const email = form.email.trim()

  if (mode === 'register' && form.name.trim().length < 2) {
    errors.name = 'Enter your full name.'
  }
  if (!email) {
    errors.email = 'Enter your AIUB student email.'
  } else if (!/^[^\s@]+@student\.aiub\.edu$/i.test(email)) {
    errors.email = 'Use your institutional @student.aiub.edu email address.'
  }
  if (!form.password) {
    errors.password = 'Enter your password.'
  } else if (form.password.length < 8) {
    errors.password = 'Use at least 8 characters.'
  }
  if (mode === 'register' && form.confirmPassword !== form.password) {
    errors.confirmPassword = 'Your passwords do not match.'
  }
  if (mode === 'register' && !form.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.'
  }
  return errors
}

function AuthField({ id, label, value, onChange, error, type = 'text', placeholder, autoComplete, suffix }) {
  const inputType = suffix?.visible ? 'text' : type
  return (
    <div className={`auth-field${error ? ' auth-field--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="auth-field__control">
        <input
          id={id}
          name={id}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          required
        />
        {suffix?.button}
      </div>
      {error && <span className="auth-field__error" id={`${id}-error`} role="alert">{error}</span>}
    </div>
  )
}

function Brand() {
  return (
    <Link className="brand auth-brand" to="/" aria-label="CampusConnect home">
      <span className="brand__mark"><Icon name="cap" size={21} /></span>
      <span className="brand__name">Campus<span>Connect</span></span>
    </Link>
  )
}

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [notice, setNotice] = useState('')
  const isRegister = mode === 'register'

  function updateField(event) {
    const { name, value } = event.target
    const key = name.replace(`${mode}-`, '')
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
    setNotice('')
  }

  function switchMode(nextMode) {
    setMode(nextMode)
    setErrors({})
    setNotice('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validateForm(form, mode)
    setErrors(nextErrors)
    setNotice('')

    if (Object.keys(nextErrors).length > 0) return

    setNotice(
      isRegister
        ? 'Your details look good. Account creation is a frontend preview and nothing has been sent or saved.'
        : 'Your details look good. Sign-in is a frontend preview and no account service is connected.',
    )
  }

  const passwordSuffix = (visible, toggle) => ({
    visible,
    button: (
      <button
        className="password-toggle"
        type="button"
        aria-label={visible ? 'Hide password' : 'Show password'}
        onClick={toggle}
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} size={18} />
      </button>
    ),
  })

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="auth-story__top">
          <Brand />
          <Link className="auth-home-link" to="/">Back to home <Icon name="arrowUpRight" size={15} /></Link>
        </div>
        <div className="auth-story__content">
          <span className="auth-story__eyebrow"><Icon name="sparkles" size={15} /> YOUR CAMPUS, CLOSER</span>
          <h1>Good things happen when we <span>learn together.</span></h1>
          <p>Find your people, share what you know, and make the most of what your campus has to offer.</p>
          <div className="auth-story__proof">
            <div className="auth-story__avatars" aria-hidden="true"><span>M</span><span>R</span><span>T</span><span>+</span></div>
            <span>Built for the AIUB student community</span>
          </div>
        </div>
        <div className="auth-story__quote">
          <Icon name="quote" size={20} />
          <p>“A little help from a classmate can change your whole semester.”</p>
          <span>THE CAMPUSCONNECT PHILOSOPHY</span>
        </div>
        <div className="auth-story__decor auth-story__decor--one" />
        <div className="auth-story__decor auth-story__decor--two" />
      </section>

      <section className="auth-main" aria-label={isRegister ? 'Create a CampusConnect account' : 'Log in to CampusConnect'}>
        <div className="auth-card">
          <div className={`auth-form-panel auth-form-panel--${mode}`} key={mode}>
            <span className="auth-icon"><Icon name={isRegister ? 'users' : 'lock'} size={21} /></span>
            <h2>{isRegister ? 'Join your community' : 'Welcome back'}</h2>
            <p className="auth-subtitle">
              {isRegister ? 'Create a student profile to start sharing skills.' : 'Log in to continue learning with your campus.'}
            </p>
            <form className="auth-form" noValidate onSubmit={handleSubmit}>
              {isRegister && (
                <AuthField
                  id="register-name"
                  label="Full name"
                  value={form.name}
                  onChange={updateField}
                  error={errors.name}
                  placeholder="Your name as a student"
                  autoComplete="name"
                />
              )}
              <AuthField
                id={`${mode}-email`}
                label="AIUB student email"
                value={form.email}
                onChange={updateField}
                error={errors.email}
                type="email"
                placeholder="you@student.aiub.edu"
                autoComplete="email"
              />
              <AuthField
                id={`${mode}-password`}
                label="Password"
                value={form.password}
                onChange={updateField}
                error={errors.password}
                type="password"
                placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                suffix={passwordSuffix(showPassword, () => setShowPassword((visible) => !visible))}
              />
              {isRegister && (
                <AuthField
                  id="register-confirmPassword"
                  label="Confirm password"
                  value={form.confirmPassword}
                  onChange={updateField}
                  error={errors.confirmPassword}
                  type="password"
                  placeholder="Enter your password again"
                  autoComplete="new-password"
                  suffix={passwordSuffix(showConfirmPassword, () => setShowConfirmPassword((visible) => !visible))}
                />
              )}
              {notice && <p className="auth-form-notice" role="status"><Icon name="check" size={16} />{notice}</p>}
              <button className="button button--primary auth-submit" type="submit">
                {isRegister ? 'Create student account' : 'Log in'} <Icon name="arrow" size={17} />
              </button>
            </form>
            <p className="auth-switch">
              {isRegister ? 'Already part of CampusConnect?' : 'New to CampusConnect?'}
              <button type="button" onClick={() => switchMode(isRegister ? 'login' : 'register')}>
                {isRegister ? 'Log in' : 'Create an account'}
              </button>
            </p>
          </div>
        </div>
        <span className="auth-footer-copy">© {new Date().getFullYear()} CampusConnect · Give Help. Get Help. Grow Together.</span>
      </section>
    </main>
  )
}
