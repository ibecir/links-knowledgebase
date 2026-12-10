# Mission

## What we are building

**Link Manager** is a small web application where people save links they care about, manage them (create, read, update, delete), and **share them with other people and with teams**. Every new link starts with the status **`pending`**.

Later, each link will be sent through an API call to a **RAG (Retrieval-Augmented Generation) service**. That service builds a knowledge base from the link's content, so users can ask questions in natural language and get answers grounded in the links available to them. The same capabilities will also be exposed as an **MCP tool**, so AI assistants can add links and query the knowledge base directly.

## Who it is for

Individuals and small groups, such as students, study groups, developers and research teams, who collect articles, docs and references, share them with each other, and want to *ask* their collection a question instead of rereading it.

## Users and identity

- There is no password and no OAuth. A user identifies themselves with an **email address** only.
- Signing in with an email gets the matching user or creates it and returns a token (a JWT, valid for 7 days). The token is kept in client state (Zustand, persisted to `localStorage`) and sent with every API request.
- Any valid email can be named when sharing or adding a team member, even one that has never used the app. A user record is created automatically, and that person sees everything shared with them the first time they sign in.
- This is a deliberate trade-off for simplicity. It is not a security boundary.

## v1 features

### Links
- Each user owns the links they create and can create, read, update and delete them.
- The default status is `pending`.

### Teams
- Any user can create a team and becomes its **owner**.
- The owner adds and removes members **by email**. There are no invites and no approval step.
- Members can leave a team. Only the owner can rename or delete it.

### Sharing
- The owner of a link can share it with **an individual (by email)** or with **a team**.
- Each share has a permission chosen by the owner:
  - **`view`**: the recipient can see the link and its status.
  - **`edit`**: the recipient can also change the link's title and URL.
- Only the owner can delete a link, share it again or revoke a share.
- When a user receives the same link more than once (directly and through a team), the **highest** permission applies.
- Users see three views: **My links**, **Shared with me**, and per-team **Team links**.

## Core principles

1. **Simple first.** Build the smallest thing that works, then grow it in small phases (see [roadmap.md](roadmap.md)).
2. **Clean and functional over fancy.** A minimal, warm, mobile-first UI with no unnecessary screens or features.
3. **Explicit contracts.** The backend speaks JSON only, validates with Pydantic and returns meaningful HTTP status codes. The frontend talks to it through a single API service file.
4. **Access is checked on the server.** Every link request is checked against ownership, direct shares and team shares. The UI only reflects what the server allows.
5. **Ready for what comes next.** The link `status` field and a clean services layer let RAG ingestion and the MCP tool plug in later without a rewrite.
6. **No over-engineering.** No auth system beyond the email-only token, no complex state libraries, no abstractions without a current need.

## Link lifecycle

| Status       | Meaning                                                    | Introduced in |
|--------------|------------------------------------------------------------|---------------|
| `pending`    | Saved, not yet sent to the knowledge base (default)        | CRUD phases   |
| `processing` | Sent to the RAG service, ingestion in progress             | RAG phases    |
| `ready`      | Ingested; the link's content can be queried                | RAG phases    |
| `failed`     | Ingestion failed; can be retried                           | RAG phases    |

## Asking questions (later)

When asking a question, the user picks the **scope** of links it is answered from:
- **Mine**: only links the user owns
- **A specific team**: links shared with that team
- **Everything**: owned links plus all links shared with the user, directly or through teams

Answers never draw on links the user cannot access.

## Success looks like

- A user signs in with an email, adds a link and sees it listed as `pending`, on a phone or a desktop.
- A user creates a team, adds two colleagues by email and shares a link with the team as `view`. Both colleagues see it under that team.
- A user shares a link with one person as `edit`. That person can fix its title but cannot delete it.
- *(Later)* A user asks "What did that article say about X?" scoped to a team and gets an answer based on that team's links.
- *(Later)* An AI assistant uses the MCP tool to do the same.

## Out of scope

- Password authentication, OAuth, roles beyond owner/member and view/edit
- Invitations, email notifications, approval flows
- Public links or public profiles
- Browser extensions, mobile native apps
- Heavy state management (Redux, MobX and similar)
