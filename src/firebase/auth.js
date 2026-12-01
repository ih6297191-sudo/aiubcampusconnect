import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { getFirebaseApp } from './client.js'
import { useFirebaseEmulators } from './config.js'
import {
  recheckEmailVerification,
  resendVerificationEmail,
} from '../auth/verificationActions.js'

const app = getFirebaseApp()
export const auth = app ? getAuth(app) : null

if (useFirebaseEmulators && auth) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
}

export function subscribeToAuthState(onNext, onError) {
  if (!auth) throw new Error('Firebase is not configured.')
  return onAuthStateChanged(auth, onNext, onError)
}

export async function registerFirebaseAccount(email, password, displayName) {
  if (!auth) throw new Error('Firebase is not configured.')

  const credential = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(credential.user, { displayName })
  await sendEmailVerification(credential.user)
  return credential.user
}

export async function signInFirebaseAccount(email, password) {
  if (!auth) throw new Error('Firebase is not configured.')

  const credential = await signInWithEmailAndPassword(auth, email, password)
  return credential.user
}

export function resendFirebaseVerificationEmail(user) {
  if (!auth) throw new Error('Firebase is not configured.')
  return resendVerificationEmail(user, sendEmailVerification)
}

export function recheckFirebaseEmailVerification(user) {
  if (!auth) throw new Error('Firebase is not configured.')
  return recheckEmailVerification(user, {
    reloadUser: reload,
    refreshIdToken: (currentUser) => currentUser.getIdToken(true),
  })
}

export async function signOutFirebaseAccount() {
  if (!auth) throw new Error('Firebase is not configured.')
  await signOut(auth)
}
