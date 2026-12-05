import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getAuth,
  onAuthStateChanged,
  reload,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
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

export async function sendFirebasePasswordReset(email) {
  if (!auth) throw new Error('Firebase is not configured.')
  if (!/^[^\s@]+@student\.aiub\.edu$/i.test(email || '')) {
    throw new Error('Use your verified @student.aiub.edu email address.')
  }
  await sendPasswordResetEmail(auth, email)
}

export async function changeFirebasePassword(user, currentPassword, newPassword) {
  if (!auth || !user) throw new Error('Sign in before changing your password.')
  if (!currentPassword) throw new Error('Enter your current password.')
  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    throw new Error('Choose a new password with at least 8 characters.')
  }
  const credential = EmailAuthProvider.credential(user.email, currentPassword)
  await reauthenticateWithCredential(user, credential)
  await updatePassword(user, newPassword)
}

export async function deleteFirebaseAccount(user, currentPassword) {
  if (!auth || !user) throw new Error('Sign in before deleting your account.')
  if (!currentPassword) throw new Error('Enter your password to confirm account deletion.')
  const credential = EmailAuthProvider.credential(user.email, currentPassword)
  await reauthenticateWithCredential(user, credential)
  await deleteUser(user)
}
