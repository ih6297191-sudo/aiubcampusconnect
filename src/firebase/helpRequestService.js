import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  doc,
} from 'firebase/firestore'

const AIUB_STUDENT_EMAIL_PATTERN = /^[^\s@]+@student\.aiub\.edu$/i
export const HELP_REQUEST_LIMITS = Object.freeze({
  titleMin: 3,
  titleMax: 100,
  descriptionMin: 10,
  descriptionMax: 600,
  contactNoteMax: 200,
})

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
  if (!user?.uid) throw new Error('Sign in before using help requests.')
  if (user.emailVerified !== true || !AIUB_STUDENT_EMAIL_PATTERN.test(user.email || '')) {
    throw new Error('Only verified @student.aiub.edu accounts can use help requests.')
  }
}

export function validateHelpRequest(form) {
  const title = typeof form.title === 'string' ? form.title.trim() : ''
  const description = typeof form.description === 'string' ? form.description.trim() : ''
  const errors = {}
  if (title.length < HELP_REQUEST_LIMITS.titleMin || title.length > HELP_REQUEST_LIMITS.titleMax) {
    errors.title = `Title must be ${HELP_REQUEST_LIMITS.titleMin}-${HELP_REQUEST_LIMITS.titleMax} characters.`
  }
  if (description.length < HELP_REQUEST_LIMITS.descriptionMin
    || description.length > HELP_REQUEST_LIMITS.descriptionMax) {
    errors.description = `Description must be ${HELP_REQUEST_LIMITS.descriptionMin}-${HELP_REQUEST_LIMITS.descriptionMax} characters.`
  }
  return errors
}

function normalizeHelpRequest(form) {
  const errors = validateHelpRequest(form)
  if (Object.keys(errors).length > 0) {
    throw new Error('Request details are invalid. Review the highlighted fields.')
  }
  return {
    title: form.title.trim(),
    description: form.description.trim(),
  }
}

export async function createHelpRequest(user, form, database) {
  requireVerifiedStudent(user)
  if (typeof form.helperUid !== 'string' || form.helperUid.length === 0) {
    throw new Error('A helper is required.')
  }
  if (form.helperUid === user.uid) {
    throw new Error('You cannot request help from yourself.')
  }
  if (form.skillId !== undefined && typeof form.skillId !== 'string') {
    throw new Error('The selected skill is invalid.')
  }
  const skillId = form.skillId || ''
  const normalizedForm = normalizeHelpRequest(form)
  const firestore = requireDatabase(await resolveDatabase(database))
  const [outgoingBlocks, incomingBlocks] = await Promise.all([
    getDocs(query(
      collection(firestore, 'blockedUsers'),
      where('blockerUid', '==', user.uid),
      where('blockedUid', '==', form.helperUid),
    )),
    getDocs(query(
      collection(firestore, 'blockedUsers'),
      where('blockerUid', '==', form.helperUid),
      where('blockedUid', '==', user.uid),
    )),
  ])
  if (!outgoingBlocks.empty || !incomingBlocks.empty) {
    throw new Error('This request cannot be sent because one of the students has blocked the other.')
  }
  const requestReference = await addDoc(collection(firestore, 'helpRequests'), {
    requesterUid: user.uid,
    helperUid: form.helperUid,
    skillId,
    ...normalizedForm,
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return { id: requestReference.id, requesterUid: user.uid, helperUid: form.helperUid, skillId, ...normalizedForm, status: 'open' }
}

export async function getMyHelpRequests(user, direction, database) {
  requireVerifiedStudent(user)
  if (direction !== 'sent' && direction !== 'received') {
    throw new Error('Choose sent or received help requests.')
  }
  const firestore = requireDatabase(await resolveDatabase(database))
  const participantField = direction === 'sent' ? 'requesterUid' : 'helperUid'
  const requestsQuery = query(
    collection(firestore, 'helpRequests'),
    where(participantField, '==', user.uid),
    orderBy('createdAt', 'desc'),
  )
  const snapshot = await getDocs(requestsQuery)
  return snapshot.docs.map((requestDocument) => ({
    id: requestDocument.id,
    ...requestDocument.data(),
  }))
}

export async function transitionHelpRequest(user, request, status, contactNote = '', database) {
  requireVerifiedStudent(user)
  const isHelper = request?.helperUid === user.uid
  const isRequester = request?.requesterUid === user.uid
  const helperTransition = isHelper && (
    (request.status === 'open' && ['accepted', 'declined'].includes(status))
    || (request.status === 'accepted' && status === 'completed')
  )
  const requesterTransition = isRequester && request.status === 'open' && status === 'cancelled'
  if (!helperTransition && !requesterTransition) {
    throw new Error('This help request can no longer be updated by your account.')
  }

  const normalizedNote = typeof contactNote === 'string' ? contactNote.trim() : ''
  if (normalizedNote.length > HELP_REQUEST_LIMITS.contactNoteMax) {
    throw new Error(`Contact note must be ${HELP_REQUEST_LIMITS.contactNoteMax} characters or fewer.`)
  }
  if (normalizedNote && !(isHelper && request.status === 'open' && status === 'accepted')) {
    throw new Error('A contact note can only be provided when accepting a request.')
  }

  const firestore = requireDatabase(await resolveDatabase(database))
  const update = {
    status,
    updatedAt: serverTimestamp(),
  }
  if (normalizedNote) update.helperContactNote = normalizedNote
  await updateDoc(doc(firestore, 'helpRequests', request.id), update)
}
