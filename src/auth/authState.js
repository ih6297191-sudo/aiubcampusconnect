export const AUTH_STATES = Object.freeze({
  LOADING: 'loading',
  SIGNED_OUT: 'signedOut',
  VERIFICATION_REQUIRED: 'verificationRequired',
  VERIFIED_STUDENT: 'verifiedStudent',
  INELIGIBLE_ACCOUNT: 'ineligibleAccount',
})

const AIUB_STUDENT_EMAIL_PATTERN = /^[^\s@]+@student\.aiub\.edu$/i

export function getAuthenticationState(user) {
  if (!user) return AUTH_STATES.SIGNED_OUT
  if (!AIUB_STUDENT_EMAIL_PATTERN.test(user.email || '')) return AUTH_STATES.INELIGIBLE_ACCOUNT
  return user.emailVerified === true
    ? AUTH_STATES.VERIFIED_STUDENT
    : AUTH_STATES.VERIFICATION_REQUIRED
}

export function isVerifiedStudentState(authState) {
  return authState === AUTH_STATES.VERIFIED_STUDENT
}
