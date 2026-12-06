import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, beforeEach, test } from 'node:test'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import {
  getMyProfile,
  getPublicProfile,
  getPublishedProfilesPage,
  saveMyProfile,
} from '../src/firebase/profileService.js'
import {
  createHelpRequest,
  getMyHelpRequests,
  transitionHelpRequest,
  validateHelpRequest,
} from '../src/firebase/helpRequestService.js'
import { REPORT_CATEGORIES, submitReport, validateReport } from '../src/firebase/reportService.js'
import {
  createSkill,
  getApprovedSkillsForOwners,
  getApprovedSkillsForStudent,
  getMySkills,
  validateSkillForm,
} from '../src/firebase/skillService.js'
import {
  profileFormToData,
  validateProfileData,
} from '../src/firebase/profileSchema.js'

const projectId = 'demo-campusconnect'
const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8')
const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: {
    host: '127.0.0.1',
    port: 8081,
    rules,
  },
})

const validProfile = (email) => ({
  displayName: 'Campus Student',
  email,
  department: 'Computer Science',
  academicYear: '2nd year',
  learningGoals: ['React'],
  offeredSkills: ['Python'],
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
})

function verifiedStudent(uid, displayName = 'Campus Student') {
  return {
    uid,
    email: `${uid}@student.aiub.edu`,
    emailVerified: true,
    displayName,
  }
}

const validPublicProfile = (published = true) => ({
  displayName: 'Campus Student',
  department: 'Computer Science',
  academicYear: '2nd year',
  offeredSkills: ['Python'],
  published,
  updatedAt: serverTimestamp(),
})

const validSkill = (ownerUid, moderationStatus = 'pending') => ({
  ownerUid,
  title: 'Python study sessions',
  description: 'Learn Python fundamentals with a classmate.',
  category: 'Programming',
  moderationStatus,
  createdAt: new Date(),
  updatedAt: new Date(),
})

const skillWriteData = (overrides = {}) => ({
  ...validSkill('skill-owner'),
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...overrides,
})

const validHelpRequest = (requesterUid, helperUid, status = 'open') => ({
  requesterUid,
  helperUid,
  skillId: '',
  title: 'Help me study React',
  description: 'Could we review component state together?',
  status,
  createdAt: new Date(),
  updatedAt: new Date(),
})

const editableProfile = {
  displayName: 'Updated Student',
  department: 'Computer Science',
  academicYear: '3rd year',
  learningGoals: ['React', 'Accessibility'],
  offeredSkills: ['Python', 'Figma'],
  published: true,
}

before(async () => {
  await testEnv.clearFirestore()
})

beforeEach(async () => {
  await testEnv.clearFirestore()
})

after(async () => {
  await testEnv.cleanup()
})

test('verified AIUB students can create and read only their own profile', async () => {
  const student = testEnv.authenticatedContext('student-1', {
    email: 'student@student.aiub.edu',
    email_verified: true,
  })
  const ownProfile = doc(student.firestore(), 'users/student-1')

  await assertSucceeds(setDoc(ownProfile, validProfile('student@student.aiub.edu')))
  await assertSucceeds(getDoc(ownProfile))
  await assertFails(getDoc(doc(student.firestore(), 'users/student-2')))
})

test('unverified or non-AIUB accounts cannot create private student profiles', async () => {
  const unverified = testEnv.authenticatedContext('student-1', {
    email: 'student@student.aiub.edu',
    email_verified: false,
  })
  const otherDomain = testEnv.authenticatedContext('student-2', {
    email: 'student@example.com',
    email_verified: true,
  })

  await assertFails(setDoc(
    doc(unverified.firestore(), 'users/student-1'),
    validProfile('student@student.aiub.edu'),
  ))
  await assertFails(setDoc(
    doc(otherDomain.firestore(), 'users/student-2'),
    validProfile('student@example.com'),
  ))
})

