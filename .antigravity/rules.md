# ⚡ Mandatory Agent Execution Protocol

### RULE 1: Architecture-First Navigation
- Before executing ANY task, ALWAYS inspect `ARCHITECTURE.md` first to locate relevant modules, paths, and patterns.

### RULE 2: No Broad Scans
- NEVER perform a broad repository scan, whole-codebase grep, or re-read untouched files unless explicitly commanded by the user.

### RULE 3: Targeted File Operations
- Directly open and inspect only the specific target file(s) needed for the requested task.

### RULE 4: Token Efficiency & Minimal Diffs
- Conserve tokens by avoiding unnecessary file indexing, unsolicited refactoring, or repeating code that does not need changes.
