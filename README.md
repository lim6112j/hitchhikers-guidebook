# 지구를 여행하는 히치하기커를 위한 안내서

A working AI-powered infinite visual browser inspired by [flipbook.page](https://flipbook.page/). Enter a topic, get an original 16:9 illustration with semantic hotspots, and follow those hotspots into new scenes.

## Features

- OpenRouter image generation with server-only credentials
- AI-generated titles, captions, and 4–6 clickable hotspots per scene
- Branch-aware journey history with back/forward navigation
- IndexedDB persistence across reloads
- Shareable topic links, image downloads, and keyboard navigation
- Responsive landing page and immersive reader
- English/Korean language selection with saved preference and localized generated metadata
- In-scene Q&A with saved conversations, follow-up questions, and explicit new-scene branching
- Focused tests for validation, parsing, provider integration, journey state, Q&A, and storage

## Requirements

- Node.js 20.19+ (Node 22 recommended)
- An OpenRouter API key with access to the configured image and text models

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template and add your key:

   ```bash
   cp .env.example .env.local
   ```

   Set `OPENROUTER_API_KEY` in `.env.local`. The key is read only by server code and is never sent to the browser.

3. Run the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

For production:

```bash
npm run build
npm run start
```

## Model configuration

Defaults:

- Image: `google/gemini-2.5-flash-image`
- Hotspot metadata: `google/gemini-3.1-flash-lite`

Override them with `OPENROUTER_IMAGE_MODEL` and `OPENROUTER_TEXT_MODEL` if needed. Image models must support OpenRouter's `/api/v1/images` endpoint.

## Verification

```bash
npm test
npm run typecheck
npm run lint
npm run build
npm audit
```

## Project structure

- `src/app/api/generate/route.ts` — validated generation endpoint
- `src/app/api/ask/route.ts` — validated in-scene question endpoint
- `src/lib/openrouter.ts` — server-side provider calls and scene assembly
- `src/lib/scene-qa.ts` — question validation, prompt building, and answer parsing
- `src/lib/flipbook.ts` — prompt, validation, response, and hotspot parsing
- `src/lib/journey.ts` — branching journey state
- `src/lib/storage.ts` — IndexedDB persistence
- `src/components/` — landing page, reader, scene frame, and controls

## Notes

- Generated images are returned as inline data URLs, so they do not expire after OpenRouter's signed-URL window.
- The first version stores one active journey per browser. Starting a new journey clears that local path after confirmation.
- The generation and question endpoints have in-process per-client rate limits and concurrency caps. Set `TRUST_PROXY=1` only when `x-forwarded-for` comes from a trusted proxy; otherwise the limiter uses `x-real-ip` or a shared local key. Use a shared limiter at the infrastructure layer when deploying across multiple instances.
- Preview photography on the landing page is served locally from `public/images/`; reader scenes are generated live.