test('public profiles require verified-student, owner, or active-admin access', async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'publicProfiles/published-student'), validPublicProfile(true))
    await setDoc(doc(context.firestore(), 'publicProfiles/private-student'), validPublicProfile(false))
    await setDoc(doc(context.firestore(), 'adminUsers/admin-1'), { active: true })
  })

  const anonymous = testEnv.unauthenticatedContext()
  await assertFails(getDoc(doc(anonymous.firestore(), 'publicProfiles/published-student')))

  const verifiedStudentContext = testEnv.authenticatedContext('viewer-1', {
    email: 'viewer@student.aiub.edu',
    email_verified: true,
  })
  const publicProfile = await getPublicProfile('published-student', verifiedStudentContext.firestore())
  assert.equal(publicProfile.displayName, 'Campus Student')
  const publishedProfiles = await getPublishedProfilesPage(
    { ...verifiedStudent('viewer-1'), email: 'viewer@student.aiub.edu' },
    null,
    verifiedStudentContext.firestore(),
  )
  assert.deepEqual(publishedProfiles.profiles.map((profile) => profile.id), ['published-student'])
  assert.equal(publishedProfiles.hasMore, false)
  await assertSucceeds(getDoc(doc(verifiedStudentContext.firestore(), 'publicProfiles/published-student')))
  await assertFails(getDoc(doc(verifiedStudentContext.firestore(), 'publicProfiles/private-student')))

  const unverifiedOwner = testEnv.authenticatedContext('private-student', {
    email: 'private@student.aiub.edu',
    email_verified: false,
  })
  await assertSucceeds(getDoc(doc(unverifiedOwner.firestore(), 'publicProfiles/private-student')))
  await assertFails(getDoc(doc(unverifiedOwner.firestore(), 'publicProfiles/published-student')))

  const admin = testEnv.authenticatedContext('admin-1', { admin: true })
  await assertSucceeds(getDoc(doc(admin.firestore(), 'publicProfiles/private-student')))
})

test('published profile pagination returns at most 20 results and continues after the last document', async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    for (let index = 0; index < 21; index += 1) {
      await setDoc(doc(context.firestore(), `publicProfiles/student-${index}`), {
        ...validPublicProfile(true),
        updatedAt: new Date(index * 1000),
      })
    }
  })

  const viewer = testEnv.authenticatedContext('viewer-1', {
    email: 'viewer@student.aiub.edu',
    email_verified: true,
  })
  const user = { ...verifiedStudent('viewer-1'), email: 'viewer@student.aiub.edu' }
  const firstPage = await getPublishedProfilesPage(user, null, viewer.firestore())
  const secondPage = await getPublishedProfilesPage(user, firstPage.cursor, viewer.firestore())

  assert.equal(firstPage.profiles.length, 20)
  assert.equal(firstPage.hasMore, true)
  assert.equal(secondPage.profiles.length, 1)
  assert.equal(secondPage.hasMore, false)
  assert.equal(new Set([
    ...firstPage.profiles.map(({ id }) => id),
    ...secondPage.profiles.map(({ id }) => id),
  ]).size, 21)
})

test('verified students can submit exact pending skill records and list only their own', async () => {
  const student = testEnv.authenticatedContext('skill-owner', {
    email: 'skill-owner@student.aiub.edu',
    email_verified: true,
  })
  const user = verifiedStudent('skill-owner')
  const form = {
    title: 'Python study sessions',
    description: 'Learn Python fundamentals with a classmate.',
    category: 'Programming',
  }
  const created = await createSkill(user, form, student.firestore())
  const saved = (await getDoc(doc(student.firestore(), `skills/${created.id}`))).data()
  const mySkills = await getMySkills(user, student.firestore())

  assert.deepEqual(Object.keys(saved).sort(), [
    'category',
    'createdAt',
    'description',
    'moderationStatus',
    'ownerUid',
    'title',
    'updatedAt',
  ])
  assert.equal(saved.ownerUid, user.uid)
  assert.equal(saved.moderationStatus, 'pending')
  assert.equal(mySkills[0].id, created.id)
  assert.ok(saved.createdAt)
  assert.ok(saved.updatedAt)
})

test('skill form validation enforces title, description, and shared categories', () => {
  assert.deepEqual(validateSkillForm({
    title: 'Python',
    description: 'Learn Python fundamentals.',
    category: 'Programming',
  }), {})
  assert.ok(validateSkillForm({
    title: 'Py',
    description: 'Too short',
    category: 'Unknown',
  }).title)
  assert.ok(validateSkillForm({
    title: 'T'.repeat(81),
    description: 'D'.repeat(501),
    category: 'Programming',
  }).description)
})

test('Firestore rules reject skill writes with missing, malformed, or extra fields', async () => {
  const student = testEnv.authenticatedContext('skill-owner', {
    email: 'skill-owner@student.aiub.edu',
    email_verified: true,
  })
  const firestore = student.firestore()
  const missingTitle = skillWriteData()
  delete missingTitle.title

  const invalidSkills = [
    missingTitle,
    skillWriteData({ title: 42 }),
    skillWriteData({ title: 'AB' }),
    skillWriteData({ title: 'T'.repeat(81) }),
    skillWriteData({ description: 'Too short' }),
    skillWriteData({ description: 'D'.repeat(501) }),
    skillWriteData({ category: 'Unknown' }),
    skillWriteData({ unexpected: true }),
  ]

  for (const [index, skill] of invalidSkills.entries()) {
    await assertFails(setDoc(doc(firestore, `skills/invalid-${index}`), skill))
  }
})

