# Rent Red Flags

**Live app:** https://shamass0.github.io/Finance_Hackathon/
**Challenge:** F4 · Money basics nobody taught us (Topic 10 Hackathon)

Check a rented flat before you sign. A first-year student about to rent their first flat in Lithuania saves the flats they are looking at, answers a short contract checklist for each one, and instantly sees a red / yellow / green safety result, a fair-price estimate and the exact questions to ask the landlord.

## The problem
Students sign their first rental contract without knowing what to check. Then they lose the deposit, get surprise utility bills (heating in winter) or can be asked to leave without notice. School never taught this, and nobody reads a contract checklist that feels boring.

## How it works
1. **Preferences:** your worries (deposit, bills, eviction, repairs, fees), city (Vilnius, Kaunas, Klaipėda, Šiauliai, Panevėžys, Marijampolė, Palanga), districts, max rent, size, rooms, flat / house / co-living.
2. **Dashboard:** all saved flats as cards with photo, 🟢🟡🔴 result, match % and price estimate. Sort them, or tick 2-3 to compare.
3. **Add a flat:** optional photos plus the details from the listing (price, deposit, m², rooms, floor, heating, build year...).
4. **Flat page:**
   - **Contract check:** 8 plain-language Yes / No / Not sure questions.
   - **Result:** a big traffic light. The things you worry about come first, and each red or yellow item has a "What to ask" button.
   - **Ask the landlord:** all questions in one list, with a Copy button.
   - **Money card:** the cash you need to move in, the money at risk from red flags (shown in red) and the real yearly cost. All three are estimates.
   - **District safety:** a link to the official police crime map (maps.ird.lt). The app gives no ratings of its own.
5. **Compare:** 2-3 flats side by side, with the best value in each row highlighted.

**Why it matters:** 27.4% of people in Lithuania renting at market price spend over 40% of their disposable income on housing, rent and utilities included (EU average: 18.5%). Source: [Eurostat, housing cost overburden rate by tenure status (ilc_lvho07c), 2023](https://ec.europa.eu/eurostat/databrowser/view/ilc_lvho07c/default/table?lang=en).

**Quick demo:** open the link, save any preferences, then press **"Try the example flat"**.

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
| 08:55 | Project rules for the AI build assistant (CLAUDE.md) |
| 09:12 | **v1:** worries, 8-question checklist, traffic light, landlord questions with Copy, example contract |
| 09:15 | v1 review fixes (saved-answer validation, confirm before reset, mobile layout) |
| 09:35-09:41 | **v2:** preferences, dashboard, add flat with photos, per-flat checklist, match %, price verdict, compare, banking-app theme |
| 09:45 | v2 review fixes (early red light, compare highlights, form checks) |
| 10:01-10:10 | **v3:** plain-language questions, "What to ask" button, 7 cities with districts, cinematic theme, light / dark mode |
| 10:15 | v3 review fixes (hidden sections on fast scroll, old data migration, short red-flag titles) |
| 10:20 | README; Safari cache fix (versioned file links) |
| Late morning | Criteria audit; Money card (move-in cash, money at risk, yearly cost); IRD district safety link; worries-first note, Eurobarometer fact, example flat always reachable, fake example address |
| Final | Final review against all criteria, then "Final version" |

Built with Claude Code using parallel agents: content and logic, screens and theme, and a separate review agent that tested each version on a phone-sized screen.
