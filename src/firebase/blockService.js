import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, where } from 'firebase/firestore'

const AIUB_STUDENT_EMAIL_PATTERN = /^[^\s@]+@student\.aiub\.edu$/i

async function resolveDatabase(database) {
  if (database !== undefined) return database
  const { db } = await import('./firestore.js')
  return db
}

function requireVerifiedStudent(user) {
  if (!user?.uid) throw new Error('Sign in before blocking users.')
  if (user.emailVerified !== true || !AIUB_STUDENT_EMAIL_PATTERN.test(user.email || '')) {
    throw new Error('Only verified @student.aiub.edu accounts can block users.')
  }
}

export async function blockStudent(user, blockedUid, database) {
  requireVerifiedStudent(user)
  if (!blockedUid || blockedUid === user.uid) throw new Error('Choose another student to block.')
  const firestore = await resolveDatabase(database)
  const existing = await getDocs(query(
    collection(firestore, 'blockedUsers'),
    where('blockerUid', '==', user.uid),
    where('blockedUid', '==', blockedUid),
  ))
  if (!existing.empty) return
  await addDoc(collection(firestore, 'blockedUsers'), {
    blockerUid: user.uid,
    blockedUid,
    createdAt: serverTimestamp(),
  })
}

export async function unblockStudent(user, blockedUid, database) {
  requireVerifiedStudent(user)
  const firestore = await resolveDatabase(database)
  const snapshot = await getDocs(query(
    collection(firestore, 'blockedUsers'),
    where('blockerUid', '==', user.uid),
    where('blockedUid', '==', blockedUid),
  ))
  await Promise.all(snapshot.docs.map((item) => deleteDoc(doc(firestore, 'blockedUsers', item.id))))
}

export async function isStudentBlocked(user, blockedUid, database) {
  requireVerifiedStudent(user)
  const firestore = await resolveDatabase(database)
  const snapshot = await getDocs(query(
    collection(firestore, 'blockedUsers'),
    where('blockerUid', '==', user.uid),
    where('blockedUid', '==', blockedUid),
  ))
  return !snapshot.empty
}