test('Firestore rules accept skill title and description boundary values', async () => {
  const student = testEnv.authenticatedContext('skill-owner', {
    email: 'skill-owner@student.aiub.edu',
    email_verified: true,
  })
  const firestore = student.firestore()
  const boundarySkills = [
    skillWriteData({ title: 'T'.repeat(3), description: 'D'.repeat(10) }),
    skillWriteData({ title: 'T'.repeat(80), description: 'D'.repeat(500) }),
  ]

  for (const [index, skill] of boundarySkills.entries()) {
    await assertSucceeds(setDoc(doc(firestore, `skills/boundary-${index}`), skill))
  }
})

test('Firestore rules reject pending skill updates that remove or corrupt fields', async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'skills/update-validation'), validSkill('skill-owner'))
  })

  const owner = testEnv.authenticatedContext('skill-owner', {
    email: 'skill-owner@student.aiub.edu',
    email_verified: true,
  })
  const skillReference = doc(owner.firestore(), 'skills/update-validation')

  await assertFails(updateDoc(skillReference, {
    title: deleteField(),
    updatedAt: serverTimestamp(),
  }))
  await assertFails(updateDoc(skillReference, {
    description: 42,
    updatedAt: serverTimestamp(),
  }))
  await assertFails(updateDoc(skillReference, {
    createdAt: new Date(0),
    updatedAt: serverTimestamp(),
  }))
  await assertFails(updateDoc(skillReference, {
    ownerUid: 'another-student',
    updatedAt: serverTimestamp(),
  }))
})

test('owners can read their own pending skills while another student cannot', async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'skills/pending-skill'), validSkill('skill-owner'))
  })

  const owner = testEnv.authenticatedContext('skill-owner', {
    email: 'skill-owner@student.aiub.edu',
    email_verified: true,
  })
  const otherStudent = testEnv.authenticatedContext('other-student', {
    email: 'other-student@student.aiub.edu',
    email_verified: true,
  })

  await assertSucceeds(getDoc(doc(owner.firestore(), 'skills/pending-skill')))
  await assertSucceeds(getDocs(query(
    collection(owner.firestore(), 'skills'),
    where('ownerUid', '==', 'skill-owner'),
  )))
  await assertFails(getDoc(doc(otherStudent.firestore(), 'skills/pending-skill')))
  await assertFails(getDocs(query(
    collection(otherStudent.firestore(), 'skills'),
    where('ownerUid', '==', 'skill-owner'),
  )))
})

test('anonymous users cannot read approved skills but verified students can', async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'skills/approved-skill'), validSkill('skill-owner', 'approved'))
  })

  const anonymous = testEnv.unauthenticatedContext()
  const viewer = testEnv.authenticatedContext('skill-viewer', {
    email: 'skill-viewer@student.aiub.edu',
    email_verified: true,
  })
  await assertFails(getDoc(doc(anonymous.firestore(), 'skills/approved-skill')))
  await assertSucceeds(getDoc(doc(viewer.firestore(), 'skills/approved-skill')))
  const approvedSkills = await getApprovedSkillsForStudent('skill-owner', viewer.firestore())
  assert.deepEqual(approvedSkills.map(({ id }) => id), ['approved-skill'])
  const skillsForExplore = await getApprovedSkillsForOwners(
    verifiedStudent('skill-viewer'),
    ['skill-owner'],
    viewer.firestore(),
  )
  assert.deepEqual(skillsForExplore.map(({ id }) => id), ['approved-skill'])
})

test('students cannot approve their own pending skills', async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'skills/self-approved'), validSkill('skill-owner'))
  })

  const owner = testEnv.authenticatedContext('skill-owner', {
    email: 'skill-owner@student.aiub.edu',
    email_verified: true,
  })
  await assertFails(updateDoc(doc(owner.firestore(), 'skills/self-approved'), {
    moderationStatus: 'approved',
    updatedAt: serverTimestamp(),
  }))
})

test('public profile writes enforce their exact field shape and list limits', async () => {
  const student = testEnv.authenticatedContext('student-1', {
    email: 'student-1@student.aiub.edu',
    email_verified: true,
  })
  const reference = doc(student.firestore(), 'publicProfiles/student-1')

  await assertSucceeds(setDoc(reference, validPublicProfile()))
  await assertFails(setDoc(reference, {
    ...validPublicProfile(),
    email: 'student-1@student.aiub.edu',
  }))
  await assertFails(setDoc(reference, {
    ...validPublicProfile(),
    displayName: 'A',
  }))
  await assertFails(setDoc(reference, {
    ...validPublicProfile(),
    offeredSkills: Array.from({ length: 21 }, () => 'Python'),
  }))
  await assertFails(setDoc(reference, {
    ...validPublicProfile(),
    offeredSkills: ['   '],
  }))
})

