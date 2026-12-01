import { useEffect, useState } from 'react'
import FirebaseAuthContext from './FirebaseAuthContext.js'
import { firebaseConfigError, isFirebaseConfigured } from '../firebase/config.js'

export function FirebaseAuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(isFirebaseConfigured)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined

    let isMounted = true
    let unsubscribe

    import('../firebase/auth.js')
      .then(({ subscribeToAuthState }) => {
        if (!isMounted) return
        unsubscribe = subscribeToAuthState(
          (nextUser) => {
            setUser(nextUser)
            setAuthError('')
            setIsLoading(false)
          },
          (error) => {
            setAuthError(error.message)
            setIsLoading(false)
          },
        )
      })
      .catch((error) => {
        if (!isMounted) return
        setAuthError(error.message)
        setIsLoading(false)
      })

    return () => {
      isMounted = false
      unsubscribe?.()
    }
  }, [])

  async function register(email, password, displayName) {
    if (!isFirebaseConfigured) {
      throw new Error(firebaseConfigError || 'Firebase is not configured.')
    }
    const { registerFirebaseAccount } = await import('../firebase/auth.js')
    return registerFirebaseAccount(email, password, displayName)
  }

  async function signIn(email, password) {
    if (!isFirebaseConfigured) {
      throw new Error(firebaseConfigError || 'Firebase is not configured.')
    }
    const { signInFirebaseAccount } = await import('../firebase/auth.js')
    return signInFirebaseAccount(email, password)
  }

  async function signOut() {
    if (!isFirebaseConfigured) return
    const { signOutFirebaseAccount } = await import('../firebase/auth.js')
    await signOutFirebaseAccount()
  }

  const value = {
    user,
    isLoading,
    authError,
    isFirebaseConfigured,
    firebaseConfigError,
    register,
    signIn,
    signOut,
  }

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>
}
