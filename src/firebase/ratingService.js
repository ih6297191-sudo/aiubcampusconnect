import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'

const AIUB_STUDENT_EMAIL_PATTERN = /^[^\s@]+@student\.aiub\.edu$/i

async function resolveDatabase(database) {
  if (database !== undefined) return database
  const { db } = await import('./firestore.js')
  return db
}

function requireDatabase(database) {
  if (!database) throw new Error('Firebase Firestore is not configured.')
  return database
}

function requireVerifiedStudent(user) {
  if (!user?.uid) throw new Error('Sign in before rating student profiles.')
  if (user.emailVerified !== true || !AIUB_STUDENT_EMAIL_PATTERN.test(user.email || '')) {
    throw new Error('Only verified @student.aiub.edu accounts can submit ratings.')
  }
}

export function createRatingRepository(database) {
  async function getStudentRatingSummary(targetStudentUid) {
    if (!targetStudentUid) return { averageRating: 0, ratingCount: 0 }
    const firestore = requireDatabase(await resolveDatabase(database))
    const summaryRef = doc(firestore, 'ratingSummaries', targetStudentUid)
    const snapshot = await getDoc(summaryRef)
    if (!snapshot.exists()) return { averageRating: 0, ratingCount: 0 }
    const data = snapshot.data()
    return {
      averageRating: typeof data.averageRating === 'number' ? data.averageRating : 0,
      ratingCount: typeof data.ratingCount === 'number' ? data.ratingCount : 0,
    }
  }

  async function getUserRatingForStudent(user, targetStudentUid) {
    if (!user?.uid || !targetStudentUid) return null
    const firestore = requireDatabase(await resolveDatabase(database))
    const ratingRef = doc(firestore, 'studentRatings', `${targetStudentUid}_${user.uid}`)
    const snapshot = await getDoc(ratingRef)
    return snapshot.exists() ? snapshot.data() : null
  }

  async function submitStudentRating(user, targetStudentUid, ratingValue) {
    requireVerifiedStudent(user)
    if (!targetStudentUid) throw new Error('Target student is required.')
    if (user.uid === targetStudentUid) throw new Error('You cannot rate your own profile.')
    const ratingNum = Number(ratingValue)
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      throw new Error('Rating must be an integer between 1 and 5.')
    }

    const firestore = requireDatabase(await resolveDatabase(database))
    const ratingDocId = `${targetStudentUid}_${user.uid}`
    const ratingRef = doc(firestore, 'studentRatings', ratingDocId)

    const existingSnap = await getDoc(ratingRef)

    if (existingSnap.exists()) {
      await updateDoc(ratingRef, {
        ratingValue: ratingNum,
        updatedAt: serverTimestamp(),
      })
    } else {
      await setDoc(ratingRef, {
        targetStudentUid,
        raterUid: user.uid,
        ratingValue: ratingNum,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    }

    return getStudentRatingSummary(targetStudentUid)
  }

  return {
    getStudentRatingSummary,
    getUserRatingForStudent,
    submitStudentRating,
  }
}
