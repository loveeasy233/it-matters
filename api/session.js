// Mint a one-session realtime client secret. Secret key stays server-side.
// Hands-free by design: continuous recognition locks phrases while the
// Deaf member is still signing, and sign-activity detection starts/stops
// recognition on its own — nobody presses a button to take a turn, and
// family speech (asr) runs in the same session at the same time.
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.SIGN_SPEAK_API_KEY;
  if (!key) return res.status(503).json({ error: "live table not configured" });
  const mint = (body, beta) =>
    fetch("https://api.sign-speak.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(beta ? { "Sign-Speak-Beta": "slr-continuous, sign-activity-detection" } : {}),
      },
      body: JSON.stringify(body),
    });
  try {
    let r = await mint(
      {
        session: {
          modalities: ["slr", "asr"],
          slr: {
            model: "iris.5.glance",
            continuous: true,
            // Latency tuning (2026-12-26): eager locks phrases sooner;
            // a glimpse interim model at 4 Hz shows words earlier while
            // glance still decodes/locks (billed at glance, the higher
            // rate); 30 fps gives the model more to work with per sign.
            eagerness: "eager",
            fps: 30,
            interim: { model: "iris.5.glimpse", rate_hz: 4 },
            sign_activity_detection: { enabled: true, autotrigger: true },
          },
        },
      },
      true
    );
    let handsFree = true;
    if (!r.ok) {
      // Preview not available on this account: plain session, the page
      // keeps an always-on utterance running instead. Still no confirm step.
      handsFree = false;
      r = await mint(
        { session: { modalities: ["slr", "asr"], slr: { model: "iris.5.glance" } } },
        false
      );
    }
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data?.error?.code || "mint failed" });
    res.status(201).json({
      client_secret: data.client_secret,
      ice_servers: data.ice_servers || [],
      hands_free: handsFree,
    });
  } catch (e) {
    res.status(502).json({ error: "session service unreachable" });
  }
};
