// The local launcher uses the Firebase Auth Emulator. A configured cloud build
// must use the same Firebase project key on the client and the server.
const apiKey = process.env.FIREBASE_API_KEY;
const base = apiKey
  ? "https://identitytoolkit.googleapis.com"
  : "http://127.0.0.1:9099/identitytoolkit.googleapis.com";
const lookup = base + "/v1/accounts:lookup?key=" + encodeURIComponent(apiKey || "demo-cbit");

module.exports = async function authenticate(req, res, next) {
  const token = /^Bearer (\S+)$/i.exec(req.get("Authorization") || "");
  const unauthorized = () => res.status(401).json({ message: "Please log in again." });
  if (!token) return unauthorized();
  try {
    const result = await fetch(lookup, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token[1] }),
      signal: AbortSignal.timeout(5000),
    });
    if (result.status >= 500) throw new Error("Firebase unavailable");
    if (!result.ok) return unauthorized();
    const { users } = await result.json();
    const user = users && users[0];
    if (!user || user.disabled || !user.localId) return unauthorized();
    req.user = {
      uid: user.localId,
      displayName: user.displayName || user.email?.split("@")[0] || "Student",
      photo: user.photoUrl,
    };
    next();
  } catch {
    res.status(503).json({ message: "Sign-in service unavailable. Please try again." });
  }
};
