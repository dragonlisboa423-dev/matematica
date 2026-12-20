import { initializeApp } from "firebase/app";
import {
  getAuth,
  browserSessionPersistence,
  setPersistence,
  onAuthStateChanged,
} from "firebase/auth";
import { bind } from "./api";
const e = import.meta.env;
export const configured = !!(
  e.VITE_FIREBASE_API_KEY &&
  e.VITE_FIREBASE_AUTH_DOMAIN &&
  e.VITE_FIREBASE_PROJECT_ID
);
export const auth = configured
  ? getAuth(
      initializeApp({
        apiKey: e.VITE_FIREBASE_API_KEY,
        appId: e.VITE_FIREBASE_APP_ID,
        projectId: e.VITE_FIREBASE_PROJECT_ID,
        authDomain: e.VITE_FIREBASE_AUTH_DOMAIN,
      }),
    )
  : null;
export async function watch(change: () => void) {
  if (!auth) return;
  await setPersistence(auth, browserSessionPersistence);
  onAuthStateChanged(auth, (user) => {
    bind(user);
    change();
  });
}
