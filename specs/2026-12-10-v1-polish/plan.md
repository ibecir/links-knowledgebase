# Phase 19: v1 polish and run instructions — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 Write `requirements.md`, `plan.md` and `validation.md`, with the findings of the phone/desktop and keyboard check

1.2 `roadmap.md`: Phase 19 wording

1.3 Commit: `Add Phase 19 v1 polish spec`

## 2. Responsive fixes ✅
2.1 Header: the full email on its own line on phones

2.2 Wrap long names in `TeamCard`, `ShareDialog` and `LinkCard`; keep the labels visible

2.3 36 px text actions on phones (`styles.textAction`, `LinkCard`)

2.4 Tests

2.5 Commit: `Show full emails and names, and larger tap targets, on phones`

## 3. Share dialog focus ✅
3.1 Focus the email field when the shares have loaded; test

3.2 Commit: `Focus the email field when the Share dialog opens`

## 4. README ✅
4.1 Quick start, demo script, other ports, reference sections

4.2 Commit: `Rewrite README around a quick start and demo script`

## 5. Validate and hand over ✅
5.1 Run every check in `validation.md`, including the phone and desktop screenshots again

5.2 Mark the plan groups ✅; list the local commits for the user to test and push. **Do not push.**
