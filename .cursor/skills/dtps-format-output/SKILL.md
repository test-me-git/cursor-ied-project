---
name: dtps-format-output
description: Format and validate final processed text for GitHub Actions outputs and file writes. Use after rendering completes.
---

# DTPS Output Format & Validation

## Format

```javascript
const { formatOutput, validateOutput } = require('@dtps/core')
const finalText = formatOutput(rendered, { eol: 'lf', finalNewline: true })
```

## Validate

- `minLength`, `requiredSubstrings` via `validateOutput`.
- Fail CI if `ok === false`.

## Publish (MCP)

- `write_processed_output` for artifacts.
- `publish_github_issue_comment` when posting to issues/PRs (requires `gh` auth).