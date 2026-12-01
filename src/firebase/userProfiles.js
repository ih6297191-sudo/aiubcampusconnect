import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { createInitialUserProfile, normalizeProfileData } from './profileSchema.js'

const AIUB_STUDENT_EMAIL_PATTERN = /^[^\s@]+@student\.aiub\.edu$/i
const pendingInitializationsByDatabase = new WeakMap()

function getPendingInitializations(db) {
  let pending = pendingInitializationsByDatabase.get(db)
  if (!pending) {
    pending = new Map()
    pendingInitializationsByDatabase.set(db, pending)
  }
  return pending
}

export function createUserProfileRepository(db) {
  function getOwnProfileReference(user) {
    if (!db) throw new Error('Firebase Firestore is not configured.')
    if (!user?.uid) throw new Error('Sign in before accessing your student profile.')
    if (user.emailVerified !== true || !AIUB_STUDENT_EMAIL_PATTERN.test(user.email || '')) {
      throw new Error('Only verified @student.aiub.edu accounts can access student profiles.')
    }

    return doc(db, 'users', user.uid)
  }

  async function ensureUserProfile(user) {
    const profileReference = getOwnProfileReference(user)
    const pending = getPendingInitializations(db)
    const currentRequest = pending.get(user.uid)
    if (currentRequest) return currentRequest

    let request
    request = runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(profileReference)
      if (snapshot.exists()) return snapshot.data()

      const initialProfile = createInitialUserProfile(user)
      transaction.set(profileReference, {
        ...initialProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      return initialProfile
    }).finally(() => {
      if (pending.get(user.uid) === request) pending.delete(user.uid)
    })

    pending.set(user.uid, request)
    return request
  }

  async function getUserProfile(user) {
    const profileReference = getOwnProfileReference(user)
    const snapshot = await getDoc(profileReference)
    return snapshot.exists() ? snapshot.data() : null
  }

  async function updateUserProfile(user, profileData) {
    const profileReference = getOwnProfileReference(user)
    const editableFields = normalizeProfileData(profileData)
    await updateDoc(profileReference, {
      ...editableFields,
      updatedAt: serverTimestamp(),
    })
  }

  return {
    ensureUserProfile,
    getUserProfile,
    updateUserProfile,
  }
}
