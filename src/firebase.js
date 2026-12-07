import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth'
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
}
const configured = [config.apiKey, config.authDomain, config.projectId, config.appId].every(Boolean)
const firebaseApp = configured ? initializeApp(config) : null
const auth = firebaseApp ? getAuth(firebaseApp) : null
export { firebaseApp, auth, onAuthStateChanged, signOut }
export async function login() {
  if (!auth) throw new Error('Google sign-in is not configured.')
  return (await signInWithPopup(auth, new GoogleAuthProvider())).user
}
export async function guestLogin() { if (!auth) return { displayName: 'Guest human', uid: 'guest-dev', isAnonymous: true }; return (await signInAnonymously(auth)).user }
