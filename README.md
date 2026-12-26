# It Matters 💡

The family dinner table where nobody gets "never mind"-ed.

A dinner-table companion that gives the Deaf family member the floor:
hearing relatives speak and get big readable captions; the Deaf member
signs in ASL to the camera and their words appear as text **and are
spoken aloud** for the table. When someone says "never mind / not
important / I'll tell you later", the little table lamp glows bigger:
*It matters. Say it again — slower.* One tap on "What did I miss?"
recaps the conversation, and after dinner tonight's sentences become
ASL practice cards for the family.

Built with the Sign-Speak IRIS 5 API (realtime WebRTC `slr`+`asr`,
`/audio/speech`, `/sign/generations`) for the IRIS 5 Hackathon.

## Run
- Live: deploy to Vercel, set env `SIGN_SPEAK_API_KEY` (server-side only).
- Local: `npm run dev` → http://localhost:8791 (no key: practice/demo
  mode runs the complete flow; live calls fall back gracefully).
- Verify: `npm run smoke` (headless browser, screenshots + assertions).

## Honest boundaries
AI for low-risk family conversation, clearly labeled. It supplements —
never replaces — qualified human interpreters in medical, legal,
educational, employment or emergency settings (NAD 2026; WFD/WASLI 2018).
Video is streamed for recognition and not stored by this page.
