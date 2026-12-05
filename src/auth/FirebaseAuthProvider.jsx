import { useCallback, useEffect, useState } from 'react'
import FirebaseAuthContext from './FirebaseAuthContext.js'
import { firebaseConfigError, isFirebaseConfigured } from '../firebase/config.js'
import { AUTH_STATES, getAuthenticationState, isVerifiedStudentState } from './authState.js'

export function FirebaseAuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null)
  const [authState, setAuthState] = useState(
    isFirebaseConfigured ? AUTH_STATES.LOADING : AUTH_STATES.SIGNED_OUT,
  )
  const [authError, setAuthError] = useState('')
  const applyFirebaseUser = useCallback((nextUser, errorMessage = '') => {
    const nextAuthState = getAuthenticationState(nextUser)
    setFirebaseUser(nextUser)
    setAuthState(nextAuthState)
    setAuthError(errorMessage)
  }, [])

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined

    let isMounted = true
    let unsubscribe

    import('../firebase/auth.js')
      .then(({ subscribeToAuthState }) => {
        if (!isMounted) return
        unsubscribe = subscribeToAuthState(
          (nextUser) => {
            applyFirebaseUser(nextUser)
          },
          (error) => {
            applyFirebaseUser(null, error.message)
          },
        )
      })
      .catch((error) => {
        if (!isMounted) return
        applyFirebaseUser(null, error.message)
      })

    return () => {
      isMounted = false
      unsubscribe?.()
    }
  }, [applyFirebaseUser])

  async function register(email, password, displayName) {
    if (!isFirebaseConfigured) {
      throw new Error(firebaseConfigError || 'Firebase is not configured.')
    }
    const { registerFirebaseAccount } = await import('../firebase/auth.js')
    const nextUser = await registerFirebaseAccount(email, password, displayName)
    applyFirebaseUser(nextUser)
    return getAuthenticationState(nextUser)
  }

  async function signIn(email, password) {
    if (!isFirebaseConfigured) {
      throw new Error(firebaseConfigError || 'Firebase is not configured.')
    }
    const { signInFirebaseAccount } = await import('../firebase/auth.js')
    const nextUser = await signInFirebaseAccount(email, password)
    applyFirebaseUser(nextUser)
    return getAuthenticationState(nextUser)
  }

  async function resendVerificationEmail() {
    if (authState !== AUTH_STATES.VERIFICATION_REQUIRED || !firebaseUser) {
      throw new Error('A signed-in, unverified AIUB student account is required.')
    }
    const { resendFirebaseVerificationEmail } = await import('../firebase/auth.js')
    await resendFirebaseVerificationEmail(firebaseUser)
  }

  async function recheckEmailVerification() {
    if (!firebaseUser) {
      throw new Error('Sign in before checking email verification.')
    }
    const { recheckFirebaseEmailVerification } = await import('../firebase/auth.js')
    const nextAuthState = await recheckFirebaseEmailVerification(firebaseUser)
    applyFirebaseUser(firebaseUser)
    return nextAuthState
  }

  async function signOut() {
    if (!isFirebaseConfigured) return
    const { signOutFirebaseAccount } = await import('../firebase/auth.js')
    await signOutFirebaseAccount()
    applyFirebaseUser(null)
  }

  async function sendPasswordReset(email) {
    if (!isFirebaseConfigured) throw new Error(firebaseConfigError || 'Firebase is not configured.')
    const { sendFirebasePasswordReset } = await import('../firebase/auth.js')
    await sendFirebasePasswordReset(email)
  }

  async function changePassword(currentPassword, newPassword) {
    if (!firebaseUser) throw new Error('Sign in before changing your password.')
    const { changeFirebasePassword } = await import('../firebase/auth.js')
    await changeFirebasePassword(firebaseUser, currentPassword, newPassword)
  }

  async function deleteAccount(currentPassword) {
    if (!firebaseUser) throw new Error('Sign in before deleting your account.')
    const { deleteFirebaseAccount } = await import('../firebase/auth.js')
    await deleteFirebaseAccount(firebaseUser, currentPassword)
    applyFirebaseUser(null)
  }

  const isVerifiedStudent = isVerifiedStudentState(authState)
  const value = {
    user: isVerifiedStudent ? firebaseUser : null,
    authState,
    isLoading: authState === AUTH_STATES.LOADING,
    isVerifiedStudent,
    authError,
    isFirebaseConfigured,
    firebaseConfigError,
    register,
    signIn,
    resendVerificationEmail,
    recheckEmailVerification,
    signOut,
    sendPasswordReset,
    changePassword,
    deleteAccount,
  }

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>
}