test('Firestore rules reject malformed profile fields and list entries', async () => {
  const email = 'student-1@student.aiub.edu'
  const student = testEnv.authenticatedContext('student-1', {
    email,
    email_verified: true,
  })
  const profileReference = doc(student.firestore(), 'users/student-1')
  const invalidFields = [
    { displayName: 42 },
    { displayName: '   ' },
    { displayName: ' A' },
    { displayName: 'A ' },
    { displayName: '\u00a0A' },
    { displayName: 'A\u3000' },
    { displayName: '\ufeffA' },
    { displayName: 'D'.repeat(81) },
    { email: 42 },
    { department: 42 },
    { department: 'D'.repeat(121) },
    { department: '   ' },
    { academicYear: false },
    { academicYear: 'Y'.repeat(41) },
    { academicYear: '   ' },
    { learningGoals: 'React' },
    { learningGoals: [42] },
    { learningGoals: [''] },
    { learningGoals: ['   '] },
    { learningGoals: ['G'.repeat(121)] },
    { learningGoals: [`${'G'.repeat(120)}\nH`] },
    { learningGoals: Array.from({ length: 21 }, () => 'React') },
    { offeredSkills: [false] },
    { offeredSkills: [`${'S'.repeat(120)}\nK`] },
    { createdAt: 'not a timestamp' },
    { updatedAt: 'not a timestamp' },
    { uid: 'another-student' },
  ]

  for (const invalidField of invalidFields) {
    await assertFails(setDoc(profileReference, {
      ...validProfile(email),
      ...invalidField,
    }))
  }

  const oversizedEmail = `${'a'.repeat(240)}@student.aiub.edu`
  const longEmailStudent = testEnv.authenticatedContext('long-email-student', {
    email: oversizedEmail,
    email_verified: true,
  })
  await assertFails(setDoc(
    doc(longEmailStudent.firestore(), 'users/long-email-student'),
    validProfile(oversizedEmail),
  ))
})

test('Firestore rules accept profile values at the allowed field limits', async () => {
  const email = 'student-1@student.aiub.edu'
  const student = testEnv.authenticatedContext('student-1', {
    email,
    email_verified: true,
  })
  const listValues = Array.from({ length: 20 }, () => 'G'.repeat(120))

  await assertSucceeds(setDoc(
    doc(student.firestore(), 'users/student-1'),
    {
      ...validProfile(email),
      displayName: 'D'.repeat(80),
      department: 'D'.repeat(120),
      academicYear: 'Y'.repeat(40),
      learningGoals: listValues,
      offeredSkills: listValues,
    },
  ))
})

test('profile saving creates exact private and public documents atomically', async () => {
  const student = testEnv.authenticatedContext('student-1', {
    email: 'student-1@student.aiub.edu',
    email_verified: true,
  })
  const user = verifiedStudent('student-1', 'Amina Rahman')
  const firestore = student.firestore()

  assert.equal(await getMyProfile(user, firestore), null)
  const profile = await saveMyProfile(user, {
    displayName: 'Amina Rahman',
    department: '',
    academicYear: '',
    learningGoals: [],
    offeredSkills: [],
  }, firestore)
  const publicProfile = (await getDoc(doc(firestore, 'publicProfiles/student-1'))).data()

  assert.deepEqual(Object.keys(profile).sort(), [
    'academicYear',
    'createdAt',
    'department',
    'displayName',
    'email',
    'learningGoals',
    'offeredSkills',
    'updatedAt',
  ])
  assert.equal(profile.displayName, 'Amina Rahman')
  assert.equal(profile.email, user.email)
  assert.deepEqual(profile.learningGoals, [])
  assert.deepEqual(profile.offeredSkills, [])
  assert.ok(profile.createdAt)
  assert.ok(profile.updatedAt)
  assert.deepEqual(Object.keys(publicProfile).sort(), [
    'academicYear',
    'department',
    'displayName',
    'offeredSkills',
    'published',
    'updatedAt',
  ])
  assert.equal(publicProfile.published, false)
})

test('profile saving preserves the existing private document fields', async () => {
  const student = testEnv.authenticatedContext('student-1', {
    email: 'student-1@student.aiub.edu',
    email_verified: true,
  })
  const user = verifiedStudent('student-1', 'New Auth Name')
  const profileReference = doc(student.firestore(), 'users/student-1')
  const existingProfile = {
    ...validProfile(user.email),
    displayName: 'Existing Profile Name',
    department: 'Business Administration',
    learningGoals: ['Public speaking'],
  }
  await assertSucceeds(setDoc(profileReference, existingProfile))

  const loadedProfile = await saveMyProfile(user, editableProfile, student.firestore())

  assert.equal(loadedProfile.displayName, editableProfile.displayName)
  assert.equal(loadedProfile.department, editableProfile.department)
  assert.deepEqual(loadedProfile.learningGoals, editableProfile.learningGoals)
})

