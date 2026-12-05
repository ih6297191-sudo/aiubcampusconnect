import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { useFirebaseAuth } from './useFirebaseAuth.js'

export default function RequireAdmin({ children }) {
  const { user, isLoading } = useFirebaseAuth()
  const location = useLocation()
  const [state, setState] = useState({ key: '', allowed: false, checking: true })

  useEffect(() => {
    let current = true
    if (!user?.uid) return undefined
    async function checkAdmin() {
      try {
        const token = await user.getIdTokenResult(true)
        const { db } = await import('../firebase/firestore.js')
        const adminRecord = await getDoc(doc(db, 'adminUsers', user.uid))
        const allowed = token.claims.admin === true
          && adminRecord.exists()
          && adminRecord.data().active === true
        if (current) setState({ key: user.uid, allowed, checking: false })
      } catch {
        if (current) setState({ key: user.uid, allowed: false, checking: false })
      }
    }
    void checkAdmin()
    return () => { current = false }
  }, [user])

  if (isLoading) return null
  if (!user) return <Navigate to="/auth" replace state={{ from: location }} />
  if (state.key !== user.uid || state.checking) {
    return <div className="page-wrap content-width" role="status">Checking administrator access...</div>
  }
  if (!state.allowed) return <Navigate to="/dashboard" replace />
  return children
}
