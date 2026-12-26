---
name: release-highlights
description: >-
  Finish a KinkCheck.Top release by generating a short demo video and social
  post. Use when preparing release highlights for a new production release.
---

# Release Highlights

Create a short demo video and social post covering what actually ships to
KinkCheck.Top production since the last release.

## 1. Commit range

Diff `<prev>..<target>`, with `<target>` defaulting to `daddy`. Find `<prev>`
from the `/tree/<sha>` footer link on `https://kinkcheck.top`, or from the
previous `workflow_dispatch` run's logged `GIT_SHA`, not `headSha`, if already
deployed.

## 2. Filter changes

Drop changes that do not matter to production users: anything confined to
`src/pages/internal/` or `/internal/*`, Bottom-only features gated behind
`GIT_REF !== "daddy"`, legal, privacy, or compliance tweaks like consent gates
or policy redirects, and non-user-facing chores.

Promotions count as new features. When a commit moves something out of
`/internal` or removes a `GIT_REF !== "daddy"` gate, include the whole newly
exposed feature, not just the move commit.

## 3. Select highlights

Group related commits into concrete, specific changes users will actually
notice. Avoid vague catch-all summaries.

- **Video**: 3 to 6 major improvements that demo well visually.
- **Post**: the most important remaining changes.

## 4. Record the video

Make a 60 fps demo under 60 seconds, defaulting to a square `1:1` aspect ratio
so it plays well on both phones and desktop. Aim for a snappy, playful, polished
product reel that stays glanceable on a phone rather than a gimmicky social
story. Layout, transitions, and visual direction are up to you so releases do
not all look the same. Good options to consider include purposeful zooms, mobile
viewports where relevant, and an end card displaying the release version from
`package.json` alongside key highlights.

Keep on-screen text minimal: short, punchy labels, skipping subheadings unless
they clarify an opaque label or behavior in plain English. Give each beat room
to breathe so viewers can read the label and watch the interaction, using more
of the 60-second budget instead of rushing cuts.

Build and serve `<target>` locally with `GIT_REF=daddy npm run build` and
`npm run preview`, never `npm run dev`, so there are no Bottom banners, dev
toolbars, or dev-server flicker, and test actions stay off the live site.
Capture the site in headless Chromium via Playwright or CDP with
`deviceScaleFactor` set to `2` or higher so zooms stay crisp. Trigger real hover
and click/tap interactions and step active CSS transitions at 60 fps via
`document.getAnimations()` so the site's real animations come through cleanly.
Capture any UI pieces reused on custom cards directly from the built page at the
same DPR.

- Render the `KinkCheck.Top` logo in Unifont with the colors from
  `src/components/HeaderLogo.astro` on any custom cards or overlays.
- Keep safe-area clearance inside any phone mockup so rounded corners never clip
  the page.
- Keep cause and effect visible when changing UI controls. On phone views, use
  touch highlights rather than a mouse cursor, and hold taps or picker choices
  long enough to read before dialogs close.
- Inspect rendered frames before delivering to catch navigation or paint
  flashes, misaligned overlay text, or rushed cuts.

## 5. Write the post

Write one post of less than 240 characters focused on the remaining highlights.
Avoid repeating the video, though mentioning headline features in both is fine.

## Output

Return the video path, the post text, and a brief note of what is in the video
versus the post.