test('profile updates change only editable fields and preserve email and createdAt', async () => {
  const student = testEnv.authenticatedContext('student-1', {
    email: 'student-1@student.aiub.edu',
    email_verified: true,
  })
  const user = verifiedStudent('student-1')
  await saveMyProfile(user, editableProfile, student.firestore())
  const before = await getMyProfile(user, student.firestore())

  const nextProfile = { ...editableProfile, displayName: 'Updated Student Again' }
  const after = await saveMyProfile(user, nextProfile, student.firestore())
  const publicProfile = (await getDoc(doc(student.firestore(), 'publicProfiles/student-1'))).data()

  assert.equal(after.displayName, nextProfile.displayName)
  assert.equal(after.department, nextProfile.department)
  assert.equal(after.academicYear, editableProfile.academicYear)
  assert.deepEqual(after.learningGoals, editableProfile.learningGoals)
  assert.deepEqual(after.offeredSkills, editableProfile.offeredSkills)
  assert.equal(after.email, user.email)
  assert.equal(after.createdAt.toMillis(), before.createdAt.toMillis())
  assert.ok(after.updatedAt.toMillis() >= before.updatedAt.toMillis())
  assert.equal(publicProfile.published, true)
})

test('profile input conversion and validation reject invalid data', async () => {
  const parsed = profileFormToData({
    displayName: '  Campus Student  ',
    department: 'Computer Science',
    academicYear: '2nd year',
    learningGoals: 'React\nAccessibility ',
    offeredSkills: 'Python\nFigma',
  })
  assert.deepEqual(parsed, {
    displayName: 'Campus Student',
    department: 'Computer Science',
    academicYear: '2nd year',
    learningGoals: ['React', 'Accessibility'],
    offeredSkills: ['Python', 'Figma'],
    published: false,
  })

  const invalidProfile = {
    ...editableProfile,
    displayName: '',
    learningGoals: Array.from({ length: 21 }, (_, index) => `Goal ${index}`),
  }
  const errors = validateProfileData(invalidProfile)
  assert.ok(errors.displayName)
  assert.ok(errors.learningGoals)
  assert.ok(validateProfileData({
    ...editableProfile,
    displayName: ' Updated Student ',
  }).displayName)
  assert.ok(validateProfileData({
    ...editableProfile,
    displayName: '\u00a0Updated Student',
  }).displayName)
  assert.ok(validateProfileData({
    ...editableProfile,
    offeredSkills: ['S'.repeat(121)],
  }).offeredSkills)
  assert.ok(validateProfileData({
    ...editableProfile,
    learningGoals: [''],
  }).learningGoals)
  assert.deepEqual(profileFormToData({
    displayName: 'Campus Student',
    department: '',
    academicYear: '',
    learningGoals: 'React\n\nAccessibility',
    offeredSkills: '',
  }).learningGoals, ['React', '', 'Accessibility'])

  const student = testEnv.authenticatedContext('student-1', {
    email: 'student-1@student.aiub.edu',
    email_verified: true,
  })
  await assert.rejects(
    saveMyProfile(verifiedStudent('student-1'), invalidProfile, student.firestore()),
    /Profile details are invalid/,
  )
})

test('unauthenticated and unverified profile access is rejected', async () => {
  const unauthenticated = testEnv.unauthenticatedContext()
  await assertFails(getDoc(doc(unauthenticated.firestore(), 'users/student-1')))

  const student = testEnv.authenticatedContext('student-1', {
    email: 'student-1@student.aiub.edu',
    email_verified: false,
  })
  await assert.rejects(
    getMyProfile({
      uid: 'student-1',
      email: 'student-1@student.aiub.edu',
      emailVerified: false,
    }, student.firestore()),
    /Only verified/,
  )
})

test('a student cannot load or update another user profile through the repository', async () => {
  const victim = testEnv.authenticatedContext('student-1', {
    email: 'student-1@student.aiub.edu',
    email_verified: true,
  })
  const victimUser = verifiedStudent('student-1')
  await assertSucceeds(setDoc(
    doc(victim.firestore(), 'users/student-1'),
    validProfile(victimUser.email),
  ))

  const attacker = testEnv.authenticatedContext('student-2', {
    email: 'student-2@student.aiub.edu',
    email_verified: true,
  })

  await assertFails(getMyProfile(victimUser, attacker.firestore()))
  await assertFails(saveMyProfile(victimUser, editableProfile, attacker.firestore()))
})

