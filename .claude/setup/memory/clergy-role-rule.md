---
name: clergy-role-rule
description: "Product rule for clergy: one church at a time, role can change over time"
metadata:
  node_type: memory
  type: project
  originSessionId: 51177bea-0b73-47d4-9011-d32a76a2e385
  modified: 2026-10-29T18:36:56.419Z
---

Rule confirmed by the user on 2026-10-29: a clergy member is linked to only one church at a time, and their role can change (for example, vigário → pároco).

**Why:** In the schema, `role` sits on `clergy` (migration 005), so a role change overwrites the old one and the history can't show it.

**How to apply:** Model the role on the link (`church_clergy`), not on the person. Allow at most one active link per clergy member. The open questions are tracked as VF-003 in `docs/board.md`, and the model change as VF-025 (branch `chore/claude-setup`, 2026-10-29). See [[ask-before-assuming]].
