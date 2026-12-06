import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import HelpRequestCard from '../components/HelpRequestCard.jsx'
import Icon from '../components/Icon.jsx'
import { Avatar, PageHeading, SectionCard, SkillTag } from '../components/UI.jsx'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { getProfileInitials } from '../firebase/profileSchema.js'
import { getMyProfile, getPublicProfile } from '../firebase/profileService.js'
import { getMyHelpRequests } from '../firebase/helpRequestService.js'
import { getMyNotifications, markNotificationRead } from '../firebase/notificationService.js'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function getDashboardErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied access. Confirm your AIUB email is verified and try again.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
    || error?.code === 'network-request-failed') {
    return 'Could not reach Firestore. Check your connection and try again.'
  }
  return error?.message || 'Something went wrong while loading your dashboard.'
}

function getHelpRequestErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore denied access to these requests. Confirm the latest rules are deployed and your account is verified.'
  }
  if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
    || error?.code === 'network-request-failed') {
    return 'Could not reach Firestore. Check your connection and try again.'
  }
  return error?.message || 'Something went wrong while loading your help requests.'
}

function DashboardLoading() {
  return (
    <div className="page-wrap content-width" role="status" aria-label="Loading your dashboard">
      <div className="dashboard-skeleton"><i /><i /><i /></div>
      <div className="dashboard-skeleton dashboard-skeleton--cards"><i /><i /><i /></div>
    </div>
  )
}

function getProfileCompletion(profile) {
  const completedFields = [
    Boolean(profile.displayName?.trim()),
    Boolean(profile.department?.trim()),
    Boolean(profile.academicYear?.trim()),
    profile.learningGoals?.length > 0,
    profile.offeredSkills?.length > 0,
  ].filter(Boolean).length
  return Math.round((completedFields / 5) * 100)
}

