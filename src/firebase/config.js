const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const requiredConfigKeys = Object.keys(config)
const configuredKeys = requiredConfigKeys.filter((key) => Boolean(config[key]))

export const isFirebaseConfigured = configuredKeys.length === requiredConfigKeys.length
export const firebaseConfigError = configuredKeys.length > 0 && !isFirebaseConfigured
  ? 'Firebase configuration is incomplete. Check the VITE_FIREBASE_* values in .env.local.'
  : ''
export const useFirebaseEmulators = import.meta.env.DEV
  && import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true'

export default config
