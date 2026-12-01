import { Navigate } from 'react-router-dom'
import { useFirebaseAuth } from './useFirebaseAuth.js'

export default function RequireVerifiedStudent({ children }) {
  const { isLoading, isVerifiedStudent } = useFirebaseAuth()

  if (isLoading) {
    return <p className="auth-route-status" role="status">Checking your student account...</p>
  }
  if (!isVerifiedStudent) {
    return <Navigate to="/auth" replace />
  }
  return children
}
