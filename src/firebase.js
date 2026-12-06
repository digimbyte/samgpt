import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, signInWithPopup, signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth'
const config = { apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, appId: import.meta.env.VITE_FIREBASE_APP_ID }
const configured = Object.values(config).every(Boolean)
const auth = configured ? getAuth(initializeApp(config)) : null
export { auth, onAuthStateChanged, signOut }
export async function login() { if (!auth) return { displayName: 'Local human', uid: 'local-dev' }; return (await signInWithPopup(auth, new GoogleAuthProvider())).user }
export async function guestLogin() { if (!auth) return { displayName: 'Guest human', uid: 'guest-dev' }; return (await signInAnonymously(auth)).user }
