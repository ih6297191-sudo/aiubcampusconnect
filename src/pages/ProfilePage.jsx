import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import ProfileView from '../components/ProfileView.jsx'
import { PageHeading, SectionCard } from '../components/UI.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { getPostLoginDestination } from '../auth/routeAccess.js'
import {
  createInitialUserProfile,
  getProfileFormValues,
  profileFormToData,
  validateProfileData,
} from '../firebase/profileSchema.js'
import { deleteMyProfileData, getMyProfile, saveMyProfile } from '../firebase/profileService.js'

function getProfileErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied access. Confirm your AIUB email is verified and try again.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
    || error?.code === 'network-request-failed') {
    return 'Could not reach Firestore. Check your connection and try again.'
  }
  return error?.message || 'Something went wrong while loading your profile.'
}

function ProfileField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  multiline = false,
  maxLength,
  required = false,
  type = 'text',
}) {
  const Field = multiline ? 'textarea' : 'input'
  return (
    <label className={`profile-edit-field${error ? ' profile-edit-field--error' : ''}${multiline ? ' profile-edit-field--wide' : ''}`}>
      <span>{label}</span>
      <Field
        id={id}
        name={id}
        type={multiline ? undefined : type}
        value={value}
        onChange={onChange}
        maxLength={maxLength}
        required={required}
        rows={multiline ? 4 : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {hint && <small className="profile-edit-hint">{hint}</small>}
      {error && <small className="profile-edit-error" id={`${id}-error`} role="alert">{error}</small>}
    </label>
  )
}

function ProfileLoading() {
  return (
    <div className="page-wrap content-width" role="status" aria-label="Loading your student profile">
      <div className="profile-skeleton">
        <span />
        <div><i /><i /><i /></div>
      </div>
      <div className="profile-skeleton profile-skeleton--card"><i /><i /><i /></div>
    </div>
  )
}

export default function ProfilePage() {
  const { user, changePassword, deleteAccount, signOut } = useFirebaseAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({
    displayName: '',
    department: '',
    academicYear: '',
    learningGoals: '',
    offeredSkills: '',
    published: false,
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [isNew, setIsNew] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveNotice, setSaveNotice] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [securityError, setSecurityError] = useState('')
  const [securityNotice, setSecurityNotice] = useState('')
  const [isSecurityBusy, setIsSecurityBusy] = useState(false)

  const loadProfile = useCallback(async (isCurrent = () => true) => {
    setIsLoading(true)
    setLoadError('')
    try {
      if (!user) throw new Error('Sign in with a verified AIUB student account to load your profile.')
      const loadedProfile = await getMyProfile(user)
      const profileValues = loadedProfile || {
        ...createInitialUserProfile(user),
        email: user.email,
      }
      if (isCurrent()) {
        setProfile(profileValues)
        setForm(getProfileFormValues(profileValues))
        setIsNew(!loadedProfile)
      }
    } catch (error) {
      if (isCurrent()) setLoadError(getProfileErrorMessage(error))
    } finally {
      if (isCurrent()) setIsLoading(false)
    }
  }, [user])

  useEffect(() => {
    let isCurrent = true
    Promise.resolve().then(() => loadProfile(() => isCurrent))
    return () => {
      isCurrent = false
    }
  }, [loadProfile])

  function handleChange(event) {
    const { name, value, checked, type } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setFieldErrors((current) => ({ ...current, [name]: '' }))
    setSaveError('')
    setSaveNotice('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const profileData = profileFormToData(form)
    const nextErrors = validateProfileData(profileData)
    setFieldErrors(nextErrors)
    setSaveError('')
    setSaveNotice('')

    if (Object.keys(nextErrors).length > 0) return
    if (!user) {
      setSaveError('Sign in with a verified AIUB student account before saving.')
      return
    }

    setIsSaving(true)
    try {
      const savedProfile = await saveMyProfile(user, profileData)
      setProfile(savedProfile)
      setForm(getProfileFormValues(savedProfile))
      setIsNew(false)
      setSaveNotice('Your profile has been saved.')
      const destination = location.state?.from
      if (destination?.pathname && destination.pathname !== '/profile') {
        navigate(getPostLoginDestination(destination), { replace: true })
      }
    } catch (error) {
      setSaveError(getProfileErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault()
    setSecurityError('')
    setSecurityNotice('')
    setIsSecurityBusy(true)
    try {
      await changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setSecurityNotice('Your password was changed.')
    } catch (error) {
      setSecurityError(error?.message || 'Could not change your password.')
    } finally {
      setIsSecurityBusy(false)
    }
  }

  async function handleDeleteAccount() {
    if (!window.confirm('Delete your CampusConnect account? This cannot be undone.')) return
    const password = window.prompt('Enter your password to confirm account deletion:')
    if (!password) return
    setSecurityError('')
    setSecurityNotice('')
    setIsSecurityBusy(true)
    try {
      await deleteMyProfileData(user)
      await deleteAccount(password)
      await signOut()
      navigate('/', { replace: true })
    } catch (error) {
      setSecurityError(error?.message || 'Could not delete your account.')
      setIsSecurityBusy(false)
    }
  }

  if (isLoading) return <ProfileLoading />

  if (loadError || !profile) {
    return (
      <div className="page-wrap content-width">
        <PageHeading
          eyebrow="STUDENT PROFILE"
          title="Your profile"
          description="Your private profile is available only to your verified account."
        />
        <SectionCard title="We couldn't load your profile">
          <p className="profile-page-error" role="alert">
            {loadError || 'Your profile is not available yet.'}
          </p>
          <button className="button button--outline" type="button" onClick={() => loadProfile()}>
            Try again
          </button>
        </SectionCard>
      </div>
    )
  }

  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow={isNew ? 'PROFILE SETUP' : 'WELCOME TO CAMPUSCONNECT'}
        title={isNew ? 'Set up your profile' : `Welcome, ${profile.displayName || 'Student'}`}
        description={isNew
          ? 'Add a few details so you can join your campus learning community.'
          : 'Keep your profile, learning goals, and the skills you can share up to date.'}
        actions={<Link className="button button--outline" to="/explore"><Icon name="search" size={16} /> Explore helpers</Link>}
      />

      <ProfileView profile={profile} isSaved={!isNew} />

      <SectionCard title={isNew ? 'Profile details' : 'Edit profile'}>
        <p className="profile-edit-intro">
          Your email address is verified by AIUB and cannot be changed here.
        </p>
        <form className="profile-edit-form" noValidate onSubmit={handleSubmit}>
          <div className="profile-edit-grid">
            <ProfileField
              id="displayName"
              label="Display name"
              value={form.displayName}
              onChange={handleChange}
              error={fieldErrors.displayName}
              maxLength={80}
              required
            />
            <ProfileField
              id="department"
              label="Department"
              value={form.department}
              onChange={handleChange}
              error={fieldErrors.department}
              maxLength={120}
            />
            <ProfileField
              id="academicYear"
              label="Semester"
              value={form.academicYear}
              onChange={handleChange}
              error={fieldErrors.academicYear}
              maxLength={40}
            />
            <ProfileField
              id="learningGoals"
              label="Learning goals"
              value={form.learningGoals}
              onChange={handleChange}
              error={fieldErrors.learningGoals}
              hint="Add one goal per line, up to 20. Each item must be 1–120 characters."
              multiline
            />
            <ProfileField
              id="offeredSkills"
              label="Skills you can offer"
              value={form.offeredSkills}
              onChange={handleChange}
              error={fieldErrors.offeredSkills}
              hint="Add one skill per line, up to 20. Each item must be 1–120 characters."
              multiline
            />
          </div>
          <label className="profile-publish-toggle">
            <input
              type="checkbox"
              name="published"
              checked={form.published}
              onChange={handleChange}
            />
            <span>Show my profile in Explore</span>
          </label>

          {saveError && <p className="profile-form-notice profile-form-notice--error" role="alert">{saveError}</p>}
          {saveNotice && <p className="profile-form-notice" role="status">{saveNotice}</p>}
          <div className="profile-edit-actions">
            <button className="button button--primary" type="submit" disabled={isSaving}>
              {isSaving ? 'Saving profile...' : isNew ? 'Create profile' : 'Save profile'}
            </button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title="Account security">
        <form className="profile-edit-form" noValidate onSubmit={handlePasswordChange}>
          <div className="profile-edit-grid">
            <ProfileField
              id="currentPassword"
              label="Current password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              type="password"
              maxLength={128}
              required
            />
            <ProfileField
              id="newPassword"
              label="New password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              type="password"
              hint="Use at least 8 characters."
              maxLength={128}
              required
            />
          </div>
          {securityError && <p className="profile-form-notice profile-form-notice--error" role="alert">{securityError}</p>}
          {securityNotice && <p className="profile-form-notice" role="status">{securityNotice}</p>}
          <div className="profile-edit-actions">
            <button className="button button--outline" type="submit" disabled={isSecurityBusy}>
              {isSecurityBusy ? 'Updating...' : 'Change password'}
            </button>
            <button
              className="button button--outline button--small"
              type="button"
              onClick={handleDeleteAccount}
              disabled={isSecurityBusy}
            >
              Delete account
            </button>
          </div>
        </form>
      </SectionCard>
    </div>
  )
}
