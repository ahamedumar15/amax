# Top contributor on the Overview: Shipped and Time tabs

**Change:** 160-top-contributor-tabs · **Created:** 2026-12-04 · **Review:** change

## Problem

The PFR "Amax Overview Page Improvements" (SCRUM-10, SCRUM-11; FR-4.1 to 4.5) asks for the Overview's top contributor
to be ranked two ways. Today Delivery performance names one person, ranked by tasks closed. That doesn't match the
proposals-shipped count shown under it, and nothing ranks people by the hours they log.

Decided: Q4 = yes. The Time leader counts the hours agents logged for the person.

Out of scope: SCRUM-12, 14, 15 and 16 (Overall summary, per-person approvals, GitHub alerts, category pie), and the
mock's old "Revenue" segment.

## Mock Delta

What changes on screen, and where to see it: [`160-top-contributor-tabs`](../../mock/index.html#160-top-contributor-tabs)

- Delivery performance gets a "Top contributor by" tab list, with Shipped (the default) and Time, above the person.
- **Shipped** names who owns the most proposals shipped to Prod this month ("4 proposals shipped to Prod").
- **Time** names who logged the most hours this month ("142.5 h logged this month, 61 h by agents for them").
- Each tab's person has a pin. The proposals-shipped count and its change stay as they are.
- The empty states, and the card without access to Time, are shown in the third card.

## Acceptance Criteria

1. **AC-1** **The tabs.** Delivery performance shows a tab list named "Top contributor by", holding Shipped (selected
   by default) and Time. It follows the WAI-ARIA tabs pattern:
   - `aria-selected` marks the current tab, and the tab panel is labelled by its tab;
   - only the selected tab is in the Tab order;
   - Left and Right arrows (wrapping), Home and End move to a tab and select it.
   Choosing a tab only changes the view. It writes nothing and doesn't reload the page.
2. **AC-2** **Shipped.** It names the person who owns (`owner_user_id`) the most proposals shipped to Prod this
   calendar month. It uses the same In Prod rule (`proposalInProd`), month and project filters as the "Proposals
   shipped to Prod this month" count. Ties go by name. The note reads "N proposal(s) shipped to Prod". This replaces
   the tasks-closed ranking.
3. **AC-3** **Time.** It names the person with the most hours logged in the same calendar month.
   - It counts every live time entry dated in the month, drafts included, deleted entries not.
   - Hours agents logged for the person count toward their total (Q4).
   - The note reads "X h logged this month, Y h by agents for them". The agents part is left out when Y is 0.
   - Ties go by the latest entry, then by name.
4. **AC-4** **Whose hours.** The Time ranking only covers hours the viewer may see under Time's own rule
   (`hoursVisibleTo`), so it never names, or counts, hours that Team time would hide from them.
5. **AC-5** **Empty states.** A month with no shipped proposals says "No completed proposals this month". A month
   with no visible hours says "No hours logged this month". The tab list stays.
6. **AC-6** **Module boundaries.** Delivery reads nothing from `time.*`. Time adds its leader through its own Overview
   hook, and `gatherOverview` merges the two into one card by a shared group key. `pnpm check:graph` passes.
   - A viewer without `time:read`, or a workspace without Time, sees Shipped alone, with no tab list.
   - If Time's hook fails, the Time tab says "Couldn't load" and Shipped still shows.
7. **AC-7** **Pins and chat.** Each tab's person has a `PinButton`. It resolves through a read tool that returns the
   month's top 5 with the same figures and visibility as the card:
   - `get_shipped_leaders` (Delivery) for Shipped;
   - `get_hours_leaders` (Time) for Time.
   Chat can answer "who shipped the most this month" and "who logged the most hours this month" with those tools.
8. **AC-8** **Accessibility.** axe finds no WCAG 2.2 AA violations on the Overview, in the light or dark theme, with
   either tab selected. Switching tabs has no animation when reduced motion is on.

## Tasks

## Verify
