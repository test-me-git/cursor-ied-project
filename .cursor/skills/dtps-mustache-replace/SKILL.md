---
name: dtps-mustache-replace
description: Replace {{ variable }} placeholders using Nunjucks (default) or Mustache engines. Use for routine substitution after variables are parsed.
---

# DTPS Variable Replacement

## Engines

| Engine | When |
|--------|------|
| `nunjucks` (default) | Compatible with `skills/action-text-variables` (`{% if %}`, `{% for %}`, `{{ dotted.paths }}`) |
| `mustache` | Simple `{{ key }}` only |

```javascript
const { renderTemplate } = require('@dtps/core')
const { text } = { text: renderTemplate(template, vars, 'nunjucks') }
```

## Constraints

- Run only after `parseTemplateVars`.
- Do **not** invoke Cursor subagents for substitution.
- Count weighted operations toward **Skills (45%)**.