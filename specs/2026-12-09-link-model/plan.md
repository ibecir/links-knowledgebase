# Phase 4: Link model — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 Write `requirements.md`, `plan.md` and `validation.md`

1.2 `tech-stack.md`: the `links` column types, the status CHECK and the cascade (D1, D3, D5)

1.3 Commit: `Add Phase 4 link model spec`

## 2. Model and migration ✅
2.1 `app/models/link.py`: `Link(Base)` with the columns from requirements §1 and `CheckConstraint("status IN ('pending')", name="ck_links_status")`; `owner = relationship(back_populates="links")`

2.2 `app/models/user.py`: `links = relationship(back_populates="owner", passive_deletes=True)`; export `Link` from `app/models/__init__.py`

2.3 `alembic revision --autogenerate -m "create links table"`; review it (CHECK, `ondelete="CASCADE"`, `ix_links_owner_id`, `server_default`s); `alembic upgrade head`

2.4 Commit: `Add the Link model and migration`

## 3. Tests ✅
3.1 `tests/test_link_model.py`: the six cases in requirements §5

3.2 Commit: `Add tests for the Link model`

## 4. Validate and hand over ✅
4.1 Run every check in `validation.md`

4.2 Mark the plan groups ✅; list the local commits for the user to test and push. **Do not push.**
