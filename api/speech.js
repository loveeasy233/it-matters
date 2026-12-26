// Text -> MP3 (voice for the Deaf member's signed lines).
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.SIGN_SPEAK_API_KEY;
  if (!key) return res.status(503).json({ error: "speech not configured" });
  const input = String(req.body?.input || "").slice(0, 600);
  if (!input) return res.status(400).json({ error: "input required" });
  try {
    const r = await fetch("https://api.sign-speak.com/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ input, voice: req.body?.voice === "default-male" ? "default-male" : "default-female" }),
    });
    if (!r.ok) return res.status(r.status).json({ error: "speech failed" });
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader("Content-Type", "audio/mpeg"); res.status(200).send(buf);
  } catch (e) { res.status(502).json({ error: "speech unreachable" }); }
};
