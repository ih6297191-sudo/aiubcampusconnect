import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Avatar, PageHeading, SectionCard } from '../components/UI.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import {
  getProfileFormValues,
  getProfileInitials,
  profileFormToData,
  validateProfileData,
} from '../firebase/profileSchema.js'

async function getUserProfileRepository() {
  const [{ db }, { createUserProfileRepository }] = await Promise.all([
    import('../firebase/firestore.js'),
    import('../firebase/userProfiles.js'),
  ])
  return createUserProfileRepository(db)
}

function getProfileErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied access. Confirm your AIUB email is verified and try again.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded') {
    return 'Could not reach Firestore. Check your connection or emulator and try again.'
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
}) {
  const Field = multiline ? 'textarea' : 'input'
  return (
    <label className={`profile-edit-field${error ? ' profile-edit-field--error' : ''}${multiline ? ' profile-edit-field--wide' : ''}`}>
      <span>{label}</span>
      <Field
        id={id}
        name={id}
        type={multiline ? undefined : 'text'}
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

export default function ProfilePage() {
  const { user, initializeUserProfile } = useFirebaseAuth()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({
    displayName: '',
    department: '',
    academicYear: '',
    learningGoals: '',
    offeredSkills: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveNotice, setSaveNotice] = useState('')

  const loadProfile = useCallback(async (isCurrent = () => true) => {
    setIsLoading(true)
    setLoadError('')
    try {
      if (!user) throw new Error('Sign in with a verified AIUB student account to load your profile.')
      await initializeUserProfile(user)
      const userProfileRepository = await getUserProfileRepository()
      const loadedProfile = await userProfileRepository.getUserProfile(user)
      if (!loadedProfile) throw new Error('Your profile could not be found. Try loading it again.')
      if (isCurrent()) {
        setProfile(loadedProfile)
        setForm(getProfileFormValues(loadedProfile))
      }
    } catch (error) {
      if (isCurrent()) setLoadError(getProfileErrorMessage(error))
    } finally {
      if (isCurrent()) setIsLoading(false)
    }
  }, [initializeUserProfile, user])

  useEffect(() => {
    let isCurrent = true
    Promise.resolve().then(() => loadProfile(() => isCurrent))
    return () => {
      isCurrent = false
    }
  }, [loadProfile])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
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
      const userProfileRepository = await getUserProfileRepository()
      await userProfileRepository.updateUserProfile(user, profileData)
      const updatedProfile = await userProfileRepository.getUserProfile(user)
      if (!updatedProfile) throw new Error('Your profile was saved but could not be reloaded.')
      setProfile(updatedProfile)
      setForm(getProfileFormValues(updatedProfile))
      setSaveNotice('Your profile has been saved.')
    } catch (error) {
      setSaveError(getProfileErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="page-wrap content-width">
        <p className="profile-page-status" role="status">Loading your private student profile...</p>
      </div>
    )
  }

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
        eyebrow="STUDENT PROFILE"
        title="A little about you"
        description="Keep your learning goals and the skills you can share up to date."
        actions={<Link className="button button--outline" to="/explore"><Icon name="search" size={16} /> Explore helpers</Link>}
      />

      <section className="profile-hero panel">
        <Avatar initials={getProfileInitials(profile.displayName)} tone="blue" size="profile" />
        <div className="profile-hero__identity">
          <span className="profile-kicker"><Icon name="shield" size={14} /> PRIVATE STUDENT PROFILE</span>
          <h2>{profile.displayName}</h2>
          <p>{profile.department || 'Department not added'} <span>·</span> {profile.academicYear || 'Academic year not added'}</p>
          <span className="profile-location"><Icon name="mail" size={14} /> {profile.email || user?.email}</span>
        </div>
        <div className="profile-hero__actions">
          <span className="profile-visibility"><i /> Only visible to you</span>
          <span className="profile-demo-edit">Saved privately</span>
        </div>
      </section>

      <SectionCard title="Profile details">
        <p className="profile-edit-intro">
          Your email address is verified by AIUB and cannot be changed here. Profile details are stored privately in your account.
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
              label="Academic year"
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
              hint="Add one goal per line, up to 20."
              multiline
            />
            <ProfileField
              id="offeredSkills"
              label="Skills you can offer"
              value={form.offeredSkills}
              onChange={handleChange}
              error={fieldErrors.offeredSkills}
              hint="Add one skill per line, up to 20."
              multiline
            />
          </div>

          {saveError && <p className="profile-form-notice profile-form-notice--error" role="alert">{saveError}</p>}
          {saveNotice && <p className="profile-form-notice" role="status">{saveNotice}</p>}
          <div className="profile-edit-actions">
            <button className="button button--primary" type="submit" disabled={isSaving}>
              {isSaving ? 'Saving profile...' : 'Save profile'}
            </button>
          </div>
        </form>
      </SectionCard>
    </div>
  )
}
