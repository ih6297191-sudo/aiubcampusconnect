import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { getFirebaseApp } from './client.js'
import { useFirebaseEmulators } from './config.js'

const app = getFirebaseApp()
export const db = app ? getFirestore(app) : null

if (useFirebaseEmulators && db) {
  connectFirestoreEmulator(db, '127.0.0.1', 8081)
}
