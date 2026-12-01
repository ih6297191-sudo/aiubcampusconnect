import { getApp, getApps, initializeApp } from 'firebase/app'
import config, { isFirebaseConfigured } from './config.js'

export function getFirebaseApp() {
  if (!isFirebaseConfigured) return null
  return getApps().length ? getApp() : initializeApp(config)
}
