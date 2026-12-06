# Scam Script Radar

[![CI](https://github.com/hasishinfant/scam-script-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/hasishinfant/scam-script-radar/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![React 19](https://img.shields.io/badge/React-19-149eca)
![Tests](https://img.shields.io/badge/tests-83%20passing-16a34a)

**Don't judge the voice. Read the script.**

A real-time assistant for people on a call with a fake "police", "CBI", "customs" or "courier" officer. In about 30 seconds it tells them whether the call follows India's **"digital arrest" scam script**, how far the scam has gone, **what the scammer will ask for next**, the fact that proves the caller is lying, and exactly what to say before hanging up.

**[Live demo](https://scam-script-radar-app.vercel.app/)** · **[40-second video](https://github.com/hasishinfant/scam-script-radar/releases/download/v1.0/scam-script-radar-demo.mp4)**

[![Scam Script Radar: the radar lights up stage by stage, a STOP alert appears, and practice mode ends in confetti](docs/demo-preview.gif)](https://github.com/hasishinfant/scam-script-radar/releases/download/v1.0/scam-script-radar-demo.mp4)

## The problem

"Digital arrest" scams follow the same script almost every time: a parcel, SIM or bank "problem" → a call handed to a fake officer → a video call with a uniform and forged papers → an accusation → "you are under digital arrest, don't tell anyone" → a transfer to a "safe" account.

Existing protection does not reach the victim at that moment. Caller-ID apps judge the number, which is easy to spoof. Deepfake detectors are unreliable, and a perfect fake defeats them. Generic warnings don't tell a panicking person whether *this* call is a scam or what to do *now*.

**The idea:** AI can fake *who* is calling. It cannot fake *what a real officer would never ask*. So the app checks the caller's requests against the scam script and against what real agencies never do, not the voice or face.

## Features

| | Feature | What it does |
|---|---|---|
| 🧭 | **Adaptive coach** | Asks one question at a time, always about the scammer's predicted next move, so each question is also a warning |
| 📡 | **Live radar** | Lights up the 6 stages of the script as answers come in, with "Next they will try: …" |
| ✋ | **STOP alert** | Interrupts the moment a giveaway appears, with the disproving fact, its official source, and the words to say |
| ✍️ | **Type what they said** | Free text is read by rules (and optionally Gemini); the coach quotes the caller's own words back |
| 👨‍👩‍👧 | **Family first** | Helper mode for a parent's call, a one-tap WhatsApp alert with no personal data, 112 and 1930 buttons |
| 🎭 | **Practice a scam call** | The app plays the scammer; every reply gets feedback, building the "hang up" reflex before a real call |
| 🎮 | **Red Flag Catcher** | A 2D game: tap scam lines before they reach "your savings", let normal lines fall. 6 levels, one per stage |
| 🔊 | **Read aloud** | Offline Indian-English speech for elderly and low-literacy users |

**Try it in 60 seconds:** open the [live demo](https://scam-script-radar-app.vercel.app/) → **On a call? Check now** → "A parcel in my name has drugs" → "Yes, they transferred my call to an officer" → STOP alert: *couriers never transfer your call to the police.*

## How it works

```
 Taps in the coach ─┐
 Keyword rules ─────┼─►  signal ids  ─►  analyze()  ─►  verdict · stage · next move · facts · what to say
 Gemini (optional) ─┘                   pure, tested
```

The scam is modelled as **6 stages** (bait → fake officer → fake proof → fear → isolation → money) and a catalogue of **signals**, each tied to a stage. Some signals are proof on their own because real agencies never do them, for example "digital arrest" (it does not exist in Indian law), questioning over video, or asking for money or an OTP. Each of these facts cites its source (I4C / Ministry of Home Affairs, RBI, TRAI).

`analyze()` in [`src/engine/radar.ts`](src/engine/radar.ts) is a pure function:

- **stage** = the furthest stage reached; **next move** = the script's following stage
- **STOP** if there is a disproving fact, the isolation or money stage is reached, or an "authority" is making threats
- **CAUTION** for early-stage signals only; **NO SIGNS** for normal-call signals (it never says "safe"); **NEED MORE INFO** when nothing matched

**AI is used narrowly, on purpose.** Gemini only reads free text and returns signal ids from a fixed enum (`responseJsonSchema`). It never decides the verdict, so the same input always gives the same, explainable answer. The model's output is validated with zod, unknown ids are dropped, and a quote is shown only if it literally appears in the user's text. Without a key, or if Gemini fails, the keyword rules still give a full verdict. *(The live demo currently runs on the rules only.)*

**Keyword rules read requests, not mentions.** "He asked for my OTP" and "wants my bank balance" are caught; "they did not ask for any OTP" and "never share your PIN" are not.

## Engineering highlights

- **Privacy by design:** OTP, account, card and phone numbers, emails and UPI ids are redacted **in the browser** before text leaves the device, and again on the server. No accounts, no database, no logging of user text. The only state is a 10-minute in-memory cache of AI answers, keyed by a SHA-256 fingerprint.
- **Prompt-injection resistant:** user text is wrapped as untrusted data, the model can only answer from an enum, and deterministic rules it cannot influence make the decision. Injection attempts are part of the test scenarios.
- **Hardened API:** CSP and security headers (helmet and `vercel.json`), HSTS, 4 KB body and 2,000-character limits, rate limiting, a 6-second AI timeout, and a server-only API key.
- **Fast first load:** only the home screen ships in the main bundle. Other screens are lazy-loaded, and the urgent coach and report screens are prefetched in the background. Hashed assets are cached for a year.
- **Resilient:** an error boundary keeps the app from going blank, and reloads automatically if a screen's file disappeared after a new deploy (at most once a minute, so it cannot loop). The client stops calling the AI once the server reports it is not configured.
- **Accessible:** 18 px base text, 56 px tap targets, keyboard and screen-reader support, a native modal for the STOP alert (focus stays inside, Escape closes), `aria-live` updates, reduced-motion support, and never colour alone.
- **Testable game:** Red Flag Catcher is a pure state machine (`step`, `tap`, `resume`) driven by `requestAnimationFrame`, so its rules are unit-tested, including a simulated perfect game.

## Testing and evaluation

```bash
npm test     # 83 tests: Vitest + supertest
```

The tests cover the decision engine, keyword rules and redaction, the API (validation, fallbacks, security headers, model-output checks, real 404s), coach logic, practice mode, the game rules and error recovery.

An offline evaluation runs 34 synthetic scenarios: scams in the scammer's words and in the victim's own words, normal calls, normal messages that merely mention an OTP or a parcel, ambiguous cases, and prompt-injection attempts. It compares the rules-only engine (no AI) with a naive scam-word detector:

| Synthetic scenarios (rules only, no AI) | Correct | Missed scams | False alarms |
|---|---:|---:|---:|
| Scam Script Radar | 34 / 34 | 0 | 0 |
| Naive scam-word detector | 12 / 34 | 19 | 3 |

> These are simulated results on scenarios written from public descriptions of the scam, by the same author as the rules. They show the logic works as designed, not real-world accuracy.

## Tech stack

**Frontend:** React 19, TypeScript (strict), Vite, Tailwind CSS 4 · **Backend:** Express 5, helmet, express-rate-limit, zod · **AI:** Google Gemini via `@google/genai` · **Hosting:** Vercel (static site + serverless API), Docker for any Node host · **Quality:** Vitest, supertest, GitHub Actions CI, 0 known dependency vulnerabilities

## Getting started

```bash
npm install
npm run dev:server   # API on http://localhost:8080
npm run dev          # site on http://localhost:5173 (proxies /api)
```

Production build: `npm run build && npm start` (plain Node, port 8080). The Gemini key is optional: set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) in the environment to turn on AI reading of free text; see `.env.example`.

**Deploy:** on Vercel, import the repo; `vercel.json` builds the site and serves `/api/*` from [`api/index.ts`](api/index.ts), which reuses the same Express app. Add `GEMINI_API_KEY` under *Settings → Environment Variables*. For a shared rate limit across serverless instances, add a Vercel Firewall rate-limit rule on `/api/extract`. The `Dockerfile` runs the same app on Cloud Run or any container host.

## Project structure

```
src/engine/script.ts     6-stage scam script, signal catalogue, facts with sources
src/engine/radar.ts      deterministic decision engine + family message
src/engine/coach.ts      adaptive question picker + signal merging
src/engine/text.ts       keyword and request rules, sensitive-data redaction
src/engine/game.ts       Red Flag Catcher rules (pure state machine)
src/engine/practice.ts   scripted practice call
src/api.ts               combines taps, rules and Gemini, then runs the engine
src/components/          Home, Coach, Checklist, RadarResult, Practice, RedFlagGame, LiveRadar, PhoneMock, …
server/app.ts            Express app: /api/extract, security, caching, static files
server/gemini.ts         Gemini call with enum-constrained JSON + validation
api/index.ts             Vercel serverless entry
tests/                   unit, API, client and evaluation tests
```

## Limitations

- It does not listen to calls or block payments; the user opens it and taps or types. Built into a bank or UPI app, the same engine could warn automatically.
- It covers the digital-arrest / fake-authority script only, in English.
- It cannot tell whether a voice or face is AI-generated. That is deliberate: it judges the request, not the voice.
- Its output is advice. When in doubt: hang up and call back on an official number. Already sent money? Call **1930** and report at [cybercrime.gov.in](https://cybercrime.gov.in).

---

Built by [Hasish Infant](https://github.com/hasishinfant).
