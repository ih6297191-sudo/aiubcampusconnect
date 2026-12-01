import { connectFunctionsEmulator, getFunctions } from 'firebase/functions'
import { getFirebaseApp } from './client.js'
import { useFirebaseEmulators } from './config.js'

const app = getFirebaseApp()
export const functions = app ? getFunctions(app) : null

if (useFirebaseEmulators && functions) {
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
}
