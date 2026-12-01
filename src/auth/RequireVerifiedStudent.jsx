import { Navigate, useLocation } from 'react-router-dom'
import { useFirebaseAuth } from './useFirebaseAuth.js'
import { getStudentRouteReturnState } from './routeAccess.js'

export default function RequireVerifiedStudent({ children }) {
  const { isLoading, isVerifiedStudent } = useFirebaseAuth()
  const location = useLocation()

  if (isLoading) {
    return <p className="auth-route-status" role="status">Checking your student account...</p>
  }
  if (!isVerifiedStudent) {
    return <Navigate to="/auth" state={getStudentRouteReturnState(location)} replace />
  }
  return children
}
