import { readFile } from 'node:fs/promises'
import { after, before, beforeEach, test } from 'node:test'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'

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
