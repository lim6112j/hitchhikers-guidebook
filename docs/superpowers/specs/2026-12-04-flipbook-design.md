# 지구를 여행하는 히치하기커를 위한 안내서 Design

## Intent
Build a working AI-powered infinite visual browser inspired by flipbook.page. A visitor enters a topic, receives an original illustrated scene, and explores connected ideas by clicking semantic hotspots.

## Goals
- Server-only OpenRouter integration using `OPENROUTER_API_KEY`.
- Generate a 16:9 illustration and 4–6 meaningful hotspots for each scene.
- Preserve journey history in the browser and allow back/forward navigation.
- Responsive, polished landing and reader experiences with clear loading and error states.
- Download the current illustration and start a new journey.

## Non-goals
- User accounts, collaboration, or a hosted database in the first version.
- PDF upload or document-to-flipbook conversion.
- Exact reproduction of the original site's proprietary assets.

## Decisions
- Next.js App Router, React, TypeScript, and Tailwind CSS.
- OpenRouter Image API for illustrations; a lightweight text model for hotspot metadata.
- Browser local storage for journey persistence.
- Images are returned inline as data URLs so generated scenes do not expire.

## User experience
The landing screen uses a warm paper background, oversized editorial type, a large prompt composer, and example journeys. The reader places the generated scene in a browser-like frame with numbered hotspot controls, a compact journey rail, and a composer for further exploration.

## Error behavior
Missing credentials, invalid input, provider failures, and malformed model output produce actionable, non-sensitive errors. No API key is exposed to the client.
