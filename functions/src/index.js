export {}
import { initializeApp } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore'
import { beforeUserDeleted } from 'firebase-functions/v2/identity'

initializeApp()
const db = getFirestore()

export const onHelpRequestCreated = onDocumentCreated('helpRequests/{requestId}', async (event) => {
  const request = event.data?.data()
  if (!request) return
  await db.collection('notifications').add({
    recipientUid: request.helperUid,
    type: 'helpRequest',
    requestId: event.params.requestId,
    message: 'A student sent you a help request.',
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  })
})

export const onHelpRequestUpdated = onDocumentUpdated('helpRequests/{requestId}', async (event) => {
  const before = event.data?.before?.data()
  const after = event.data?.after?.data()
  if (!before || !after || before.status === after.status) return
  const statusMessage = after.status === 'accepted'
    ? 'Your help request was accepted.'
    : after.status === 'declined'
      ? 'Your help request was declined.'
      : after.status === 'completed'
        ? 'Your help request was marked completed.'
        : 'Your help request was cancelled.'
  await db.collection('notifications').add({
    recipientUid: after.requesterUid,
    type: 'helpRequestStatus',
    requestId: event.params.requestId,
    message: statusMessage,
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  })
})

export const onSkillUpdated = onDocumentUpdated('skills/{skillId}', async (event) => {
  const before = event.data?.before?.data()
  const after = event.data?.after?.data()
  if (!before || !after || before.moderationStatus === after.moderationStatus) return
  if (!['approved', 'rejected'].includes(after.moderationStatus)) return
  await db.collection('notifications').add({
    recipientUid: after.ownerUid,
    type: 'skillModeration',
    skillId: event.params.skillId,
    message: after.moderationStatus === 'approved'
      ? 'Your skill listing was approved.'
      : 'Your skill listing was rejected.',
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  })
})

export const onChatMessageCreated = onDocumentCreated('chatMessages/{messageId}', async (event) => {
  const message = event.data?.data()
  if (!message) return
  const requestSnapshot = await db.collection('helpRequests').doc(message.requestId).get()
  if (!requestSnapshot.exists) return
  const request = requestSnapshot.data()
  const recipientUid = message.senderUid === request.requesterUid
    ? request.helperUid
    : request.requesterUid
  await db.collection('notifications').add({
    recipientUid,
    type: 'chatMessage',
    requestId: message.requestId,
    message: 'You received a new chat message.',
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  })
})

export const onSessionCreated = onDocumentCreated('sessions/{sessionId}', async (event) => {
  const session = event.data?.data()
  if (!session) return
  await Promise.all([
    db.collection('notifications').add({
      recipientUid: session.requesterUid,
      type: 'sessionScheduled',
      sessionId: event.params.sessionId,
      message: 'A learning session was scheduled.',
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    }),
    db.collection('notifications').add({
      recipientUid: session.helperUid,
      type: 'sessionScheduled',
      sessionId: event.params.sessionId,
      message: 'A learning session was scheduled.',
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    }),
  ])
})

export const cleanupDeletedUser = beforeUserDeleted(async (event) => {
  const uid = event.data?.uid
  if (!uid) return
  const [profile, publicProfile, skills, blocked, notifications] = await Promise.all([
    db.collection('users').doc(uid).get(),
    db.collection('publicProfiles').doc(uid).get(),
    db.collection('skills').where('ownerUid', '==', uid).get(),
    db.collection('blockedUsers').where('blockerUid', '==', uid).get(),
    db.collection('notifications').where('recipientUid', '==', uid).get(),
  ])
  const batch = db.batch()
  if (profile.exists) batch.delete(profile.ref)
  if (publicProfile.exists) batch.delete(publicProfile.ref)
  skills.forEach((doc) => batch.delete(doc.ref))
  blocked.forEach((doc) => batch.delete(doc.ref))
  notifications.forEach((doc) => batch.delete(doc.ref))
  await batch.commit()
})
