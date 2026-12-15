#!/bin/bash
# SessionStart hook: inject the using-superpowers skill (adapted from obra/superpowers, MIT).
set -eu
ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
SKILL="$ROOT/.claude/skills/using-superpowers/SKILL.md"
[ -r "$SKILL" ] || exit 0
python3 - "$SKILL" "$ROOT" <<'PY'
import json, sys
import os
skill = open(sys.argv[1], encoding="utf-8").read()
def head(name, n):
    try:
        return "".join(open(os.path.join(sys.argv[2], "docs", name), encoding="utf-8").readlines()[:n])
    except OSError:
        return "(missing)"
mem = ("\n\n<project-memory>\n## docs/PROGRESS.md (head)\n" + head("PROGRESS.md", 40) +
       "\n## docs/GAME_DESIGN.md (head)\n" + head("GAME_DESIGN.md", 40) + "\n</project-memory>")
ctx = ("<EXTREMELY_IMPORTANT>\nYou have superpowers. Skills live in .claude/skills/ and are "
       "invoked with the Skill tool. Project rules in CLAUDE.md (plan first, small files, "
       "iOS touch/perf first) take precedence.\n\n" + skill + "\n</EXTREMELY_IMPORTANT>" + mem)
print(json.dumps({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": ctx}}))
PY
