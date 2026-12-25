# Skills

What is true now. Every skill and action in `src/data/skills.ts` and `src/data/actions.ts` has a row here; the audit checks names, ids and every number.

## XP curve

XP needed to go from level L to L+1 is `XP_BASE × XP_GROWTH^(L−1)` with `XP_BASE` 50 and `XP_GROWTH` 1.08 (D1). There is no level cap: any amount of XP maps to a level. Levels are derived from total XP and never stored.

## Skill list

There is 1 skill.

| Id | Name | Kind |
|---|---|---|
| woodcutting | Woodcutting | gathering |

## Actions

A character repeats its action until stopped. Inputs come from the shared bank; if they run out the action waits. Values are placeholders (D6).

| Id | Skill | Name | Level | Seconds | XP | Inputs | Outputs |
|---|---|---|---|---|---|---|---|
| chop_normal_tree | woodcutting | Normal Tree | 1 | 3 | 10 | none | 1 normal_logs |
