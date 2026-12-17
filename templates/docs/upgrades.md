# Upgrade ledger

Append-only. One row per recursive-upgrade cycle. Newest at the bottom.

| date | slug | gap (evidence) | change | metric before → after | outcome |
|---|---|---|---|---|---|
| YYYY-MM-DD | <slug> | <fact> | <one line> | <n> → <n> | shipped / reverted / failed: why |

## Notes

- never edit a past row — add a new one;
- a cycle that changed nothing is still a row (outcome: `failed: <why>`);
- the next cycle reads the last 10 rows before choosing a gap.