test('students cannot change protected profile fields or write another UID path', async () => {
  const email = 'student-1@student.aiub.edu'
  const student = testEnv.authenticatedContext('student-1', {
    email,
    email_verified: true,
  })
  const profileReference = doc(student.firestore(), 'users/student-1')
  await assertSucceeds(setDoc(profileReference, validProfile(email)))

  await assertFails(updateDoc(profileReference, {
    email: 'changed@student.aiub.edu',
    updatedAt: serverTimestamp(),
  }))
  await assertFails(updateDoc(profileReference, {
    createdAt: new Date(0),
    updatedAt: serverTimestamp(),
  }))
  await assertFails(updateDoc(profileReference, {
    uid: 'student-2',
    updatedAt: serverTimestamp(),
  }))

  const attacker = testEnv.authenticatedContext('student-2', {
    email: 'student-2@student.aiub.edu',
    email_verified: true,
  })
  await assertFails(updateDoc(
    doc(attacker.firestore(), 'users/student-1'),
    {
      displayName: 'Unauthorized Update',
      updatedAt: serverTimestamp(),
    },
  ))
  await assertFails(setDoc(
    doc(student.firestore(), 'users/student-2'),
    validProfile(email),
  ))
})

test('students cannot add role fields or write admin records', async () => {
  const student = testEnv.authenticatedContext('student-1', {
    email: 'student@student.aiub.edu',
    email_verified: true,
  })
  const profileWithRole = {
    ...validProfile('student@student.aiub.edu'),
    role: 'admin',
  }

  await assertFails(setDoc(doc(student.firestore(), 'users/student-1'), profileWithRole))
  await assertFails(setDoc(doc(student.firestore(), 'adminUsers/student-1'), {
    active: true,
    role: 'superAdmin',
  }))
})

test('verified students create exact help requests and query only their participant records', async () => {
  const requester = verifiedStudent('requester')
  const helper = verifiedStudent('helper')
  const requesterContext = testEnv.authenticatedContext(requester.uid, {
    email: requester.email,
    email_verified: true,
  })
  const helperContext = testEnv.authenticatedContext(helper.uid, {
    email: helper.email,
    email_verified: true,
  })
  const created = await createHelpRequest(requester, {
    helperUid: helper.uid,
    title: 'Help me study React',
    description: 'Could we review component state together?',
  }, requesterContext.firestore())
  const storedRequest = await getDoc(doc(requesterContext.firestore(), `helpRequests/${created.id}`))

  assert.equal(storedRequest.exists(), true)
  assert.deepEqual(Object.keys(storedRequest.data()).sort(), [
    'createdAt',
    'description',
    'helperUid',
    'requesterUid',
    'skillId',
    'status',
    'title',
    'updatedAt',
  ])
  assert.equal(storedRequest.data().skillId, '')
  assert.equal(storedRequest.data().status, 'open')
  assert.equal((await getMyHelpRequests(requester, 'sent', requesterContext.firestore())).length, 1)
  assert.equal((await getMyHelpRequests(helper, 'received', helperContext.firestore())).length, 1)

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'skills/approved-skill'), validSkill(helper.uid, 'approved'))
  })
  const skillRequest = await createHelpRequest(requester, {
    helperUid: helper.uid,
    skillId: 'approved-skill',
    title: 'Help me study Python',
    description: 'Could you explain how Python lists work?',
  }, requesterContext.firestore())
  assert.equal((await getDoc(doc(requesterContext.firestore(), `helpRequests/${skillRequest.id}`))).data().skillId, 'approved-skill')
  await assertFails(createHelpRequest(requester, {
    helperUid: 'different-helper',
    skillId: 'approved-skill',
    title: 'Help me study Python',
    description: 'Could you explain how Python lists work?',
  }, requesterContext.firestore()))

  const invalidQuery = query(
    collection(helperContext.firestore(), 'helpRequests'),
    where('requesterUid', '==', requester.uid),
  )
  await assertFails(getDocs(invalidQuery))
  await assert.rejects(
    createHelpRequest(requester, {
      helperUid: requester.uid,
      title: 'Help me study React',
      description: 'Could we review component state together?',
    }, requesterContext.firestore()),
    /yourself/,
  )
  assert.deepEqual(validateHelpRequest({ title: ' x ', description: 'short' }), {
    title: 'Title must be 3-100 characters.',
    description: 'Description must be 10-600 characters.',
  })
})

