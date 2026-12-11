---
name: dtps-vars-yaml-json
description: Parse YAML or JSON template variable dictionaries for Mustache/Nunjucks rendering. Use when handling template-vars from Actions, files, or MCP.
---

# DTPS YAML/JSON Variables

## Skills implementation

Use `@dtps/core` `parseTemplateVars` — mirrors `skills/action-text-variables` `parseTemplateVars`.

```javascript
const { parseTemplateVars } = require('@dtps/core')
const vars = parseTemplateVars(rawString)
```

## MCP for source text

- Local: `fetch_variables_file`
- GitHub: `fetch_variables_github`
- Workflow defaults: `get_workflow_context` (map `GITHUB_*` to template keys in Agent layer if missing)

## Rules

- Accept JSON object or YAML mapping only (not arrays at root).
- Never guess types; invalid input throws before render.
- Counts toward **Skills workload (45% target)**.