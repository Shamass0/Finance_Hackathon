# Rent Red Flags

**Live app:** https://shamass0.github.io/Finance_Hackathon/
**Challenge:** F4 · Money basics nobody taught us (Topic 10 Hackathon)

Check a rented flat before you sign. A first-year student about to rent their first flat in Lithuania saves the flats they are looking at, answers a short contract checklist for each one, and instantly sees a red / yellow / green safety result, a fair-price estimate and the exact questions to ask the landlord.

## The problem
Students sign their first rental contract without knowing what to check. Then they lose the deposit, get surprise utility bills (heating in winter) or can be asked to leave without notice. School never taught this, and nobody reads a contract checklist that feels boring.

## How it works
1. **Preferences:** your worries (deposit, bills, eviction, repairs, fees), city (Vilnius, Kaunas, Klaipėda, Šiauliai, Panevėžys, Marijampolė, Palanga), districts, max rent, size, rooms, flat / house / co-living.
2. **Dashboard:** all saved flats as cards with photo, 🟢🟡🔴 result, match % and price estimate. Sort them, or tick 2-3 to compare.
3. **Add a flat:** paste the listing text from aruodas.lt or skelbiu.lt and press **Auto-fill**, or type the details yourself. Auto-filled fields are marked "please check". Photos are optional: up to 3 per flat, from the gallery or the camera.
4. **Flat page:**
   - **Contract check:** 8 plain-language Yes / No / Not sure questions.
   - **Result:** a big traffic light and a verdict ("Do not sign yet" / "Ask these first" / "OK to sign"). The things you worry about come first. Each red or yellow item has a "What to ask" button and a "✓ Landlord agreed in writing" toggle that turns it green.
   - **Ask the landlord:** all open questions in one list, with a Copy button.
   - **At the viewing:** a 10-point checklist for the visit (damp, meters, heating, last winter's bills...).
   - **Money card:** the cash you need to move in, the money at risk from red flags (shown in red), the real yearly cost, and rent + bills as a share of your income (over 40% is the danger line). All are estimates.
   - **Tap-to-learn words:** an ⓘ next to words like deposit, notice period and indexation explains them in one sentence.
   - **District safety:** a link to the official police crime map (maps.ird.lt). The app gives no ratings of its own.
5. **Compare:** 2-3 flats side by side, with the best value in each row highlighted.

**Why it matters:** 27.4% of people in Lithuania renting at market price spend over 40% of their disposable income on housing, rent and utilities included (EU average: 18.5%). Source: [Eurostat, housing cost overburden rate by tenure status (ilc_lvho07c), 2023](https://ec.europa.eu/eurostat/databrowser/view/ilc_lvho07c/default/table?lang=en).

**Quick demo:** open the link and press **"Skip and try the example flat"**. It adds two fake example flats and opens them in Compare.

Other features: light / dark mode; everything is saved in your own browser (no account, no server); works on a phone.

> Example tool, not legal advice. District €/m² prices are rough estimates.

## Tech
Plain HTML, CSS and JavaScript, with no framework, backend or build step. It is hosted on GitHub Pages.
- `data.js`: questions, cities, districts, example flat
- `logic.js`: scoring, match %, price verdict, storage
- `app.js`: screens
- `style.css`, `index.html`

**Why the details are typed in, not read from the listing link:** a static site cannot read aruodas.lt or skelbiu.lt pages. The browser blocks it (CORS), the sites block bots, and scraping may break their terms. So the student copies a few fields and adds photos instead.

## How the course theory shaped the app
- **Value Proposition Canvas:**
  - The job is to find a safe flat that fits me.
  - The pains are the worries, and they reorder every result.
  - The gains are the match % and the fair-price check.
- **Customer segment:** students renting their first flat. The "Share summary" button also reaches parents, who often pay the deposit.
- **Rogers adoption:**
  - Low complexity: 8 short questions.
  - Trialability: the example flat, and no login.
  - Observability: the traffic light and match %.
  - Relative advantage: compare flats side by side.
- **Rapid prototyping:** three versions in one morning. Each version was tested and reviewed, then changed based on feedback (see the build log).

## Build log (9 December 2026)
| Time | Step |
|---|---|
| 08:50 | Repo created; tested commit and push |
| 08:55 | Project rules for the AI build assistant (CLAUDE.md, kept locally and removed from the repo at the end) |
| 09:12 | **v1:** worries, 8-question checklist, traffic light, landlord questions with Copy, example contract |
| 09:15 | v1 review fixes (saved-answer validation, confirm before reset, mobile layout) |
| 09:35-09:41 | **v2:** preferences, dashboard, add flat with photos, per-flat checklist, match %, price verdict, compare, banking-app theme |
| 09:45 | v2 review fixes (early red light, compare highlights, form checks) |
| 10:01-10:10 | **v3:** plain-language questions, "What to ask" button, 7 cities with districts, cinematic theme, light / dark mode |
| 10:15 | v3 review fixes (hidden sections on fast scroll, old data migration, short red-flag titles) |
| 10:20 | README; Safari cache fix (versioned file links) |
| 10:20-10:45 | Criteria audit; Money card (move-in cash, money at risk, yearly cost); IRD district safety link (fixed a 403 link, bigger button); worries-first note; housing-cost fact (Eurostat); example flat always reachable; fake example address |
| 10:50-11:01 | Paste-the-listing auto-fill; review with messy pastes (similar listings, loan calculator) and parser fixes |
| 11:01-11:12 | Rent vs income check; "Landlord agreed in writing" toggle; tap-to-learn words; viewing checklist; second example flat |
| 11:13 | Photo upload from the gallery as well as the camera (the picker had been camera-only on phones) |
| Final | Final review against all criteria, then "Final version" |

Built with Claude Code using parallel agents: content and logic, screens and theme, and a separate review agent that tested each version on a phone-sized screen.
