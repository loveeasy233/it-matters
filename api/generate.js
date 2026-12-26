// Avatar practice cards: POST {text} creates, GET ?id= polls.
module.exports = async (req, res) => {
  const key = process.env.SIGN_SPEAK_API_KEY;
  if (!key) return res.status(503).json({ error: "avatar not configured" });
  try {
    if (req.method === "POST") {
      const text = String(req.body?.text || "").slice(0, 300);
      if (!text) return res.status(400).json({ error: "text required" });
      const r = await fetch("https://api.sign-speak.com/v1/sign/generations", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "slg.3.md", input: { text }, avatar: "default-female" }),
      });
      const data = await r.json();
      return res.status(r.status).json(r.ok ? { id: data.id, status: data.status } : { error: data?.error?.code || "generate failed" });
    }
    if (req.method === "GET") {
      const id = String(req.query?.id || "");
      if (!/^slggen_[a-z0-9]+$/.test(id)) return res.status(400).json({ error: "bad id" });
      const r = await fetch(`https://api.sign-speak.com/v1/sign/generations/${id}`, { headers: { Authorization: `Bearer ${key}` } });
      const data = await r.json();
      return res.status(r.status).json(r.ok ? { id: data.id, status: data.status, output: data.output ? { url: data.output.url } : null } : { error: "poll failed" });
    }
    res.status(405).json({ error: "POST or GET" });
  } catch (e) { res.status(502).json({ error: "generation unreachable" }); }
};
