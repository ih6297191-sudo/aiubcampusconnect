import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { SKILL_CATEGORIES } from '../data/skillCategories.js'

const AIUB_STUDENT_EMAIL_PATTERN = /^[^\s@]+@student\.aiub\.edu$/i
export const SKILL_FIELD_LIMITS = Object.freeze({
  titleMin: 3,
  titleMax: 80,
  descriptionMin: 10,
  descriptionMax: 500,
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
  if (!user?.uid) throw new Error('Sign in before managing skills.')
  if (user.emailVerified !== true || !AIUB_STUDENT_EMAIL_PATTERN.test(user.email || '')) {
    throw new Error('Only verified @student.aiub.edu accounts can manage skills.')
  }
}

export function getSkillFormData(form) {
  return {
    title: typeof form.title === 'string' ? form.title.trim() : '',
    description: typeof form.description === 'string' ? form.description.trim() : '',
    category: typeof form.category === 'string' ? form.category.trim() : '',
  }
}

export function validateSkillForm(form) {
  const data = getSkillFormData(form)
  const errors = {}
  if (data.title.length < SKILL_FIELD_LIMITS.titleMin
    || data.title.length > SKILL_FIELD_LIMITS.titleMax) {
    errors.title = `Title must be ${SKILL_FIELD_LIMITS.titleMin}-${SKILL_FIELD_LIMITS.titleMax} characters.`
  }
  if (data.description.length < SKILL_FIELD_LIMITS.descriptionMin
    || data.description.length > SKILL_FIELD_LIMITS.descriptionMax) {
    errors.description = `Description must be ${SKILL_FIELD_LIMITS.descriptionMin}-${SKILL_FIELD_LIMITS.descriptionMax} characters.`
  }
  if (!SKILL_CATEGORIES.includes(data.category)) {
    errors.category = 'Choose a skill category.'
  }
  return errors
}

function normalizeSkillForm(form) {
  const data = getSkillFormData(form)
  if (Object.keys(validateSkillForm(data)).length > 0) {
    throw new Error('Skill details are invalid. Review the highlighted fields.')
  }
  return data
}

function skillFromDocument(skillDocument) {
  return { id: skillDocument.id, ...skillDocument.data() }
}

export async function createSkill(user, form, database) {
  requireVerifiedStudent(user)
  const fields = normalizeSkillForm(form)
  const firestore = requireDatabase(await resolveDatabase(database))
  const skillReference = await addDoc(collection(firestore, 'skills'), {
    ownerUid: user.uid,
    ...fields,
    moderationStatus: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return { id: skillReference.id, ownerUid: user.uid, ...fields, moderationStatus: 'pending' }
}

export async function getMySkills(user, database) {
  requireVerifiedStudent(user)
  const firestore = requireDatabase(await resolveDatabase(database))
  const skillsQuery = query(
    collection(firestore, 'skills'),
    where('ownerUid', '==', user.uid),
    orderBy('createdAt', 'desc'),
  )
  const snapshot = await getDocs(skillsQuery)
  return snapshot.docs.map(skillFromDocument)
}

export async function updatePendingSkill(user, skillId, form, database) {
  requireVerifiedStudent(user)
  if (typeof skillId !== 'string' || !skillId) throw new Error('A skill ID is required.')
  const fields = normalizeSkillForm(form)
  const firestore = requireDatabase(await resolveDatabase(database))
  await updateDoc(doc(firestore, 'skills', skillId), {
    ...fields,
    updatedAt: serverTimestamp(),
  })
}

export async function deletePendingSkill(user, skillId, database) {
  requireVerifiedStudent(user)
  if (typeof skillId !== 'string' || !skillId) throw new Error('A skill ID is required.')
  const firestore = requireDatabase(await resolveDatabase(database))
  await deleteDoc(doc(firestore, 'skills', skillId))
}

export async function getApprovedSkillsForStudent(studentId, database) {
  if (typeof studentId !== 'string' || !studentId) {
    throw new Error('A student ID is required to load approved skills.')
  }
  const firestore = requireDatabase(await resolveDatabase(database))
  const skillsQuery = query(
    collection(firestore, 'skills'),
    where('ownerUid', '==', studentId),
    where('moderationStatus', '==', 'approved'),
    orderBy('createdAt', 'desc'),
  )
  const snapshot = await getDocs(skillsQuery)
  return snapshot.docs.map(skillFromDocument)
}

export async function getApprovedSkillsForOwners(user, ownerUids, database) {
  requireVerifiedStudent(user)
  if (!Array.isArray(ownerUids)) throw new Error('Student IDs must be provided as a list.')
  const uniqueOwnerUids = [...new Set(ownerUids)]
  if (uniqueOwnerUids.length === 0) return []
  if (uniqueOwnerUids.length > 30) {
    throw new Error('At most 30 student profiles can be loaded at once.')
  }
  const firestore = requireDatabase(await resolveDatabase(database))
  const skillsQuery = query(
    collection(firestore, 'skills'),
    where('ownerUid', 'in', uniqueOwnerUids),
    where('moderationStatus', '==', 'approved'),
  )
  const snapshot = await getDocs(skillsQuery)
  return snapshot.docs.map(skillFromDocument)
}
