# Phase 19: v1 polish and run instructions — Requirements

- **Roadmap phase:** Phase 19 (the last v1 phase)
- **Branch:** `feature/phase-19-v1-polish`
- **Date:** 2026-12-10

## Context

Phases 0–18 are merged: links, teams and sharing work end to end. This phase checks the UI on a phone and a desktop, fixes what the check finds, and rewrites the README so a newcomer can go from nothing to a running demo.

### What the check found
Screenshots at 375 px and 1280 px of every page and dialog, with seeded data that includes long titles, URLs, team names and emails, plus a keyboard Tab pass through every page and dialog in Chrome:
- **No horizontal overflow** on any page at either width.
- **Focus styles:** every one of the 56 focus stops shows a ring or outline. Nothing to fix.
- **Phone header:** the signed-in email is cut to about 12 characters ("p19-bob@e…"). With two people demoing, you cannot tell who you are.
- **Long names are cut off** in the members of a team card and in the Share dialog's shares list. On touch screens there is no tooltip, so the full email can never be read. In the shares list the `team` tag is inside the cut-off text and disappears.
- **Small tap targets:** Edit, Share, Delete, Remove, Revoke, Links, Rename and Leave are about 28 px tall: above WCAG's 24 px minimum, but cramped for thumbs.
- **Share dialog focus** starts on **Done** at the bottom, because it is the only control while the shares load.
- **Empty states** on My links, Shared with me, Teams, a team's links and the Share dialog all say what is missing and what to do. Kept as they are.

## Scope

### In scope
1. **Header:** on phones the email moves to its own line under the app name, shown in full ("Signed in as …", wrapping if needed). From `sm` up it stays inline next to **Switch user**.
2. **Long names wrap instead of being cut off**: team member emails, the Share dialog's shares, and "Shared by …" on link cards. The `owner` / `you` labels and the `team` tag stay visible.
3. **Tap targets:** the text action buttons are at least 36 px tall on phones, and compact again from `sm` up.
4. **Share dialog:** when the shares have loaded, focus moves to the email field.
5. **README** rewritten around a **Quick start**: database → migrations → backend → frontend → tests, in order, followed by a **demo script** with two emails and one team that walks through links, a team and sharing (`view` and `edit`). The per-feature detail stays as a reference section below. It also explains running on other ports (API port, Vite port, `VITE_API_URL`, `CORS_ORIGINS`).
6. **Tests** for 1–4.

### Out of scope
- Any backend change or new endpoint
- Page titles per route, dark mode, animations, a component library
- Screenshot or end-to-end test tooling in the repo (the check used headless Chrome from a scratch folder; no new dependency)
- RAG and MCP (Phases 20+)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | Wrap long emails and names (`break-all` / `break-words`) instead of truncating | Touch screens have no tooltip, so truncated text can never be read; wrapping costs at most a line. |
| D2 | 36 px minimum for the text actions on phones, not 44 px | 44 px would make every card much taller; 36 px is comfortable and keeps the cards compact. WCAG 2.2 AA asks for 24 px. |
| D3 | Focus the email field once the Share dialog has loaded, not on every switch back to **Person** | Moving focus while someone arrows through the radio buttons would be surprising. |
| D4 | The README leads with one ordered Quick start and a demo script; the details become a reference | The roadmap asks for the full setup in order. Newcomers need the path first and the details second. |