test('help request updates allow only participant status transitions and contact notes', async () => {
  const requestId = 'request-1'
  const requester = verifiedStudent('requester')
  const helper = verifiedStudent('helper')
  const requesterContext = testEnv.authenticatedContext(requester.uid, {
    email: requester.email,
    email_verified: true,
  })
  const helperContext = testEnv.authenticatedContext(helper.uid, {
    email: helper.email,
    email_verified: true,
  })
  const strangerContext = testEnv.authenticatedContext('stranger', {
    email: 'stranger@student.aiub.edu',
    email_verified: true,
  })

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), `helpRequests/${requestId}`), validHelpRequest(requester.uid, helper.uid))
  })

  const helperRequest = { id: requestId, ...validHelpRequest(requester.uid, helper.uid) }
  await assertFails(getDoc(doc(strangerContext.firestore(), `helpRequests/${requestId}`)))
  await assertFails(updateDoc(doc(strangerContext.firestore(), `helpRequests/${requestId}`), {
    status: 'accepted',
    updatedAt: serverTimestamp(),
  }))
  await assertFails(updateDoc(doc(requesterContext.firestore(), `helpRequests/${requestId}`), {
    status: 'accepted',
    updatedAt: serverTimestamp(),
  }))
  await assertFails(updateDoc(doc(helperContext.firestore(), `helpRequests/${requestId}`), {
    title: 'Changed title',
    updatedAt: serverTimestamp(),
  }))
  await assertFails(updateDoc(doc(helperContext.firestore(), `helpRequests/${requestId}`), {
    status: 'completed',
    updatedAt: serverTimestamp(),
  }))
  await assertFails(updateDoc(doc(helperContext.firestore(), `helpRequests/${requestId}`), {
    status: 'accepted',
    helperContactNote: 'x'.repeat(201),
    updatedAt: serverTimestamp(),
  }))

  await assertSucceeds(transitionHelpRequest(
    helper,
    helperRequest,
    'accepted',
    'Meet in the library',
    helperContext.firestore(),
  ))
  await assertSucceeds(transitionHelpRequest(
    helper,
    { ...helperRequest, status: 'accepted' },
    'completed',
    '',
    helperContext.firestore(),
  ))
  await assertFails(updateDoc(doc(helperContext.firestore(), `helpRequests/${requestId}`), {
    status: 'open',
    updatedAt: serverTimestamp(),
  }))

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'helpRequests/request-decline'), validHelpRequest(requester.uid, helper.uid))
    await setDoc(doc(context.firestore(), 'helpRequests/request-cancel'), validHelpRequest(requester.uid, helper.uid))
  })
  await assertSucceeds(transitionHelpRequest(
    helper,
    { id: 'request-decline', ...validHelpRequest(requester.uid, helper.uid) },
    'declined',
    '',
    helperContext.firestore(),
  ))
  await assertSucceeds(transitionHelpRequest(
    requester,
    { id: 'request-cancel', ...validHelpRequest(requester.uid, helper.uid) },
    'cancelled',
    '',
    requesterContext.firestore(),
  ))
})

test('verified students submit exact reports and invalid reports are rejected', async () => {
  const reporter = verifiedStudent('reporter')
  const helper = verifiedStudent('report-helper')
  const reporterContext = testEnv.authenticatedContext(reporter.uid, {
    email: reporter.email,
    email_verified: true,
  })
  const helperContext = testEnv.authenticatedContext(helper.uid, {
    email: helper.email,
    email_verified: true,
  })
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'helpRequests/report-target'), validHelpRequest('requester', helper.uid))
  })
  const report = await submitReport(reporter, {
    targetType: 'student',
    targetId: 'reported-student',
    category: REPORT_CATEGORIES[0],
    details: 'This profile appears to contain misleading information.',
  }, reporterContext.firestore())
  const storedReport = await getDoc(doc(reporterContext.firestore(), `reports/${report.id}`))

  assert.equal(storedReport.exists(), true)
  assert.deepEqual(Object.keys(storedReport.data()).sort(), [
    'category',
    'createdAt',
    'details',
    'reporterUid',
    'status',
    'targetId',
    'targetType',
  ])
  assert.equal(storedReport.data().status, 'open')
  await assertSucceeds(submitReport(helper, {
    targetType: 'helpRequest',
    targetId: 'report-target',
    category: REPORT_CATEGORIES[1],
    details: 'This request made me uncomfortable.',
  }, helperContext.firestore()))
  await assertFails(submitReport(reporter, {
    targetType: 'helpRequest',
    targetId: 'report-target',
    category: REPORT_CATEGORIES[1],
    details: 'I am not the helper for this request.',
  }, reporterContext.firestore()))
  assert.deepEqual(validateReport({
    targetType: 'student',
    targetId: 'student-1',
    category: '',
    details: 'x'.repeat(501),
  }), {
    category: 'Choose a report category.',
    details: 'Add details between 1 and 500 characters.',
  })
  await assert.rejects(
    submitReport(reporter, {
      targetType: 'student',
      targetId: 'student-1',
      category: 'Unknown',
      details: 'A report with an invalid category.',
    }, reporterContext.firestore()),
    /invalid/,
  )
})

test('an admin claim without an active server-managed record grants no access', async () => {
  const claimedAdmin = testEnv.authenticatedContext('admin-1', {
    admin: true,
    email: 'admin@student.aiub.edu',
    email_verified: true,
  })

  await assertFails(getDoc(doc(claimedAdmin.firestore(), 'platformStats/current')))
})