export default function DashboardPage() {
  const { user } = useFirebaseAuth()
  const [profile, setProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [requestTab, setRequestTab] = useState('sent')
  const [requestRetryCount, setRequestRetryCount] = useState(0)
  const [requestResult, setRequestResult] = useState({ key: '', requests: [], error: '' })
  const [notifications, setNotifications] = useState([])
  const [notificationError, setNotificationError] = useState('')

  const loadProfile = useCallback(async (isCurrent = () => true) => {
    setIsLoading(true)
    setLoadError('')
    try {
      if (!user) throw new Error('Sign in with a verified AIUB student account to load your dashboard.')
      const loadedProfile = await getMyProfile(user)
      if (!loadedProfile) {
        throw new Error('Your profile is not set up yet. Complete your profile to continue.')
      }
      if (isCurrent()) setProfile(loadedProfile)
    } catch (error) {
      if (isCurrent()) setLoadError(getDashboardErrorMessage(error))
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
  }, [loadProfile, retryCount])

  const requestKey = `${user?.uid || 'signed-out'}:${requestTab}:${requestRetryCount}`

  useEffect(() => {
    let isCurrent = true

    async function loadRequests() {
      try {
        if (!user) throw new Error('Sign in with a verified AIUB student account to load your requests.')
        const requests = await getMyHelpRequests(user, requestTab)
        const otherUids = [...new Set(requests.map((request) => (
          requestTab === 'sent' ? request.helperUid : request.requesterUid
        )))]
        const profiles = await Promise.all(otherUids.map(async (uid) => {
          try {
            return [uid, await getPublicProfile(uid)]
          } catch (error) {
            if (error?.code === 'permission-denied') return [uid, null]
            throw error
          }
        }))
        const profileByUid = new Map(profiles)
        const requestsWithNames = requests.map((request) => {
          const otherUid = requestTab === 'sent' ? request.helperUid : request.requesterUid
          const otherProfile = profileByUid.get(otherUid)
          return {
            ...request,
            otherName: otherProfile?.displayName?.trim() || 'CampusConnect student',
          }
        })
        if (isCurrent) setRequestResult({ key: requestKey, requests: requestsWithNames, error: '' })
      } catch (error) {
        if (isCurrent) setRequestResult({
          key: requestKey,
          requests: [],
          error: getHelpRequestErrorMessage(error),
        })
      }
    }

    void loadRequests()
    return () => {
      isCurrent = false
    }
  }, [requestKey, requestTab, user])

  useEffect(() => {
    let isCurrent = true
    if (!user) return undefined
    getMyNotifications(user)
      .then((items) => {
        if (isCurrent) setNotifications(items)
      })
      .catch((error) => {
        if (isCurrent) setNotificationError(getHelpRequestErrorMessage(error))
      })
    return () => { isCurrent = false }
  }, [user])

  async function markRead(notificationId) {
    try {
      await markNotificationRead(user, notificationId)
      setNotifications((items) => items.map((item) => (
        item.id === notificationId ? { ...item, read: true } : item
      )))
    } catch (error) {
      setNotificationError(getHelpRequestErrorMessage(error))
    }
  }

  function updateRequest(requestId, updates) {
    setRequestResult((current) => ({
      ...current,
      requests: current.requests.map((request) => (
        request.id === requestId ? { ...request, ...updates } : request
      )),
    }))
  }

  if (isLoading) return <DashboardLoading />

  if (loadError || !profile) {
    return (
      <div className="page-wrap content-width">
        <PageHeading eyebrow="YOUR CAMPUS SPACE" title="Your dashboard" />
        <SectionCard title="We couldn't load your dashboard">
          <p className="profile-page-error" role="alert">{loadError || 'Your profile is not available yet.'}</p>
          <button className="button button--outline" type="button" onClick={() => setRetryCount((count) => count + 1)}>
            Try again
          </button>
        </SectionCard>
      </div>
    )
  }

  const completion = getProfileCompletion(profile)
  const name = profile.displayName?.trim() || 'student'
  const greeting = getGreeting()

  return (
    <div className="page-wrap content-width">
      <PageHeading
        eyebrow="YOUR CAMPUS SPACE"
        title={`${greeting}, ${name}`}
        description="A quick look at your CampusConnect profile and the next ways to take part."
        actions={<Link className="button button--primary" to="/explore"><Icon name="search" size={16} /> Find a helper</Link>}
      />
      <div className="dashboard-layout">
        <div className="dashboard-column">
          <SectionCard
            title="Your profile"
            action={<Link className="subtle-link" to="/profile">Edit profile <Icon name="arrow" size={14} /></Link>}
          >
            <div className="dashboard-profile-summary">
              <Avatar initials={getProfileInitials(profile.displayName)} tone="blue" size="large" />
              <div>
                <strong>{profile.displayName}</strong>
                <span>{profile.department || 'Department not added'} · {profile.academicYear || 'Semester not added'}</span>
                <small>{user?.email}</small>
              </div>
              <span className={`dashboard-profile-visibility${profile.published ? ' dashboard-profile-visibility--public' : ''}`}>
                {profile.published ? 'Visible in Explore' : 'Private'}
              </span>
            </div>
            <div className="dashboard-profile-details">
              <div>
                <span>Skills you can offer</span>
                {profile.offeredSkills?.length ? (
                  <div className="skill-list">
                    {profile.offeredSkills.map((skill) => <SkillTag key={skill}>{skill}</SkillTag>)}
                  </div>
                ) : <p>No skills added yet.</p>}
              </div>
              <div>
                <span>Learning goals</span>
                {profile.learningGoals?.length ? (
                  <div className="skill-list">
                    {profile.learningGoals.map((goal) => <SkillTag key={goal} tone="blue">{goal}</SkillTag>)}
                  </div>
                ) : <p>No learning goals added yet.</p>}
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Profile completeness"
            action={<Link className="subtle-link" to="/profile">Complete profile <Icon name="arrow" size={14} /></Link>}
            className="completion-panel"
          >
            <div className="completion-row">
              <Avatar initials={getProfileInitials(profile.displayName)} tone="blue" size="large" />
              <div className="completion-row__copy">
                <strong>{completion}% complete</strong>
                <span>{completion === 100 ? 'Your profile has all the key details.' : 'Add details to help classmates find a good match.'}</span>
              </div>
              <span className="completion-percent">{completion}%</span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="Profile completeness"
              aria-valuenow={completion}
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span style={{ width: `${completion}%` }} />
            </div>
          </SectionCard>

          <SectionCard id="help-requests" title="Help requests" className="help-requests-panel">
            <div className="help-request-tabs" role="tablist" aria-label="Help request lists">
              <button
                type="button"
                role="tab"
                id="sent-requests-tab"
                aria-selected={requestTab === 'sent'}
                aria-controls="help-request-panel"
                onClick={() => setRequestTab('sent')}
              >
                Requests I sent
              </button>
              <button
                type="button"
                role="tab"
                id="received-requests-tab"
                aria-selected={requestTab === 'received'}
                aria-controls="help-request-panel"
                onClick={() => setRequestTab('received')}
              >
                Requests I received
              </button>
            </div>
            <div
              className="help-request-list"
              id="help-request-panel"
              role="tabpanel"
              aria-labelledby={requestTab === 'sent' ? 'sent-requests-tab' : 'received-requests-tab'}
              tabIndex="0"
            >
              {requestResult.key !== requestKey ? (
                <div className="request-list-skeleton" role="status" aria-label="Loading help requests">
                  <i /><i /><i />
                </div>
              ) : requestResult.error ? (
                <div className="request-list-error">
                  <p role="alert">{requestResult.error}</p>
                  <button className="button button--outline button--small" type="button" onClick={() => setRequestRetryCount((count) => count + 1)}>
                    Try again
                  </button>
                </div>
              ) : requestResult.requests.length > 0 ? (
                <div className="help-request-list__items">
                  {requestResult.requests.map((request) => (
                    <HelpRequestCard
                      key={request.id}
                      request={request}
                      direction={requestTab}
                      user={user}
                      onRequestUpdated={updateRequest}
                    />
                  ))}
                </div>
              ) : (
                <div className="help-request-empty">
                  <span className="dashboard-empty-state__icon"><Icon name="message" size={19} /></span>
                  <strong>{requestTab === 'sent' ? 'No requests sent yet' : 'No requests received yet'}</strong>
                  <p>
                    {requestTab === 'sent'
                      ? 'Find a helper and send your first request when you are ready to learn together.'
                      : 'Requests from classmates will appear here.'}
                  </p>
                  {requestTab === 'sent' && (
                    <Link className="button button--outline button--small" to="/explore">
                      Explore helpers
                    </Link>
                  )}
                </div>
              )}
            </div>
          </SectionCard>
        </div>
        <aside className="dashboard-column dashboard-sidebar">
          <SectionCard title="Notifications">
            {notificationError
              ? <p className="profile-page-error" role="alert">{notificationError}</p>
              : notifications.length === 0
                ? <p>No notifications yet.</p>
                : notifications.slice(0, 8).map((notification) => (
                    <div className="notification-item" key={notification.id}>
                      <p>{notification.message || 'CampusConnect activity update'}</p>
                      {!notification.read && (
                        <button
                          className="button button--outline button--small"
                          type="button"
                          onClick={() => markRead(notification.id)}
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  ))}
          </SectionCard>
          <SectionCard
            title="Skills"
            action={<Link className="subtle-link" to="/skills/mine">My skills <Icon name="arrow" size={14} /></Link>}
          >
            <div className="dashboard-skill-actions">
              <span className="dashboard-empty-state__icon"><Icon name="sparkles" size={19} /></span>
              <p>Share a skill with classmates or check the review status of your listings.</p>
              <Link className="button button--primary button--small" to="/skills/new">
                <Icon name="plus" size={15} /> Offer a skill
              </Link>
            </div>
          </SectionCard>
          <div className="dashboard-tip">
            <span><Icon name="sparkles" size={19} /></span>
            <h2>Good learning starts with a hello.</h2>
            <p>Explore student profiles to find a skill you would like to learn.</p>
            <Link to="/explore">Meet the community <Icon name="arrow" size={15} /></Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
