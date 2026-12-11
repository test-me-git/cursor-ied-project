# Dynamic Text Processing System — Agent Rules

| Layer   | Target share | Responsibility                                      |
|---------|-------------|-----------------------------------------------------|
| MCP     | 40%         | Templates, variables, GitHub I/O, publish           |
| Skills  | 45%         | Parse, replace, validate, format                    |
| Agent   | 15% (10–20) | Ambiguity, missing vars, complex template semantics |

## Routing

1. **MCP first** — `read_template_*`, `fetch_variables_*`, `get_workflow_context`, `write_processed_output`.
2. **Skills second** — `parseTemplateVars`, `renderTemplate`, `validateOutput`, `assessComplexity`.
3. **Agent last** — only if `assessComplexity.needsAgent === true`; see [agents/complex-template-resolver.md](agents/complex-template-resolver.md).

Never use an Agent for: file reads, GitHub API calls, JSON/YAML parsing, or standard Mustache/Nunjucks substitution.