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
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import { createUserProfileRepository } from '../src/firebase/userProfiles.js'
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

const editableProfile = {
  displayName: 'Updated Student',
  department: 'Computer Science',
  academicYear: '3rd year',
  learningGoals: ['React', 'Accessibility'],
  offeredSkills: ['Python', 'Figma'],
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

test('verified users get a missing profile initialized with allowed defaults', async () => {
  const student = testEnv.authenticatedContext('student-1', {
    email: 'student-1@student.aiub.edu',
    email_verified: true,
  })
  const user = verifiedStudent('student-1', 'Amina Rahman')
  const profiles = createUserProfileRepository(student.firestore())

  assert.equal(await profiles.getUserProfile(user), null)
  await Promise.all([
    profiles.ensureUserProfile(user),
    profiles.ensureUserProfile(user),
  ])
  const profile = await profiles.getUserProfile(user)

  assert.equal(profile.displayName, 'Amina Rahman')
  assert.equal(profile.email, user.email)
  assert.equal(profile.department, '')
  assert.equal(profile.academicYear, '')
  assert.deepEqual(profile.learningGoals, [])
  assert.deepEqual(profile.offeredSkills, [])
  assert.ok(profile.createdAt)
  assert.ok(profile.updatedAt)
})

test('profile initialization preserves an existing document', async () => {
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

  const profiles = createUserProfileRepository(student.firestore())
  await profiles.ensureUserProfile(user)
  const loadedProfile = await profiles.getUserProfile(user)

  assert.equal(loadedProfile.displayName, 'Existing Profile Name')
  assert.equal(loadedProfile.department, 'Business Administration')
  assert.deepEqual(loadedProfile.learningGoals, ['Public speaking'])
})

test('profile updates change only editable fields and preserve email and createdAt', async () => {
  const student = testEnv.authenticatedContext('student-1', {
    email: 'student-1@student.aiub.edu',
    email_verified: true,
  })
  const user = verifiedStudent('student-1')
  const profiles = createUserProfileRepository(student.firestore())
  await profiles.ensureUserProfile(user)
  const before = await profiles.getUserProfile(user)

  await profiles.updateUserProfile(user, editableProfile)
  const after = await profiles.getUserProfile(user)

  assert.equal(after.displayName, editableProfile.displayName)
  assert.equal(after.department, editableProfile.department)
  assert.equal(after.academicYear, editableProfile.academicYear)
  assert.deepEqual(after.learningGoals, editableProfile.learningGoals)
  assert.deepEqual(after.offeredSkills, editableProfile.offeredSkills)
  assert.equal(after.email, user.email)
  assert.equal(after.createdAt.toMillis(), before.createdAt.toMillis())
  assert.ok(after.updatedAt.toMillis() >= before.updatedAt.toMillis())
})

test('profile input conversion and validation reject invalid data', async () => {
  const parsed = profileFormToData({
    displayName: '  Campus Student  ',
    department: 'Computer Science',
    academicYear: '2nd year',
    learningGoals: 'React\n\nAccessibility ',
    offeredSkills: 'Python\nFigma',
  })
  assert.deepEqual(parsed, {
    displayName: 'Campus Student',
    department: 'Computer Science',
    academicYear: '2nd year',
    learningGoals: ['React', 'Accessibility'],
    offeredSkills: ['Python', 'Figma'],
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

  const student = testEnv.authenticatedContext('student-1', {
    email: 'student-1@student.aiub.edu',
    email_verified: true,
  })
  const profiles = createUserProfileRepository(student.firestore())
  await profiles.ensureUserProfile(verifiedStudent('student-1'))
  await assert.rejects(
    profiles.updateUserProfile(verifiedStudent('student-1'), invalidProfile),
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
  const profiles = createUserProfileRepository(student.firestore())
  await assert.rejects(
    profiles.ensureUserProfile({
      uid: 'student-1',
      email: 'student-1@student.aiub.edu',
      emailVerified: false,
    }),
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
  const attackerProfiles = createUserProfileRepository(attacker.firestore())

  await assertFails(attackerProfiles.getUserProfile(victimUser))
  await assertFails(attackerProfiles.updateUserProfile(victimUser, editableProfile))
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

test('an admin claim without an active server-managed record grants no access', async () => {
  const claimedAdmin = testEnv.authenticatedContext('admin-1', {
    admin: true,
    email: 'admin@student.aiub.edu',
    email_verified: true,
  })

  await assertFails(getDoc(doc(claimedAdmin.firestore(), 'platformStats/current')))
})

test('active admins can read protected collections but cannot write audit logs', async () => {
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

  await assertSucceeds(getDocs(collection(admin.firestore(), 'users')))
  await assertFails(setDoc(doc(admin.firestore(), 'adminActivityLogs/log-1'), {
    actorUid: 'admin-1',
    action: 'manual-write',
  }))
})