test('active admins cannot read private user documents or list users', async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'adminUsers/admin-1'), {
      active: true,
      role: 'superAdmin',
    })
    await setDoc(doc(context.firestore(), 'users/student-1'), {
      ...validProfile('student@student.aiub.edu'),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  })

  const admin = testEnv.authenticatedContext('admin-1', {
    admin: true,
    email: 'admin@student.aiub.edu',
    email_verified: true,
  })

  await assertFails(getDoc(doc(admin.firestore(), 'users/student-1')))
  await assertFails(getDocs(collection(admin.firestore(), 'users')))
  await assertFails(setDoc(doc(admin.firestore(), 'adminActivityLogs/log-1'), {
    actorUid: 'admin-1',
    action: 'manual-write',
  }))
})

test('verified students can create, update, and read student ratings under security constraints', async () => {
  const rater = verifiedStudent('rater-1')
  const raterContext = testEnv.authenticatedContext(rater.uid, {
    email: rater.email,
    email_verified: true,
  })
  const ratingRef = doc(raterContext.firestore(), 'studentRatings/target-1_rater-1')

  // Valid rating creation
  await assertSucceeds(setDoc(ratingRef, {
    targetStudentUid: 'target-1',
    raterUid: rater.uid,
    ratingValue: 5,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }))

  // Valid rating update by original rater
  await assertSucceeds(updateDoc(ratingRef, {
    ratingValue: 4,
    updatedAt: serverTimestamp(),
  }))

  // Self-rating rejection
  const selfRatingRef = doc(raterContext.firestore(), 'studentRatings/rater-1_rater-1')
  await assertFails(setDoc(selfRatingRef, {
    targetStudentUid: 'rater-1',
    raterUid: rater.uid,
    ratingValue: 5,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }))

  // Invalid rating value rejection (out of bounds)
  const invalidRatingRef = doc(raterContext.firestore(), 'studentRatings/target-1_rater-2')
  await assertFails(setDoc(invalidRatingRef, {
    targetStudentUid: 'target-1',
    raterUid: rater.uid,
    ratingValue: 6,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }))

  // Unauthorized update (different rater updating rater-1's rating)
  const otherRater = verifiedStudent('rater-2')
  const otherContext = testEnv.authenticatedContext(otherRater.uid, {
    email: otherRater.email,
    email_verified: true,
  })
  const otherRatingRef = doc(otherContext.firestore(), 'studentRatings/target-1_rater-1')
  await assertFails(updateDoc(otherRatingRef, {
    ratingValue: 1,
    updatedAt: serverTimestamp(),
  }))

  // Client write to ratingSummaries rejection
  const summaryRef = doc(raterContext.firestore(), 'ratingSummaries/target-1')
  await assertFails(setDoc(summaryRef, {
    averageRating: 5.0,
    ratingCount: 1,
    totalScore: 5,
    updatedAt: serverTimestamp(),
  }))
})

test('verified students can read their own notifications and mark them read, but cannot read or query another student notifications', async () => {
  const student1 = verifiedStudent('student-1')
  const student2 = verifiedStudent('student-2')
  const ctx1 = testEnv.authenticatedContext(student1.uid, {
    email: student1.email,
    email_verified: true,
  })
  const ctx2 = testEnv.authenticatedContext(student2.uid, {
    email: student2.email,
    email_verified: true,
  })

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'notifications/notif-1'), {
      recipientUid: 'student-1',
      message: 'Your help request was accepted',
      read: false,
      createdAt: new Date(),
    })
    await setDoc(doc(context.firestore(), 'notifications/notif-2'), {
      recipientUid: 'student-2',
      message: 'You received feedback',
      read: false,
      createdAt: new Date(),
    })
  })

  // Student 1 can read own notification
  await assertSucceeds(getDoc(doc(ctx1.firestore(), 'notifications/notif-1')))
  // Student 1 can mark own notification read
  await assertSucceeds(updateDoc(doc(ctx1.firestore(), 'notifications/notif-1'), {
    read: true,
  }))
  // Student 1 cannot read student 2's notification
  await assertFails(getDoc(doc(ctx1.firestore(), 'notifications/notif-2')))

  // Student 1 cannot query notifications belonging to student 2
  await assertFails(getDocs(query(
    collection(ctx1.firestore(), 'notifications'),
    where('recipientUid', '==', 'student-2'),
    orderBy('createdAt', 'desc'),
  )))

  // Student 1 query for own notifications succeeds
  await assertSucceeds(getDocs(query(
    collection(ctx1.firestore(), 'notifications'),
    where('recipientUid', '==', 'student-1'),
    orderBy('createdAt', 'desc'),
  )))
})