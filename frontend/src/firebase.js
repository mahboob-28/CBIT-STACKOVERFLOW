import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from "firebase/auth";
import axios from "axios";

export const localDemo = !process.env.REACT_APP_FIREBASE_API_KEY;

const firebaseApp = initializeApp(localDemo ? {
  apiKey: "demo-cbit",
  projectId: "demo-cbit",
  authDomain: "demo-cbit.firebaseapp.com",
} : {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
});

export const auth = getAuth(firebaseApp);
export const googleProvider = new GoogleAuthProvider();
if (localDemo) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
}

// Limit the bearer token to this app's relative API requests.
axios.interceptors.request.use(async (config) => {
  if (config.url?.startsWith("/api/") && auth.currentUser) {
    config.headers.Authorization = "Bearer " + await auth.currentUser.getIdToken();
  }
  return config;
});

export function profile(user) {
  return {
    uid: user.uid,
    photo: user.photoURL,
    displayName: user.displayName || user.email?.split("@")[0] || "Student",
    email: user.email,
  };
}
