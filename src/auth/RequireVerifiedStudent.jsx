import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useFirebaseAuth } from './useFirebaseAuth.js'
import { getStudentRouteReturnState } from './routeAccess.js'
import { getMyProfile } from '../firebase/profileService.js'

export default function RequireVerifiedStudent({ children }) {
  const { isLoading, isVerifiedStudent, user } = useFirebaseAuth()
  const location = useLocation()
  const [profileCheck, setProfileCheck] = useState({ uid: '', status: 'loading', error: '' })
  const [retryCount, setRetryCount] = useState(0)
  const isProfileRoute = location.pathname.replace(/\/+$/, '') === '/profile'
  const checkKey = `${user?.uid || ''}:${location.key}:${retryCount}`

  useEffect(() => {
    if (!isVerifiedStudent || !user || isProfileRoute) return undefined

    let isCurrent = true
    getMyProfile(user)
      .then((profile) => {
        if (isCurrent) {
          setProfileCheck({
            key: checkKey,
            status: profile ? 'ready' : 'missing',
            error: '',
          })
        }
      })
      .catch((error) => {
        if (!isCurrent) return
        const message = error?.code === 'permission-denied'
          ? 'You do not have permission to load your student profile.'
          : error?.code === 'unavailable' || error?.code === 'deadline-exceeded'
            ? 'Could not reach Firestore. Check your connection and try again.'
            : error?.message || 'Could not check your student profile.'
        setProfileCheck({ key: checkKey, status: 'error', error: message })
      })

    return () => {
      isCurrent = false
    }
  }, [checkKey, isProfileRoute, isVerifiedStudent, user])

  if (isLoading) {
    return <p className="auth-route-status" role="status">Checking your student account...</p>
  }
  if (!isVerifiedStudent) {
    return <Navigate to="/auth" state={getStudentRouteReturnState(location)} replace />
  }
  if (isProfileRoute) return children

  if (profileCheck.key !== checkKey) {
    return (
      <div className="page-wrap content-width" role="status" aria-label="Checking your student profile">
        <div className="profile-skeleton">
          <span />
          <div><i /><i /><i /></div>
        </div>
      </div>
    )
  }
  if (profileCheck.status === 'error') {
    return (
      <div className="page-wrap content-width">
        <section className="panel profile-load-error">
          <h1>We couldn't check your profile</h1>
          <p role="alert">{profileCheck.error}</p>
          <button
            className="button button--outline"
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Try again
          </button>
        </section>
      </div>
    )
  }
  if (profileCheck.status === 'missing') {
    return <Navigate to="/profile" state={{ from: location }} replace />
  }

  return children
}
