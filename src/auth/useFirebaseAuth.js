import { useContext } from 'react'
import FirebaseAuthContext from './FirebaseAuthContext.js'

export function useFirebaseAuth() {
  const context = useContext(FirebaseAuthContext)
  if (!context) {
    throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider.')
  }
  return context
}
