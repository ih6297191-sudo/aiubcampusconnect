import { useCallback, useEffect, useRef, useState } from 'react'
import FirebaseAuthContext from './FirebaseAuthContext.js'
import { firebaseConfigError, isFirebaseConfigured } from '../firebase/config.js'
import { AUTH_STATES, getAuthenticationState, isVerifiedStudentState } from './authState.js'

export function FirebaseAuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null)
  const [authState, setAuthState] = useState(
    isFirebaseConfigured ? AUTH_STATES.LOADING : AUTH_STATES.SIGNED_OUT,
  )
  const [authError, setAuthError] = useState('')
  const [profileInitializationError, setProfileInitializationError] = useState('')
  const verifiedUserUid = useRef(null)

  const applyFirebaseUser = useCallback((nextUser, errorMessage = '') => {
    const nextAuthState = getAuthenticationState(nextUser)
    const nextVerifiedUid = isVerifiedStudentState(nextAuthState) ? nextUser.uid : null
    if (verifiedUserUid.current !== nextVerifiedUid) setProfileInitializationError('')
    verifiedUserUid.current = nextVerifiedUid
    setFirebaseUser(nextUser)
    setAuthState(nextAuthState)
    setAuthError(errorMessage)
  }, [])

  const initializeUserProfile = useCallback(async (user) => {
    try {
      const [{ db }, { createUserProfileRepository }] = await Promise.all([
        import('../firebase/firestore.js'),
        import('../firebase/userProfiles.js'),
      ])
      const userProfileRepository = createUserProfileRepository(db)
      await userProfileRepository.ensureUserProfile(user)
      if (verifiedUserUid.current === user?.uid) setProfileInitializationError('')
    } catch (error) {
      if (verifiedUserUid.current === user?.uid) {
        setProfileInitializationError(error?.message || 'Could not initialize your student profile.')
      }
      throw error
    }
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

  useEffect(() => {
    if (!isVerifiedStudentState(authState) || !firebaseUser) return undefined

    let isCurrentUser = true
    Promise.resolve()
      .then(() => initializeUserProfile(firebaseUser))
      .catch((error) => {
        if (isCurrentUser && verifiedUserUid.current === firebaseUser.uid) {
          setProfileInitializationError(
            error?.message || 'Could not initialize your student profile.',
          )
        }
      })

    return () => {
      isCurrentUser = false
    }
  }, [authState, firebaseUser, initializeUserProfile])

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

  const isVerifiedStudent = isVerifiedStudentState(authState)
  const value = {
    user: isVerifiedStudent ? firebaseUser : null,
    authState,
    isLoading: authState === AUTH_STATES.LOADING,
    isVerifiedStudent,
    authError,
    profileInitializationError,
    isFirebaseConfigured,
    firebaseConfigError,
    register,
    signIn,
    resendVerificationEmail,
    recheckEmailVerification,
    initializeUserProfile,
    signOut,
  }

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>
}
