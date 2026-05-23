# /memory-compact Command

Archives old memory, prunes logs, and regenerates MEMORY.md summary.

## Steps

1. **Archive session log:** Move lines older than 7 days to `.claude/memory/archive/`
2. **Compact task files:** Move completed/cancelled tasks to `.claude/memory/archive/tasks/`
3. **Update MEMORY.md:** Regenerate the "Condensed Project Knowledge" section from active tasks, recent ADRs, and lessons
4. **Report:** Print memory stats (lines before/after, files archived)

## Run Schedule

- **Automatically:** When session log exceeds 500 lines (sessionend hook)
- **Manually:** `/memory-compact` when context feels bloated

## What Gets Archived

- Completed tasks older than 14 days
- Cancelled tasks older than 7 days
- Session log entries older than 7 days
- Superseded ADRs

## What Never Gets Archived

- Active tasks (open, in-progress, blocked)
- Accepted ADRs (they form the historical record)
- `.claude/memory/lessons.md` (permanent knowledge)
- `.claude/memory/architecture.md` (current state)
