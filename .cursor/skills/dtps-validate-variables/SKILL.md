---
name: dtps-validate-variables
description: Validate missing template variables and unresolved placeholders after render. Use before publishing output or escalating to the complex-template agent.
---

# DTPS Variable Validation

## Steps

1. `extractPlaceholders(template)` — required root keys.
2. `rootKeysPresent(vars, roots)` — missing/extra keys.
3. `renderTemplate` then `findUnresolvedTokens(text)` — leftover `{{ }}`.
4. `assessComplexity(template, vars, { text })` — sets `needsAgent`.

```javascript
const { assessComplexity, validateOutput } = require('@dtps/core')
```

## Escalation

If `needsAgent`, hand off to `agents/complex-template-resolver.md` — not to MCP.

Counts toward **Skills workload**.