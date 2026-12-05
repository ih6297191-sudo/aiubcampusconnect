import {
  collection,
  doc,
  getDocs,
  getDoc,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  where,
  writeBatch,
} from 'firebase/firestore'
import { normalizeProfileData } from './profileSchema.js'

const AIUB_STUDENT_EMAIL_PATTERN = /^[^\s@]+@student\.aiub\.edu$/i

function requireDatabase(database) {
  if (!database) throw new Error('Firebase Firestore is not configured.')
  return database
}

async function resolveDatabase(database) {
  if (database !== undefined) return database
  const { db } = await import('./firestore.js')
  return db
}

function requireVerifiedStudent(user) {
  if (!user?.uid) throw new Error('Sign in before accessing your student profile.')
  if (user.emailVerified !== true || !AIUB_STUDENT_EMAIL_PATTERN.test(user.email || '')) {
    throw new Error('Only verified @student.aiub.edu accounts can access student profiles.')
  }
}

export async function getMyProfile(user, database) {
  requireVerifiedStudent(user)
  const firestore = requireDatabase(await resolveDatabase(database))
  const profileRef = doc(firestore, 'users', user.uid)
  const snapshot = await getDoc(profileRef)
  return snapshot.exists() ? snapshot.data() : null
}

export async function saveMyProfile(user, profileData, database) {
  requireVerifiedStudent(user)
  if (typeof user.email !== 'string' || user.email.length === 0) {
    throw new Error('Your verified account must have an email address.')
  }

  const normalizedProfile = normalizeProfileData(profileData)
  const firestore = requireDatabase(await resolveDatabase(database))
  const userRef = doc(firestore, 'users', user.uid)
  const publicProfileRef = doc(firestore, 'publicProfiles', user.uid)
  const existingProfile = await getDoc(userRef)
  const batch = writeBatch(firestore)
  const { published, ...privateProfileFields } = normalizedProfile
  const userFields = {
    ...privateProfileFields,
    updatedAt: serverTimestamp(),
  }

  if (existingProfile.exists()) {
    batch.update(userRef, userFields)
  } else {
    batch.set(userRef, {
      ...userFields,
      email: user.email,
      createdAt: serverTimestamp(),
    })
  }

  batch.set(publicProfileRef, {
    displayName: normalizedProfile.displayName,
    department: normalizedProfile.department,
    academicYear: normalizedProfile.academicYear,
    offeredSkills: normalizedProfile.offeredSkills,
    published,
    updatedAt: serverTimestamp(),
  })

  await batch.commit()
  return getMyProfile(user, firestore)
}

export async function deleteMyProfileData(user, database) {
  requireVerifiedStudent(user)
  const firestore = requireDatabase(await resolveDatabase(database))
  const batch = writeBatch(firestore)
  batch.delete(doc(firestore, 'users', user.uid))
  batch.delete(doc(firestore, 'publicProfiles', user.uid))

  const ownedSkills = await getDocs(query(
    collection(firestore, 'skills'),
    where('ownerUid', '==', user.uid),
  ))
  for (const skill of ownedSkills.docs) {
    if (skill.data().moderationStatus === 'pending') {
      batch.delete(skill.ref)
    }
  }
  await batch.commit()
}

export async function getPublicProfile(studentId, database) {
  if (typeof studentId !== 'string' || studentId.length === 0) {
    throw new Error('A student ID is required to load a public profile.')
  }

  const firestore = requireDatabase(await resolveDatabase(database))
  const profileRef = doc(collection(firestore, 'publicProfiles'), studentId)
  const snapshot = await getDoc(profileRef)
  return snapshot.exists() ? snapshot.data() : null
}

export const PUBLIC_PROFILE_PAGE_SIZE = 20

export async function getPublishedProfilesPage(user, cursor = null, database) {
  requireVerifiedStudent(user)
  const firestore = requireDatabase(await resolveDatabase(database))
  const constraints = [
    where('published', '==', true),
    orderBy('updatedAt', 'desc'),
  ]
  if (cursor) constraints.push(startAfter(cursor))
  constraints.push(limit(PUBLIC_PROFILE_PAGE_SIZE))
  const profilesQuery = query(
    collection(firestore, 'publicProfiles'),
    ...constraints,
  )
  const snapshot = await getDocs(profilesQuery)
  return {
    profiles: snapshot.docs.map((profileDocument) => ({
      id: profileDocument.id,
      ...profileDocument.data(),
    })),
    cursor: snapshot.docs.at(-1) || null,
    hasMore: snapshot.size === PUBLIC_PROFILE_PAGE_SIZE,
  }
}
