import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AUTH_STATES, getAuthenticationState, isVerifiedStudentState } from '../src/auth/authState.js'
import {
  recheckEmailVerification,
  resendVerificationEmail,
} from '../src/auth/verificationActions.js'
import {
  getPostLoginDestination,
  getStudentRouteReturnState,
} from '../src/auth/routeAccess.js'

test('student route redirects preserve the requested path, query, and hash', () => {
  const location = {
    pathname: '/profile',
    search: '?section=skills',
    hash: '#goals',
  }

  assert.deepEqual(getStudentRouteReturnState(location), {
    from: {
      pathname: '/profile',
      search: '?section=skills',
      hash: '#goals',
    },
  })
  assert.deepEqual(getPostLoginDestination(getStudentRouteReturnState(location).from), location)
})

test('post-login redirects preserve safe requested destinations', () => {
  assert.deepEqual(
    getPostLoginDestination({ pathname: '/dashboard/', search: '', hash: '' }),
    { pathname: '/dashboard', search: '', hash: '' },
  )
  assert.deepEqual(
    getPostLoginDestination({ pathname: '/explore', search: '?skill=python', hash: '#results' }),
    { pathname: '/explore', search: '?skill=python', hash: '#results' },
  )
  assert.deepEqual(
    getPostLoginDestination({ pathname: '/students/student-123', search: '', hash: '' }),
    { pathname: '/students/student-123', search: '', hash: '' },
  )
  assert.deepEqual(
    getPostLoginDestination({ pathname: '/skills/new', search: '', hash: '' }),
    { pathname: '/skills/new', search: '', hash: '' },
  )
  assert.deepEqual(
    getPostLoginDestination({ pathname: '/skills/mine', search: '', hash: '' }),
    { pathname: '/skills/mine', search: '', hash: '' },
  )
  assert.deepEqual(
    getPostLoginDestination({ pathname: '/about', search: '', hash: '' }),
    { pathname: '/about', search: '', hash: '' },
  )
  assert.equal(getPostLoginDestination({ pathname: '/auth' }), '/dashboard')
  assert.equal(getPostLoginDestination({ pathname: '/students/a/b' }), '/dashboard')
  assert.equal(getPostLoginDestination({ pathname: 'https://example.com' }), '/dashboard')
  assert.equal(getPostLoginDestination(null), '/dashboard')
})

test('authentication states distinguish signed out, unverified, verified, and ineligible users', () => {
  assert.equal(getAuthenticationState(null), AUTH_STATES.SIGNED_OUT)
  assert.equal(getAuthenticationState({
    email: 'student@student.aiub.edu',
    emailVerified: false,
  }), AUTH_STATES.VERIFICATION_REQUIRED)
  assert.equal(getAuthenticationState({
    email: 'student@student.aiub.edu',
    emailVerified: true,
  }), AUTH_STATES.VERIFIED_STUDENT)
  assert.equal(getAuthenticationState({
    email: 'student@example.com',
    emailVerified: true,
  }), AUTH_STATES.INELIGIBLE_ACCOUNT)
})

test('only verified AIUB students receive student access', () => {
  assert.equal(isVerifiedStudentState(AUTH_STATES.VERIFIED_STUDENT), true)
  assert.equal(isVerifiedStudentState(AUTH_STATES.VERIFICATION_REQUIRED), false)
  assert.equal(isVerifiedStudentState(AUTH_STATES.SIGNED_OUT), false)
  assert.equal(isVerifiedStudentState(AUTH_STATES.INELIGIBLE_ACCOUNT), false)
})

test('resending verification calls Firebase for the signed-in user', async () => {
  const user = { email: 'student@student.aiub.edu' }
  let requestedUser

  await resendVerificationEmail(user, async (value) => {
    requestedUser = value
  })

  assert.equal(requestedUser, user)
})

test('rechecking reloads the user, refreshes the token, and returns verified access', async () => {
  const user = { email: 'student@student.aiub.edu', emailVerified: false }
  const callOrder = []

  const nextState = await recheckEmailVerification(user, {
    reloadUser: async (value) => {
      callOrder.push('reload')
      value.emailVerified = true
    },
    refreshIdToken: async (value) => {
      callOrder.push('refresh-token')
      assert.equal(value, user)
    },
  })

  assert.deepEqual(callOrder, ['reload', 'refresh-token'])
  assert.equal(nextState, AUTH_STATES.VERIFIED_STUDENT)
})

test('rechecking an unverified account keeps student access locked', async () => {
  const user = { email: 'student@student.aiub.edu', emailVerified: false }

  const nextState = await recheckEmailVerification(user, {
    reloadUser: async () => {},
    refreshIdToken: async () => {},
  })

  assert.equal(nextState, AUTH_STATES.VERIFICATION_REQUIRED)
})

test('verification actions reject when there is no signed-in Firebase user', async () => {
  await assert.rejects(
    resendVerificationEmail(null, async () => {}),
    /Sign in before requesting a verification email/,
  )
  await assert.rejects(
    recheckEmailVerification(null, {
      reloadUser: async () => {},
      refreshIdToken: async () => {},
    }),
    /Sign in before checking email verification/,
  )
})
