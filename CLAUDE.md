# CLAUDE.md

## Read first
Before any work, read `specs/mission.md`, `specs/tech-stack.md` and `specs/roadmap.md`. The tech stack is non-negotiable: do not add, swap or remove libraries or tools unless `tech-stack.md` is updated first, with the user's agreement.

## Workflow for a phase
1. Find the next phase in `specs/roadmap.md` that has no ✅.
2. Branch from `main`: `feature/phase-<N>-<short-name>`.
3. **Ask the user about the feature spec** before writing it.
4. Create `specs/YYYY-MM-DD-<feature-name>/` with:
   - `requirements.md`: the scope, decisions and context
   - `plan.md`: numbered task groups
   - `validation.md`: the checks that must pass before merging
5. Implement only the current phase, following `plan.md` group by group. Mark each finished group with ✅.
6. Keep commits small and focused, with imperative subjects.
7. Run every check in `validation.md` before saying the work is done.
8. One PR per phase. When it merges, add ✅ to the phase heading in `specs/roadmap.md`.

## Rules
- Don't pull work forward from later phases, and don't over-engineer.
- Add or update tests for the changed behavior (once tests exist, from Phase 1).
- Update `README.md` whenever how-to-run changes.

## Local environment
- **No Docker.** PostgreSQL 17 runs locally on `localhost:5432`.
- Database `linkmanager`, user `becirisakovic`, no password:
  `postgresql+psycopg://becirisakovic@localhost:5432/linkmanager`
