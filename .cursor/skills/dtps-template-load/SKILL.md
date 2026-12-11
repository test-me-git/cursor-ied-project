---
name: dtps-template-load
description: Load text templates from local files or GitHub via DTPS MCP tools. Use when starting template processing or sourcing templates from repositories.
---

# DTPS Template Load

## MCP tools (always use for I/O)

| Source | Tool |
|--------|------|
| Local file | `read_template_file` |
| GitHub repo | `read_template_github` (`owner`, `repo`, `path`, optional `ref`) |

## Workflow

1. Prefer `read_template_file` when the template is in the workspace.
2. For cross-repo templates (same pattern as [action-text-variables](https://github.com/skills/action-text-variables)), use `read_template_github` or checkout + `read_template_file`.
3. Return raw template string to the Skills layer — do not replace variables here.
4. Record that this step counts toward **MCP workload (40% target)**.

## GitHub Actions parity

Equivalent to `template-file` input on `skills/action-text-variables@v4`.