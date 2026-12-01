import { getAuthenticationState } from './authState.js'

export async function resendVerificationEmail(user, sendEmailVerification) {
  if (!user) throw new Error('Sign in before requesting a verification email.')
  await sendEmailVerification(user)
}

export async function recheckEmailVerification(user, { reloadUser, refreshIdToken }) {
  if (!user) throw new Error('Sign in before checking email verification.')
  await reloadUser(user)
  await refreshIdToken(user)
  return getAuthenticationState(user)
}
