#!/bin/bash
# SessionStart hook: inject the using-superpowers skill (adapted from obra/superpowers, MIT).
set -eu
ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
SKILL="$ROOT/.claude/skills/using-superpowers/SKILL.md"
[ -r "$SKILL" ] || exit 0
python3 - "$SKILL" "$ROOT/CLAUDE.md" <<'PY'
import json, sys
skill = open(sys.argv[1], encoding="utf-8").read()
ctx = ("<EXTREMELY_IMPORTANT>\nYou have superpowers. Skills live in .claude/skills/ and are "
       "invoked with the Skill tool. Project rules in CLAUDE.md (plan first, small files, "
       "iOS touch/perf first) take precedence.\n\n" + skill + "\n</EXTREMELY_IMPORTANT>")
print(json.dumps({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": ctx}}))
PY
