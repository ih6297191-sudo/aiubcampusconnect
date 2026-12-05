import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  doc,
  where,
} from 'firebase/firestore'

const AIUB_STUDENT_EMAIL_PATTERN = /^[^\s@]+@student\.aiub\.edu$/i

async function resolveDatabase(database) {
  if (database !== undefined) return database
  const { db } = await import('./firestore.js')
  return db
}

function requireVerifiedStudent(user) {
  if (!user?.uid) throw new Error('Sign in before using collaboration features.')
  if (user.emailVerified !== true || !AIUB_STUDENT_EMAIL_PATTERN.test(user.email || '')) {
    throw new Error('Only verified @student.aiub.edu accounts can use collaboration features.')
  }
}

export async function sendChatMessage(user, request, text, database) {
  requireVerifiedStudent(user)
  if (!request?.id) throw new Error('A help request is required.')
  if (request.requesterUid !== user.uid && request.helperUid !== user.uid) {
    throw new Error('Only help-request participants can send messages.')
  }
  const normalizedText = typeof text === 'string' ? text.trim() : ''
  if (!normalizedText || normalizedText.length > 1000) {
    throw new Error('Message text must be 1-1000 characters.')
  }
  const firestore = await resolveDatabase(database)
  await addDoc(collection(firestore, 'chatMessages'), {
    requestId: request.id,
    senderUid: user.uid,
    text: normalizedText,
    createdAt: serverTimestamp(),
  })
}

export async function getChatMessages(user, requestId, database) {
  requireVerifiedStudent(user)
  const firestore = await resolveDatabase(database)
  const snapshot = await getDocs(query(
    collection(firestore, 'chatMessages'),
    where('requestId', '==', requestId),
    orderBy('createdAt', 'asc'),
  ))
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
}

export async function scheduleSession(user, request, form, database) {
  requireVerifiedStudent(user)
  if (!request?.id || request.status !== 'accepted') {
    throw new Error('Only accepted help requests can be scheduled.')
  }
  if (request.requesterUid !== user.uid && request.helperUid !== user.uid) {
    throw new Error('Only help-request participants can schedule a session.')
  }
  const scheduledAt = form?.scheduledAt ? new Date(form.scheduledAt) : null
  const location = typeof form?.location === 'string' ? form.location.trim() : ''
  if (!scheduledAt || Number.isNaN(scheduledAt.getTime())) throw new Error('Choose a valid session date and time.')
  if (scheduledAt.getTime() <= Date.now()) throw new Error('Choose a future session date and time.')
  if (!location || location.length > 200) throw new Error('Add a meeting place or link of 1-200 characters.')
  const firestore = await resolveDatabase(database)
  await addDoc(collection(firestore, 'sessions'), {
    requestId: request.id,
    requesterUid: request.requesterUid,
    helperUid: request.helperUid,
    scheduledAt,
    location,
    status: 'scheduled',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function getMySessions(user, database) {
  requireVerifiedStudent(user)
  const firestore = await resolveDatabase(database)
  const [asRequester, asHelper] = await Promise.all([
    getDocs(query(collection(firestore, 'sessions'), where('requesterUid', '==', user.uid), orderBy('scheduledAt', 'desc'))),
    getDocs(query(collection(firestore, 'sessions'), where('helperUid', '==', user.uid), orderBy('scheduledAt', 'desc'))),
  ])
  const sessions = new Map()
  for (const snapshot of [asRequester, asHelper]) {
    snapshot.docs.forEach((item) => sessions.set(item.id, { id: item.id, ...item.data() }))
  }
  return [...sessions.values()].sort((a, b) => {
    const aTime = a.scheduledAt?.toMillis?.() || 0
    const bTime = b.scheduledAt?.toMillis?.() || 0
    return bTime - aTime
  })
}

export async function updateSession(user, session, status, database) {
  requireVerifiedStudent(user)
  if (session.requesterUid !== user.uid && session.helperUid !== user.uid) {
    throw new Error('Only session participants can update this session.')
  }
  if (!['scheduled', 'completed', 'cancelled'].includes(status)) throw new Error('Invalid session status.')
  const firestore = await resolveDatabase(database)
  await updateDoc(doc(firestore, 'sessions', session.id), {
    status,
    updatedAt: serverTimestamp(),
  })
}

export async function submitSessionFeedback(user, request, rating, comment, database) {
  requireVerifiedStudent(user)
  if (request.requesterUid !== user.uid) throw new Error('Only the requester can leave feedback.')
  if (request.status !== 'completed') throw new Error('Feedback can only be submitted after completion.')
  const numericRating = Number(rating)
  const normalizedComment = typeof comment === 'string' ? comment.trim() : ''
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new Error('Rating must be from 1 to 5.')
  }
  if (normalizedComment.length > 500) throw new Error('Feedback must be 500 characters or fewer.')
  const firestore = await resolveDatabase(database)
  await addDoc(collection(firestore, 'feedback'), {
    requestId: request.id,
    requesterUid: request.requesterUid,
    helperUid: request.helperUid,
    rating: numericRating,
    comment: normalizedComment,
    createdAt: serverTimestamp(),
  })
}
