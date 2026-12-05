import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { AUTH_STATES } from '../auth/authState.js'
import { getPostLoginDestination } from '../auth/routeAccess.js'

const initialForm = { name: '', email: '', password: '', confirmPassword: '' }

function getAuthErrorMessage(error) {
  const messages = {
    'auth/email-already-in-use': 'An account already uses this email address. Try logging in.',
    'auth/invalid-credential': 'The email or password is incorrect.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/network-request-failed': 'Could not reach Firebase. Check that the emulator is running and try again.',
    'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
    'auth/weak-password': 'Choose a stronger password.',
  }
  return messages[error.code] || `Firebase authentication failed: ${error.message}`
}

function validateForm(form, mode) {
  const errors = {}
  const email = form.email.trim()

  if (mode === 'reset') {
    if (!email) errors.email = 'Enter your AIUB student email.'
    else if (!/^[^\s@]+@student\.aiub\.edu$/i.test(email)) {
      errors.email = 'Use your institutional @student.aiub.edu email address.'
    }
    return errors
  }

  if (mode === 'register' && form.name.trim().length < 2) {
    errors.name = 'Enter your full name.'
  } else if (mode === 'register' && form.name.trim().length > 80) {
    errors.name = 'Use 80 characters or fewer for your name.'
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

function AuthField({
  id,
  label,
  value,
  onChange,
  error,
  type = 'text',
  placeholder,
  autoComplete,
  maxLength,
  suffix,
}) {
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
          maxLength={maxLength}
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
  const location = useLocation()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('success')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isVerificationActionBusy, setIsVerificationActionBusy] = useState(false)
  const {
    authError,
    authState,
    isFirebaseConfigured,
    isLoading,
    isVerifiedStudent,
    firebaseConfigError,
    register,
    signIn,
    resendVerificationEmail,
    recheckEmailVerification,
    signOut,
    sendPasswordReset,
  } = useFirebaseAuth()
  const isRegister = mode === 'register'
  const isReset = mode === 'reset'

  function updateField(event) {
    const { name, value } = event.target
    const key = name.replace(`${mode}-`, '')
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
    setNotice('')
    setNoticeType('success')
  }

  function switchMode(nextMode) {
    setMode(nextMode)
    setErrors({})
    setNotice('')
    setNoticeType('success')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validateForm(form, mode)
    setErrors(nextErrors)
    setNotice('')

    if (Object.keys(nextErrors).length > 0) return

    if (firebaseConfigError) {
      setNotice(firebaseConfigError)
      setNoticeType('error')
      return
    }

    if (!isFirebaseConfigured) {
      setNotice(
        isRegister
          ? 'Your details look good. Account creation is a frontend preview and nothing has been sent or saved.'
          : 'Your details look good. Sign-in is a frontend preview and no account service is connected.',
      )
      return
    }

    setIsSubmitting(true)
    try {
      if (isReset) {
        await sendPasswordReset(form.email.trim())
        setNotice('Password reset instructions have been sent to your AIUB email.')
        setNoticeType('info')
      } else if (isRegister) {
        await register(form.email.trim(), form.password, form.name.trim())
        setNotice('Account created. Check your AIUB email to verify it. Your profile will be set up after verification.')
      } else {
        const nextAuthState = await signIn(form.email.trim(), form.password)
        if (nextAuthState === AUTH_STATES.VERIFICATION_REQUIRED) {
          setNotice('Your email is not verified yet. Student access is locked until you verify it.')
          setNoticeType('info')
        } else if (nextAuthState === AUTH_STATES.VERIFIED_STUDENT) {
          navigate(getPostLoginDestination(location.state?.from), { replace: true })
        } else {
          setNotice('Use a verified @student.aiub.edu account to access student features.')
          setNoticeType('error')
        }
      }
    } catch (error) {
      setNotice(getAuthErrorMessage(error))
      setNoticeType('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResendVerificationEmail() {
    setIsVerificationActionBusy(true)
    setNotice('')
    try {
      await resendVerificationEmail()
      setNotice('Verification email sent. Check your inbox and spam folder.')
      setNoticeType('success')
    } catch (error) {
      setNotice(getAuthErrorMessage(error))
      setNoticeType('error')
    } finally {
      setIsVerificationActionBusy(false)
    }
  }

  async function handleRecheckVerification() {
    setIsVerificationActionBusy(true)
    setNotice('')
    try {
      const nextAuthState = await recheckEmailVerification()
      if (nextAuthState === AUTH_STATES.VERIFIED_STUDENT) {
        setNotice('Your email is verified. Verified student access is now enabled.')
        setNoticeType('success')
      } else if (nextAuthState === AUTH_STATES.INELIGIBLE_ACCOUNT) {
        setNotice('This account does not use an AIUB student email address.')
        setNoticeType('error')
      } else {
        setNotice('Verification is not confirmed yet. Open the email link, then recheck.')
        setNoticeType('info')
      }
    } catch (error) {
      setNotice(getAuthErrorMessage(error))
      setNoticeType('error')
    } finally {
      setIsVerificationActionBusy(false)
    }
  }

  async function handleSignOut() {
    setIsVerificationActionBusy(true)
    setNotice('')
    try {
      await signOut()
    } catch (error) {
      setNotice(getAuthErrorMessage(error))
      setNoticeType('error')
    } finally {
      setIsVerificationActionBusy(false)
    }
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
  const displayedNotice = authError || notice
  const displayedNoticeType = authError ? 'error' : noticeType
  const isFirebaseAccountActive = isFirebaseConfigured && authState !== AUTH_STATES.SIGNED_OUT

  if (!isLoading && isVerifiedStudent) {
    return <Navigate to={getPostLoginDestination(location.state?.from)} replace />
  }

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
            {isLoading ? (
              <>
                <h2>Checking your account</h2>
                <p className="auth-subtitle" role="status">Please wait while we confirm your sign-in status.</p>
              </>
            ) : isFirebaseAccountActive ? (
              <div className="auth-verification-panel">
                <h2>
                  {authState === AUTH_STATES.VERIFICATION_REQUIRED
                    ? 'Verify your AIUB email'
                    : authState === AUTH_STATES.VERIFIED_STUDENT
                      ? 'You are verified'
                      : 'AIUB student email required'}
                </h2>
                <p className="auth-subtitle">
                  {authState === AUTH_STATES.VERIFICATION_REQUIRED
                    ? 'Your account is signed in, but student access stays locked until you verify your email. Check your inbox and spam folder.'
                    : authState === AUTH_STATES.VERIFIED_STUDENT
                      ? 'Your student access is enabled. Complete your profile to start using CampusConnect.'
                      : 'This account cannot access student features. Sign out and use your @student.aiub.edu account.'}
                </p>
                {displayedNotice && (
                  <p
                    className={`auth-form-notice${displayedNoticeType === 'error'
                      ? ' auth-form-notice--error'
                      : displayedNoticeType === 'info'
                        ? ' auth-form-notice--info'
                        : ''}`}
                    role={displayedNoticeType === 'error' ? 'alert' : 'status'}
                  >
                    <Icon name={displayedNoticeType === 'error' ? 'close' : 'check'} size={16} />{displayedNotice}
                  </p>
                )}
                {authState === AUTH_STATES.VERIFICATION_REQUIRED && (
                  <div className="auth-verification-actions">
                    <button
                      className="button button--primary auth-verification-button"
                      type="button"
                      onClick={handleResendVerificationEmail}
                      disabled={isVerificationActionBusy}
                    >
                      Resend Verification Email
                    </button>
                    <button
                      className="button button--outline auth-verification-button"
                      type="button"
                      onClick={handleRecheckVerification}
                      disabled={isVerificationActionBusy}
                    >
                      I've Verified — Recheck
                    </button>
                  </div>
                )}
                {authState !== AUTH_STATES.VERIFICATION_REQUIRED && authState !== AUTH_STATES.LOADING && (
                  <Link className="button button--outline auth-verification-button" to="/">
                    Back to CampusConnect
                  </Link>
                )}
                <button
                  className="auth-verification-switch"
                  type="button"
                  onClick={handleSignOut}
                  disabled={isVerificationActionBusy}
                >
                  Sign out and use another account
                </button>
              </div>
            ) : (
              <>
                <h2>{isReset ? 'Reset your password' : isRegister ? 'Join your community' : 'Welcome back'}</h2>
                <p className="auth-subtitle">
                  {isReset
                    ? 'Enter your AIUB email and we will send you a password reset link.'
                    : isRegister
                      ? 'Create a student profile to start sharing skills.'
                      : 'Log in to continue learning with your campus.'}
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
                      maxLength={80}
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
                  {!isReset && <AuthField
                    id={`${mode}-password`}
                    label="Password"
                    value={form.password}
                    onChange={updateField}
                    error={errors.password}
                    type="password"
                    placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    suffix={passwordSuffix(showPassword, () => setShowPassword((visible) => !visible))}
                  />}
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
                  {displayedNotice && (
                    <p
                      className={`auth-form-notice${displayedNoticeType === 'error'
                        ? ' auth-form-notice--error'
                        : displayedNoticeType === 'info'
                          ? ' auth-form-notice--info'
                          : ''}`}
                      role={displayedNoticeType === 'error' ? 'alert' : 'status'}
                    >
                      <Icon name={displayedNoticeType === 'error' ? 'close' : 'check'} size={16} />{displayedNotice}
                    </p>
                  )}
                  {isRegister && (
                    <p className="auth-consent">
                      By creating an account, you agree to our <Link to="/terms">Terms</Link> and acknowledge our <Link to="/privacy">Privacy notice</Link>.
                    </p>
                  )}
                  <button className="button button--primary auth-submit" type="submit" disabled={isSubmitting}>
                    {isReset ? 'Send reset link' : isRegister ? 'Create student account' : 'Log in'} <Icon name="arrow" size={17} />
                  </button>
                  {!isRegister && !isReset && (
                    <button
                      className="auth-verification-switch"
                      type="button"
                      onClick={() => switchMode('reset')}
                    >
                      Forgot your password?
                    </button>
                  )}
                  {isReset && (
                    <button className="auth-verification-switch" type="button" onClick={() => switchMode('login')}>
                      Back to log in
                    </button>
                  )}
                </form>
                {!isReset && (
                  <p className="auth-switch">
                    {isRegister ? 'Already part of CampusConnect?' : 'New to CampusConnect?'}
                    <button type="button" onClick={() => switchMode(isRegister ? 'login' : 'register')}>
                      {isRegister ? 'Log in' : 'Create an account'}
                    </button>
                  </p>
                )}
              </>
            )}
          </div>
        </div>
        <span className="auth-footer-copy">© {new Date().getFullYear()} CampusConnect · Give Help. Get Help. Grow Together.</span>
      </section>
    </main>
  )
}
