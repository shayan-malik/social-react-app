import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInEmail, signInWithGithub, signInWithGoogle, signUpEmail } from "../auth";
import { auth } from "../firebase";
import { updateProfile } from "firebase/auth";

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "signup") {
        await signUpEmail(email, password);
        // Optionally set display name after signup
        if (name.trim()) {
          await updateProfile(auth.currentUser, { displayName: name.trim() });
        }
      } else {
        await signInEmail(email, password);
      }
      navigate("/dashboard");
    } catch (err) {
      setError(err?.message || "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleOAuth(providerFn) {
    setError("");
    setBusy(true);
    try {
      await providerFn();
      navigate("/dashboard");
    } catch (err) {
      setError(err?.message || "OAuth failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="authWrap">
      <div className="authCard">
        <h1>Social App</h1>
        <div className="authTabs">
          <button
            className={mode === "signin" ? "active" : ""}
            onClick={() => setMode("signin")}
            type="button"
          >
            Sign In
          </button>
          <button
            className={mode === "signup" ? "active" : ""}
            onClick={() => setMode("signup")}
            type="button"
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="authForm">
          {mode === "signup" && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              autoComplete="name"
            />
          )}
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            autoComplete="email"
          />
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
          />

          <button disabled={busy} type="submit">
            {busy ? "Please wait..." : mode === "signup" ? "Create account" : "Sign in"}
          </button>

          {error && <p className="authError">{error}</p>}
        </form>

        <div className="oauthRow">
          <button disabled={busy} type="button" onClick={() => handleOAuth(signInWithGoogle)}>
            Continue with Google
          </button>
          <button disabled={busy} type="button" onClick={() => handleOAuth(signInWithGithub)}>
            Continue with GitHub
          </button>
        </div>
      </div>
    </div>
  );
}

