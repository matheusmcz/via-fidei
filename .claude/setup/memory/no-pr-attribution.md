---
name: no-pr-attribution
description: "Don't add the \"Generated with Claude Code\" line to PR descriptions in Via Fidei"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 51177bea-0b73-47d4-9011-d32a76a2e385
  modified: 2026-10-30T10:36:58.864Z
---

Leave out the "🤖 Generated with Claude Code" line at the end of PR descriptions.

**Why:** The user asked to remove it when PR #19 was created (2026-10-30).

**How to apply:** It applies to every PR body in this project. The user didn't comment on the `Co-Authored-By` line in commits, so keep it unless they say otherwise. See [[user-profile]].
