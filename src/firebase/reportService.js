import { addDoc, collection, serverTimestamp } from 'firebase/firestore'

const AIUB_STUDENT_EMAIL_PATTERN = /^[^\s@]+@student\.aiub\.edu$/i
export const REPORT_CATEGORIES = Object.freeze([
  'Spam or misleading',
  'Harassment or bullying',
  'Inappropriate content',
  'Safety concern',
  'Other',
])

async function resolveDatabase(database) {
  if (database !== undefined) return database
  const { db } = await import('./firestore.js')
  return db
}

function requireVerifiedStudent(user) {
  if (!user?.uid) throw new Error('Sign in before submitting a report.')
  if (user.emailVerified !== true || !AIUB_STUDENT_EMAIL_PATTERN.test(user.email || '')) {
    throw new Error('Only verified @student.aiub.edu accounts can submit reports.')
  }
}

export function validateReport(form) {
  const details = typeof form.details === 'string' ? form.details.trim() : ''
  const errors = {}
  if (form.targetType !== 'student' && form.targetType !== 'helpRequest') {
    errors.targetType = 'The report target is invalid.'
  }
  if (typeof form.targetId !== 'string' || !form.targetId) {
    errors.targetId = 'The report target is missing.'
  }
  if (!REPORT_CATEGORIES.includes(form.category)) {
    errors.category = 'Choose a report category.'
  }
  if (!details || details.length > 500) {
    errors.details = 'Add details between 1 and 500 characters.'
  }
  return errors
}

export async function submitReport(user, form, database) {
  requireVerifiedStudent(user)
  const errors = validateReport(form)
  if (Object.keys(errors).length > 0) {
    throw new Error('Report details are invalid. Review the highlighted fields.')
  }
  const firestore = await resolveDatabase(database)
  if (!firestore) throw new Error('Firebase Firestore is not configured.')
  const report = {
    reporterUid: user.uid,
    targetType: form.targetType,
    targetId: form.targetId,
    category: form.category,
    details: form.details.trim(),
    status: 'open',
    createdAt: serverTimestamp(),
  }
  const reportReference = await addDoc(collection(firestore, 'reports'), report)
  return { id: reportReference.id, ...report }
}
