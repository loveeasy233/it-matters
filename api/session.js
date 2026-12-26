// Mint a one-session realtime client secret. Secret key stays server-side.
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.SIGN_SPEAK_API_KEY;
  if (!key) return res.status(503).json({ error: "live table not configured" });
  try {
    const r = await fetch("https://api.sign-speak.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ session: { modalities: ["slr", "asr"], slr: { model: "iris.5.glance" } } }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data?.error?.code || "mint failed" });
    res.status(201).json({ client_secret: data.client_secret, ice_servers: data.ice_servers || [] });
  } catch (e) { res.status(502).json({ error: "session service unreachable" }); }
};
