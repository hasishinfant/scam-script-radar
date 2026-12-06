# Scam Script Radar

[![CI](https://github.com/hasishinfant/scam-script-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/hasishinfant/scam-script-radar/actions/workflows/ci.yml)

**Don't judge the voice. Read the script.**

Scam Script Radar helps a frightened person who is on a call with a fake "police", "CBI", "ED", "customs" or "courier" officer. In about 30 seconds it shows whether the call matches the **"digital arrest" scam script**, **which stage the scam has reached**, **what the scammer will ask for next**, the fact that disproves the caller's story, the exact words to say before hanging up, and a one-tap WhatsApp message to family.

Built for **PromptWars x Quad Bengaluru, 5 December 2026**, challenge *Fraud Shield: Fighting AI-Powered Scams*.

**Live demo:** https://scam-script-radar-app.vercel.app/ · **Code:** https://github.com/hasishinfant/scam-script-radar

> The live demo currently runs on the built-in rules only (no Gemini key is set on Vercel). Every screen works the same; typed text is read by the keyword rules. Add `GEMINI_API_KEY` in Vercel and redeploy to turn the AI reading on.

## 🎬 Demo

[![Scam Script Radar demo: the radar lights up stage by stage, a STOP alert appears, and practice mode ends in confetti](docs/demo-preview.gif)](https://github.com/hasishinfant/scam-script-radar/releases/download/v1.0/scam-script-radar-demo.mp4)

▶️ **[Watch the full 40-second demo video](https://github.com/hasishinfant/scam-script-radar/releases/download/v1.0/scam-script-radar-demo.mp4)** (with music) · or try it live at **https://scam-script-radar-app.vercel.app/**

## Project overview

### What it is

Scam Script Radar is a web app for someone who is **on a frightening call right now** with a caller claiming to be police, CBI, ED, customs, TRAI or a courier. It is built around India's **"digital arrest" scam**. In about 30 seconds it shows:

- whether the call matches the scam script,
- **which of the 6 stages** the scam has reached,
- **what the scammer will ask for next**,
- the fact that proves the caller's story false, with its source,
- the exact words to say before hanging up,
- a one-tap WhatsApp message to warn family.

The idea: **don't judge the voice, read the script.** Faces and voices can be faked with AI, but the scam always follows the same steps, so the app judges what the caller is *asking for*, not who they sound like.

### The 6-stage scam script

1. **The bait:** a parcel with drugs, a misused SIM or Aadhaar, a phone number about to be cut off, a bank KYC problem.
2. **The fake officer:** "transferring you to Mumbai police / CBI".
3. **The fake proof:** a video call, a uniform, an "arrest warrant" on WhatsApp.
4. **The fear:** money laundering accusations, threats of arrest.
5. **Cutting you off:** "you are under digital arrest", "don't hang up", "don't tell your family".
6. **Taking your money:** a transfer to a "safe RBI account", OTPs, bank details, a screen-sharing app.

Each stage carries a prediction of the next move. Some signals are giveaways on their own, because real agencies never do them: "digital arrest" does not exist in Indian law, police do not question people over video, and no agency asks for money or an OTP. These trigger an immediate **STOP**, and every such fact shows its official source.

### What the user can do

- **Radar Coach** (the main flow): a chat that asks one question at a time. Each question is about the stage the scam is predicted to reach next, so every question doubles as a warning; answering "no" tells the user what to watch for. A live radar lights up the stages, and a **STOP pop-up** appears the moment a giveaway shows up. Users can also type what the caller said.
- **Helper mode:** the same check, for someone helping a parent or grandparent who is on the call.
- **Checklist:** a plain "tap everything that is true" list, for people who prefer it.
- **Report:** the verdict, what they will try next, the truth with sources, the words to say, buttons for a WhatsApp family alert, 112 and 1930, the stage track, questions to test the caller, and how to check officially.
- **Practice a scam call:** the app plays the scammer, the user picks a reply, and each choice gets feedback and a score, building the right reflexes *before* a real call.
- **Red Flag Catcher:** a 2D game. Caller lines fall from the sky; tap the scam lines before they reach "your savings" and let normal lines pass. Six levels (one per stage), 3 lives, streaks, a relaxed speed, and a fact shown after every mistake.
- **Home:** a big "On a call? Check now" button, an example scam call playing on a phone mock-up, and one-tap help.

### How it decides

- A **fixed set of tested rules** (`src/engine/radar.ts`) makes every decision. The same input always gives the same answer, and every verdict can be explained. There are four verdicts: STOP, CAUTION, NO SIGNS and NEED MORE INFO.
- **Inputs:**
  - the answers the user taps;
  - **keyword rules** for typed text, which recognise a request however it is worded ("he asked for my OTP") and ignore ones that did not happen ("they did not ask for the OTP");
  - optionally, **Google Gemini**.
- **Gemini's role is deliberately narrow.** It only reads typed text and returns which scam signals it sees, from a fixed list of allowed answers. It never decides the verdict. Every quote it returns is checked against the user's actual words, so the app never shows words that were not said.
- The live demo currently runs on the rules only, because no Gemini key is set on Vercel. Every screen works the same; adding `GEMINI_API_KEY` in Vercel turns the AI reading on.

### Privacy and security

- The app never asks for an OTP, PIN, password or bank details.
- OTP, account, card and phone numbers, emails and UPI IDs are **removed in the browser** before text is sent, and again on the server. Amounts such as "Rs 75000" are kept because they help the analysis.
- No accounts and no database. Typed text is never logged or written to disk.
- The only thing kept is a 10-minute in-memory cache of AI answers, looked up by a SHA-256 fingerprint of the text rather than the text itself.
- The API key lives only on the server, never in the code or the browser.
- **Hardening:**
  - security headers on every page: Content-Security-Policy, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, plus HTTPS-only (HSTS);
  - a 4 KB request limit and a 2,000-character text limit;
  - a rate limit of 30 requests per minute per IP;
  - a 6-second AI timeout;
  - every input is validated before use, and the AI is told to treat call text as untrusted.

### Accessibility

- **Read aloud** on questions, alerts, practice and advice, using the phone's own Indian-English voice, offline.
- 18 px text, 56 px tap targets, high contrast.
- Works with the keyboard and screen readers; the STOP pop-up keeps focus inside it.
- Honours the reduced-motion setting.
- Plain English with no security jargon, and warnings never rely on colour alone.

### Speed and reliability

- Only the home screen loads at first. The other screens download when opened, and the coach and report are fetched in the background right after the page loads.
- Built files are cached for a year, while the page itself always loads fresh.
- If a screen fails to load after a new deploy, the app reloads itself (at most once a minute). If that does not help, it shows a recovery screen with "call 1930" advice.
- If the AI is down or not set up, the rules still give a full verdict.

### Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4.
- **Backend:** Express 5 with helmet, express-rate-limit and zod; Google Gemini through `@google/genai`.
- **Hosting:** Vercel, as a static site plus a serverless API. A Dockerfile is included for Cloud Run or any Node host.
- **Tests:** Vitest and supertest, **83 tests** covering:
  - the engine, keyword rules and redaction;
  - the server (input checks, AI output checks, fallbacks, headers, 404s);
  - coach logic, practice mode, the game rules and the error recovery.
- **Evaluation:** 34 synthetic scenarios (scams in both the scammer's and the victim's words, normal calls, ambiguous calls and prompt-injection attempts). The rules get 34/34, against 12/34 for a naive scam-word detector. These are simulated results, not real-world accuracy.
- **CI:** GitHub Actions runs the tests and the build on every push.

### Honest limits

- It cannot tell whether a voice or face is AI-generated. That is deliberate: it judges the request, not the voice.
- It is built for the digital-arrest scam, not every kind of fraud.
- Its advice is not proof. When in doubt, it always says to hang up and call an official number yourself.

### Background

Built solo for **PromptWars × Quad AI Bengaluru** (Hack2Skill and Google for Developers, 5 December 2026), theme *Fraud Shield: Fighting AI-Powered Scams*, targeting the Hook stage of the scam cycle. The submission scored **94.04 / 100 (rank 39)**:

| Category | Score |
|---|---:|
| Problem statement alignment | 99 |
| Security | 99 |
| Testing | 98 |
| Accessibility | 98 |
| Code quality | 88 |
| Efficiency | 80 |

Since then the app has gained the Red Flag Catcher game, several rounds of audit fixes, and a cleanup.

## At a glance

| | |
|---|---|
| **Stage of the scam cycle** | The Hook (fake authority, AI faces/voices, fear, isolation) |
| **Who it protects** | Elderly people, first-time smartphone users, students, job seekers, and the families who look after them |
| **Core idea** | Deepfakes can fake *who* is calling. They cannot fake *what a real officer would never ask*. The app checks the request, not the voice. |
| **AI** | Google Gemini reads free text and maps it to known scam signals (enum-constrained JSON). Deterministic, tested rules make the decision. |
| **Works without AI** | Yes. Taps and built-in rules give a full verdict offline. |
| **Quality** | 83 automated tests, strict TypeScript, 0 known dependency vulnerabilities, no secrets in the repo |

## Features

| | Feature | Why it matters |
|---|---|---|
| 📡 | **Live scam radar** | Shows "stage X of 6" lighting up as the call unfolds, with a danger meter |
| 🔮 | **Next-move prediction** | Tells the user what the scammer will ask next, so when it happens they *know* it is a scam |
| 🧭 | **Adaptive coach** | One simple question at a time; each question is the scammer's predicted next move (context-aware, not a fixed form) |
| ✋ | **STOP alert** | Interrupts the moment a giveaway appears, with the fact that breaks the story and the exact words to say |
| 📱 | **Phone view + simple analysis** | A simulated call screen and a five-line plain-English summary: is it a scam, what's happening, why it's fake, what's next, what to say |
| 🎮 | **Red Flag Catcher (2D game)** | Caller lines fall from the sky; tap the scam red flags before they reach *your savings*, let normal lines pass. 6 levels = the 6 scam stages, 3 lives, streaks, relaxed speed, and every mistake teaches the real fact |
| 🎭 | **Practice a scam call** | A 2-minute game where the app plays the scammer; builds the "hang up" reflex *before* a real call |
| 👨‍👩‍👧 | **Family first** | Helper mode for checking a parent's call; one-tap WhatsApp alert; 112 and 1930 buttons |
| 🔊 | **Read aloud** | Built-in speech in an Indian English voice, offline, for elderly and low-literacy users |

## 60-second demo

1. Open the site. The home screen plays an example scam call on the phone while the radar lights up.
2. Tap **On a call? Check now** → "📦 A parcel in my name has drugs" → the coach asks *"Did they transfer you to an officer?"* (its prediction).
3. Tap **"Yes, transferred"** → **STOP alert** with an alarm: *"Courier companies do not transfer your call to the police."*
4. Type: *"you are under digital arrest, do not tell your family"* → the coach quotes the words it noticed and the radar jumps to stage 5.
5. Tap **What do I do now?** → full report, WhatsApp to family, call 112.
6. Back home → **Practice** → play one round as the "victim" and get instant feedback.

## How this meets the judging criteria

| Criterion | Where to look |
|---|---|
| **Problem alignment** | One stage (Hook), one scam (digital arrest), deep coverage: before (practice), during (coach + radar), through family (helper + WhatsApp) |
| **Smart, dynamic assistant** | `nextQuestion()` picks each question from the engine's current stage; predictions and STOP alerts update live (`src/engine/coach.ts`, `src/engine/radar.ts`) |
| **Security** | Server-only key, redaction before AI, enum-constrained output, zod validation, quote check, helmet, rate limit, size limits (`server/`) |
| **Testing** | `npm test`: engine, server, coach, practice, Vercel entry, evaluation vs a naive baseline (`tests/`) |
| **Accessibility** | 18 px base, 56 px targets, read aloud, `aria-live`, labelled controls, keyboard, reduced motion, never colour alone |
| **Efficiency** | Rules run in the browser instantly; screens lazy-loaded; one Gemini call only when text is typed, cached for repeats; hashed assets cached for a year; server pre-bundled |
| **Code quality** | Pure, typed engine separated from UI; data-driven script/facts; small dependency set |

---

## Chosen vertical

| | |
|---|---|
| **Scam-cycle stage** | **The Hook**: official-sounding identities, AI-generated voices and faces, threats, deadlines, pressure to stay on the line and keep it secret |
| **Scam** | "Digital arrest" / fake-authority calls (courier → fake police/CBI → video call → accusation → isolation → "verification" transfer) |
| **Persona** | Elderly parents, first-time smartphone users, students and job seekers who are scared, rushed and not tech-savvy |
| **Goal** | Spot it and stop it **before** any money or data is lost |

## The problem

Digital-arrest scams in India follow the same script almost every time. A courier, TRAI or bank "problem" is used as bait. The call is handed to a fake officer, who appears on a WhatsApp or Skype video call with a uniform and forged papers. The victim is accused of a crime, told they are under "digital arrest", ordered not to tell anyone, and finally told to move money to a "safe" or "verification" account.

Existing protection does not reach the victim at this moment:

- **Caller-ID and spam apps** judge the phone number. Spoofed, new and WhatsApp numbers pass.
- **On-device scam detection** covers few phones and normal calls, not WhatsApp/Skype video calls.
- **Deepfake detectors** are unreliable on real-world fakes, and a perfect fake face or voice defeats them.
- **Generic warnings** ("beware of scams") don't tell a panicking person whether *this* call is a scam or what to do *now*.

## Approach and logic

Scam Script Radar does not try to detect whether a voice or face is fake. It checks **what the caller is doing and asking for** against two things:

1. **The scam script.** A 6-stage model of the digital-arrest scam: bait → fake officer → fake proof → fear → isolation → money.
2. **What real agencies never do.** For example: there is no "digital arrest" in Indian law, police never arrest over video calls, no agency asks you to transfer money, and nobody official asks for your OTP.

A perfect deepfake still fails this check, because a real officer would never make that demand.

### Decision engine (deterministic, in `src/engine/`)

```
Inputs: chips the user taps + optional free text
   │
   ├── Keyword rules (offline, whole-word)         ┐
   ├── Gemini extraction (server, optional)        ├─► set of signal ids
   └── Tapped chips                                ┘
                                                     │
                                                     ▼
                         radar.analyze(signals)  (pure function, unit-tested)
   • stage   = furthest script stage reached (1–6)
   • facts   = contradictions: a signal real agencies never make, or a combination
               (courier + "police" hand-off, "officer" + video call)
   • verdict = STOP      if any contradiction, stage ≥ 5, or stage ≥ 4 with an authority claim
               CAUTION   if only early-stage signals
               LOW_RISK  if only "normal call" signals (never says "safe")
               NEED_INFO if nothing matched (abstains and asks for more)
   • next    = prediction of the scammer's next move from the script
   • sayThis = exact words to say for that stage
```

**Gemini's role is narrow on purpose.** It reads the user's free text and returns which catalogue signals it sees, as JSON constrained to an enum of signal ids. It never decides the verdict. The deterministic engine does, so the same input always gives the same answer and every verdict can be explained.

## How the solution works

1. **Home**: a big **On a call? Check now** button, cards for *Check for family* (helper mode), *Practice* and *Checklist*, a live radar playing an example call, and one-tap help (family, 112, 1930). Reassurance: you can put the caller on hold; the app never asks for OTP/PIN; nothing is saved.
2. **Adaptive Radar Coach** (`src/engine/coach.ts`, `src/components/Coach.tsx`): instead of a long form, the coach asks **one question at a time, and each question is the scammer's predicted next move**. After "a parcel has drugs" it asks "did they transfer you to an officer?". If the user says "not yet", the coach warns ahead ("if they transfer you to police, that is the scam"). The question is chosen from the engine's current stage (`nextQuestion`), so the conversation adapts to the user's context and skips what is already known.
   - A **live radar** (`LiveRadar.tsx`) lights up the 6 script stages as answers come in, with a danger meter and "Next they will try: …" updating instantly.
   - The moment a contradiction appears (e.g. courier → "police" hand-off), a **STOP alert** interrupts with the fact and the exit line.
   - Free text ("type what the caller said") goes through Gemini + rules, and the coach replies with what it noticed, quoting the caller's own words.
   - On wide screens a **simulated phone** shows the call transcript as the radar reads it, with the caller's number and a note that caller ID can be faked: the radar judges the words, not the number. The home screen plays an example call so a first-time user sees how the scam unfolds.
   - A plain checklist is still available for users who prefer it.
3. **Practice a scam call** (`src/engine/practice.ts`, `src/components/Practice.tsx`): a 2-minute rehearsal where the app plays the scammer through all 6 stages ("This is FedEx…", "I am transferring you to Inspector Sharma…", "You are under digital arrest…"). The user picks a reply; every choice gets feedback backed by the same cited facts, the radar shows how deep the scam has gone, and the user ends with a score and shareable rules. It builds the reflex *before* the real call, which matters most for elderly and first-time users.
4. **Red Flag Catcher** (`src/engine/game.ts`, `src/components/RedFlagGame.tsx`): a 2D arcade game. Caller lines drift down the screen in two lanes; tapping a scam line catches it (+10, streak bonus), letting a normal line land is fine (+5). A scam that reaches **your savings**, or a tap on a normal line, costs a life and pauses the game to explain why, with the same cited facts and Read aloud. Each level is one stage of the script (bait → fake officer → … → money), gets faster, and unlocks trickier normal lines (for example a real OTP SMS, or real police asking you to visit the station). The game logic is a pure state machine (`step`, `tap`, `resume`) driven by `requestAnimationFrame`, so it is fully unit-tested. Relaxed speed is on by default; the game pauses when the tab is hidden; animations respect reduced motion.
5. **Result**:
   - Verdict banner (icon + words + colour, never colour alone).
   - **"What they will try next"**: the script's next stage, so the user can see the scam coming.
   - **The truth**: the fact that breaks the caller's story, with its source.
   - **Say this, then hang up**: a ready sentence.
   - **Tell my family on WhatsApp**: a pre-filled message with no personal data. Breaking isolation breaks the scam.
   - **Call real police: 112**, the stage track ("you are at stage 4 of 6"), why we think so, questions to test the caller (including deepfake-breaking moves like "turn your head fully to the side", stated as a hint, not proof), and how to verify officially.
   - Footer: if money was already sent, call **1930** and report at **cybercrime.gov.in**.

## Security and responsible AI

- **API key stays on the server.** `GEMINI_API_KEY` is read only by the Express server from the environment (Cloud Run variable). It is never in frontend code or this repository. `.env` is git-ignored.
- **Sensitive numbers are removed before AI.** OTP-like numbers, account, card and phone numbers, emails and UPI ids are redacted in the browser before the text leaves the device, and again on the server before anything is sent to Gemini (`redactSensitive`). Rupee amounts are kept.
- **Prompt-injection resistant.** User text is wrapped as untrusted data, the model can only return ids from a fixed enum, the output is validated with zod, unknown ids are dropped, and the verdict is decided by deterministic rules the model cannot change. Tested with injection scenarios.
- **No hallucinated quotes.** A quote from the model is shown only if it literally appears in the user's text.
- **Never asks for an OTP, PIN or bank details.** User text is never logged or written to disk. No accounts, no database. The only thing kept is the server's in-memory cache of recent AI answers (up to 10 minutes, at most 200 entries): it is keyed by a SHA-256 fingerprint of the redacted text, and holds the signal ids plus the short quoted phrases shown back to the user.
- **Hardening:** security headers on every page (Content-Security-Policy, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, set in `vercel.json` and by helmet on the API), 4 KB body limit, 2,000-character text limit, rate limit (30 requests/min per IP), 6-second AI timeout.
- **Advisory, honest output.** Never says a call is "safe"; abstains when information is missing; states that it cannot tell if a voice or face is real.

## Efficiency and resilience

- The engine runs in the browser: instant results from taps, no network needed.
- Gemini (a Flash model) is called **once per check, and only when the user writes text**.
- If Gemini is down, slow, out of quota or not configured, the app falls back to built-in keyword rules and still gives a verdict.
- **Small first load:** only the home screen ships in the main bundle. The coach, report, checklist, practice and game are separate chunks loaded on demand (`React.lazy`); the coach and report are prefetched in the background right after the home screen appears, so the urgent path stays instant.
- **AI answers are cached:** identical (redacted) text reuses the last answer for 10 minutes (bounded to 200 entries), so repeated checks never call Gemini twice.
- **Long-lived browser caching:** built files have content hashes in their names and are served with `Cache-Control: immutable, max-age=1y`; the page itself is revalidated, so updates still arrive at once.
- **No wasted work on re-render:** the radar's geometry is computed once; the example call and practice radar are memoised and only recompute when their step changes.
- **Production server is plain Node:** the server is bundled to one ~10 KB file at build time (esbuild), so it starts without compiling TypeScript.
- **Lean repo:** the demo video lives in a GitHub Release, not in the repository.
- Tiny dependency footprint: React + Express, no database.

## Accessibility

**🔊 Read aloud** on every coach question, the STOP alert, practice calls and the final advice (built-in browser speech in an Indian English voice, slower rate, works offline, nothing sent to a server), for elderly and low-literacy users. 18 px base font, tap targets of 56 px or more, high-contrast colours, semantic HTML (`fieldset`/`legend`, `aria-pressed` toggles, labelled inputs), focus moved to the result heading, `role="alert"` verdict, visible focus rings, keyboard operable, reduced-motion support, plain English with no security jargon.

## Testing

```bash
npm test
```

- **Game tests** (`tests/game.test.ts`): every stage has scam lines, levels are built from the right stage, speed rises, catching/missing/false alarms/lives/level-clear/win/game-over rules, and a simulated perfect game is won with all lives.
- **Practice tests** (`tests/practice.test.ts`): all 6 stages in order, exactly one safe reply per turn, safe replies never involve paying or sharing an OTP.
- **Coach tests** (`tests/coach.test.ts`): the next question follows the predicted stage, skips ahead when the caller jumps stages, never repeats, stops at the money stage, only uses catalogue signals, and keeps answers tapped while the AI is still reading (`mergeSignals`).
- **Engine tests** (`tests/radar.test.ts`): each verdict, stage detection, contradictions, order independence, family message, keyword matching (requests however they are worded, such as "he asked for my OTP", but not mere mentions: "they did not ask for the OTP" is not a signal), agreement with the game's normal and scam lines, redaction.
- **Server tests** (`tests/server.test.ts`): validation, redaction before AI, 503/502 fallbacks, security headers, model-output validation (unknown ids dropped, invented quotes removed, malformed JSON rejected), real 404 for missing `/assets` files.
- **Error boundary test** (`tests/errorBoundary.test.ts`): a missing screen file after a deploy is recognised in Chrome, Safari and Firefox, so the app reloads instead of going blank.
- **Evaluation** (`tests/eval.test.ts`): 34 synthetic scenarios (fraud in the scammer's words and in the victim's own words, legitimate calls, normal messages that only mention an OTP, PIN, balance or parcel, ambiguous and prompt-injection cases) comparing the radar engine (keyword extraction only, no AI) against a naive scam-word detector:

| Offline, synthetic scenarios | Correct | Missed scams | False alarms |
|---|---:|---:|---:|
| Scam Script Radar (rules only) | 34 / 34 | 0 | 0 |
| Naive scam-word baseline | 12 / 34 | 19 | 3 |

> These are **simulated results** on scenarios written for this project from public descriptions of the scam. They are not real call transcripts and the scenarios were written by the same author as the rules, so they do not show real-world accuracy.

## Run locally

```bash
npm install
cp .env.example .env        # add your Gemini API key (optional: the app works without it)
npm run build                        # builds the site and bundles the server to dist-server/
GEMINI_API_KEY=your-key npm start    # plain Node, http://localhost:8080
```

Development: `npm run dev:server` and `npm run dev` (Vite proxies `/api` to port 8080).

## Deployment

**Vercel (live):** import this GitHub repo on vercel.com. `vercel.json` builds the Vite site into `dist/` and serves `/api/*` from `api/index.ts`, a serverless function that reuses the same Express app. Set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) in *Project → Settings → Environment Variables*. They are never in code.

**Rate limit on Vercel:** the Express limiter keeps its count in memory, and each Vercel function instance has its own memory, so on Vercel the shared limit comes from a Firewall rule: *Project → Firewall → New Rule* · if *Request Path* equals `/api/extract` · then *Rate Limit*, fixed window 60 s, 30 requests, keyed by IP, action *Deny (429)*. The in-app limiter still protects single-server deployments (Cloud Run, `npm start`).

**Google Cloud Run (alternative):** the `Dockerfile` runs the same app as one container:

```bash
gcloud run deploy scam-script-radar --source . --region asia-south1 --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=<your key>,GEMINI_MODEL=gemini-flash-latest
```

## Project structure

```
src/engine/script.ts       6-stage scam script, signal catalogue, facts with sources
src/engine/radar.ts        deterministic decision engine + family message
src/engine/coach.ts        adaptive question picker (asks about the predicted next stage)
src/engine/callerLines.ts  what a scammer says for each signal (shared by phone view, coach and game)
src/engine/game.ts         Red Flag Catcher game rules (pure state machine)
src/engine/practice.ts     scripted practice call
src/engine/text.ts         offline keyword extraction + sensitive-data redaction
src/api.ts                 combines taps, keyword rules and Gemini, then runs the engine
src/App.tsx                screen switching, header, bottom nav, phone side panel
src/components/            Home, Coach, Checklist, Practice, RedFlagGame, LiveRadar, PhoneMock,
                           SimpleAnalysis, RadarResult, StageTrack, SignalPicker, ReadAloud
server/app.ts              Express app: /api/extract, security, static files
server/gemini.ts           Gemini call with enum-constrained JSON + validation
api/index.ts               Vercel serverless entry (reuses server/app.ts)
tests/                     unit, server, client and evaluation tests (eval/baseline.ts = naive detector)
```

## Assumptions and limitations

- The user has to open the app and tap or type. It does not listen to calls, read messages or block payments; banks and UPI apps would need to build it in for that.
- It covers the digital-arrest / fake-authority script only, on purpose ("pick one, go deep").
- Facts come from public advisories by I4C (Ministry of Home Affairs), RBI and TRAI/DoT. Rules may need updating as scripts change, but what real agencies never do changes rarely.
- It cannot tell whether a voice or face is AI-generated. That is a deliberate choice: it judges the request, not the voice.
- English only, as required by the challenge.
- Results are advisory. When unsure, always hang up and call back on an official number.
