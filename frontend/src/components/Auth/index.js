import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, Redirect } from "react-router-dom";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, updateProfile,
} from "firebase/auth";
import { auth, googleProvider, localDemo, profile } from "../../firebase";
import { login, selectUser } from "../../feature/userSlice";
import "./index.css";

const messages = {
  "auth/email-already-in-use": "That email is registered. Log in with your password.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/weak-password": "Use at least six characters for your password.",
  "auth/network-request-failed": "Could not reach the sign-in service. Check that it is running.",
  "auth/too-many-requests": "Please wait a moment and try again.",
  "auth/popup-closed-by-user": "Google sign-in was canceled.",
};

function Auth() {
  const dispatch = useDispatch();
  const account = useSelector(selectUser);
  const location = useLocation();
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (account && !busy) {
    return <Redirect to={location.state?.from || "/"} />;
  }

  async function submit(method) {
    setError("");
    setBusy(true);
    try {
      let result;
      if (method === "demo") {
        result = await signInWithEmailAndPassword(auth, "asha@example.test", "CampusDemo7!");
      } else if (method === "google") {
        result = await signInWithPopup(auth, googleProvider);
      } else if (register) {
        if (!name.trim()) return setError("Enter your display name.");
        result = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(result.user, { displayName: name.trim() });
      } else {
        result = await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      dispatch(login(profile(result.user)));
    } catch (err) {
      setError(messages[err.code] || (method === "demo"
        ? "The demo account is unavailable. Restart the demo or create an account."
        : "Unable to sign in. Check your email and password."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-panel">
        <h1>{register ? "Create an account" : "Log in"}</h1>
        <p>Ask questions and share answers with the CBIT community.</p>
        <form onSubmit={event => { event.preventDefault(); submit("email"); }}>
          {register && <label>Display name
            <input autoComplete="nickname" maxLength={60} required
              value={name} onChange={event => setName(event.target.value)} />
          </label>}
          <label>Email
            <input type="email" autoComplete="email" required
              value={email} onChange={event => setEmail(event.target.value)} />
          </label>
          <label>Password
            <input type="password" minLength={6} required
              autoComplete={register ? "new-password" : "current-password"}
              value={password} onChange={event => setPassword(event.target.value)} />
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button disabled={busy} type="submit" className="auth-primary">
            {busy ? "Please wait…" : register ? "Register" : "Log in"}
          </button>
        </form>
        {!register && (
          <button disabled={busy} className="auth-alt" onClick={() => submit(localDemo ? "demo" : "google")}>
            {localDemo ? "Continue as Asha Shah" : "Continue with Google"}
          </button>
        )}
        <button className="auth-switch" disabled={busy} onClick={() => {
          setError("");
          setPassword("");
          setRegister(!register);
        }}>{register ? "Back to login" : "Create account"}</button>
      </div>
      {localDemo && <small>Local demo · Firebase Authentication Emulator</small>}
    </main>
  );
}

export default Auth;
