# Design System: FableChat — Functional Screen Language

## 1. Visual Theme & Atmosphere

FableChat should feel like a living manuscript opened after midnight: literary, intimate, and quietly cinematic rather than game-like or generically “AI.” Keep the established deep-navy and amber identity, but replace the current centered SaaS composition with an offset editorial layout, generous negative space, fine rules, marginal notes, folio numbers, and manuscript-inspired details.

- **Density:** 4/10 — gallery-airy with enough structure for a daily writing tool.
- **Variance:** 8/10 — intentionally asymmetric, with an editorial rhythm rather than repeated equal cards.
- **Motion:** 6/10 — fluid and atmospheric, never theatrical or distracting.
- **Voice:** intelligent, private, author-first, evocative, and restrained.
- **Signature motif:** a thin amber “story thread” that connects character, lore, and dialogue context without becoming decoration for its own sake.

## 2. Color Palette & Roles

Use one accent only. Amber communicates active state, warmth, focus, and authorship; do not introduce blue, purple, cyan, or multicolor gradients as secondary accents.

- **Midnight Manuscript** (#0F172A) — primary canvas and the dominant dark surface; never use pure black.
- **Deep Folio** (#151F33) — raised navigation, chat rails, and major section surfaces.
- **Slate Leaf** (#1E293B) — input wells, selected rows, and elevated content regions.
- **Parchment Ink** (#F3EDE2) — primary text and high-emphasis labels; warmer than pure white.
- **Ash Annotation** (#94A3B8) — descriptions, metadata, timestamps, and helper copy.
- **Quiet Rule** (#334155) — one-pixel dividers, input borders, and structural grid lines.
- **Ember Gold** (#F59E0B) — the only accent; primary actions, active navigation, focus rings, and the story-thread motif.

## 3. Typography Rules

- **Display:** Playfair Display — controlled editorial headlines, tight tracking, sentence case, and a maximum desktop hero size of 4.75rem. Italics may emphasize one meaningful phrase only.
- **Body/UI:** Plus Jakarta Sans — calm, legible interface copy with relaxed line-height and a maximum reading width of 65 characters.
- **Mono:** JetBrains Mono — folio numbers, chapter labels, timestamps, token counts, and compact metadata.
- Use weight, spacing, and color to establish hierarchy; avoid oversized display text as the only source of impact.
- Never use Inter or generic serif families such as Times New Roman, Georgia, Garamond, or Palatino.

## 4. Component Stylings

- **Primary buttons:** Ember Gold fill, Midnight Manuscript text, 0.875rem corners, no glow, and a tactile 1px downward press. Use at most one primary action per section.
- **Secondary buttons:** Transparent or Deep Folio fill with a Quiet Rule border. Hover by changing border and text color, not by scaling dramatically.
- **Character entries:** Treat characters like manuscript folios, not three matching SaaS cards. Use one featured wide portrait entry and two compact offset entries separated by rules and negative space. Each entry includes a generated or illustrated portrait medallion, character name, story role, one vivid sentence, and a restrained action.
- **Navigation:** Slim and editorial. The active destination receives a short amber underline or left rule, never a glowing pill.
- **Inputs:** Labels above fields, helper text below when necessary, visible amber focus ring, 48px minimum height, and no floating labels.
- **Chat composer:** A writing desk rather than a rounded floating capsule: broad multiline field, quiet border, explicit send action, and contextual tools aligned to a separate rail.
- **Loading:** Layout-matched skeletal lines with a slow amber-tinted shimmer. Never use generic circular spinners.
- **Empty states:** Show a small manuscript excerpt plus two or three “Story Spark” prompts that demonstrate the next action.
- **Errors:** Inline and specific, using text plus a structural left rule; do not rely on color alone.

## 5. Layout Principles

- Use a maximum 1400px grid with 12 desktop columns and generous outer margins.
- Hero uses a 7/5 asymmetric split: left-aligned literary statement on the left; a framed live-dialogue manuscript on the right. Embed a narrow character portrait between words at type height on desktop, then move it beneath the headline on mobile.
- Do not overlap content. Every visual and text block occupies its own clean spatial zone.
- Replace the equal three-card row with a 7/5 character composition: one featured folio plus a stacked pair.
- Use thin rules, folio numbering, margin annotations, and whitespace to create hierarchy before introducing containers or shadows.
- Keep major sections separated by `clamp(3rem, 8vw, 6rem)` vertical gaps.
- Use CSS Grid for macro layout. Do not use percentage `calc()` hacks.
- Full-height application screens use `min-height: 100dvh`, never `100vh`.
- Below 768px, all columns collapse to one, navigation becomes a clean menu, touch targets remain at least 44px, and horizontal scrolling is prohibited.

## 6. Motion & Interaction

- Use spring motion with stiffness 100 and damping 20 for drawers, menus, and selection changes.
- Reveal character entries in a short cascade; do not mount the entire collection at once.
- The active story thread may breathe gently through opacity from 65% to 100%. The live dialogue caret may pulse. No other perpetual motion is necessary.
- Hover states should translate elements by no more than 2px and emphasize rules or color instead of producing outer glows.
- Animate only `transform` and `opacity`. Never animate layout properties such as width, height, top, or left.
- Respect `prefers-reduced-motion` by removing loops and using instant state transitions.

## 7. Anti-Patterns (Banned)

- No emojis in product chrome, character portraits, buttons, labels, or decorative visuals.
- No Inter and no generic serif fonts.
- No pure black (#000000) and no pure-white-dominated UI.
- No purple, blue-neon, cyan, or rainbow gradient accents.
- No neon or outer-glow shadows.
- No large gradient-filled headline text.
- No centered hero composition.
- No three equal cards in a horizontal row.
- No excessive rounded pills, floating capsules, or cards inside cards.
- No overlapping text or imagery.
- No custom mouse cursors.
- No “Watch demo,” “Learn more,” “Scroll to explore,” or other filler CTAs.
- No generic AI language such as “Elevate,” “Seamless,” “Unleash,” or “Next-Gen.”
- No fake statistics, generic placeholder names, or decorative badges without product meaning.
- No broken stock-photo links; use deliberate generated portraits, local assets, or restrained SVG artwork.
