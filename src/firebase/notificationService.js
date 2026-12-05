import { collection, doc, getDocs, orderBy, query, updateDoc, where } from 'firebase/firestore'

const AIUB_STUDENT_EMAIL_PATTERN = /^[^\s@]+@student\.aiub\.edu$/i

async function resolveDatabase(database) {
  if (database !== undefined) return database
  const { db } = await import('./firestore.js')
  return db
}

function requireVerifiedStudent(user) {
  if (!user?.uid) throw new Error('Sign in before loading notifications.')
  if (user.emailVerified !== true || !AIUB_STUDENT_EMAIL_PATTERN.test(user.email || '')) {
    throw new Error('Only verified @student.aiub.edu accounts can load notifications.')
  }
}

export async function getMyNotifications(user, database) {
  requireVerifiedStudent(user)
  const firestore = await resolveDatabase(database)
  const snapshot = await getDocs(query(
    collection(firestore, 'notifications'),
    where('recipientUid', '==', user.uid),
    orderBy('createdAt', 'desc'),
  ))
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
}

export async function markNotificationRead(user, notificationId, database) {
  requireVerifiedStudent(user)
  const firestore = await resolveDatabase(database)
  await updateDoc(doc(firestore, 'notifications', notificationId), { read: true })
}
