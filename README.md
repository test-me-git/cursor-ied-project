# AI-Powered Dynamic Text Processing System (DTPS)

Modular text templating and variable replacement aligned with [skills/action-text-variables](https://github.com/skills/action-text-variables), structured as **MCP (40%)**, **Skills (45%)**, and **Agents (15%)**.

## Architecture

```mermaid
flowchart LR
  subgraph MCP["MCP Layer ~40%"]
    T[read_template_*]
    V[fetch_variables_*]
    C[get_workflow_context]
    W[write_processed_output]
  end
  subgraph Skills["Skills Layer ~45%"]
    P[parseTemplateVars]
    R[renderTemplate]
    Val[validate / assess]
    F[formatOutput]
  end
  subgraph Agent["Agent Layer ~15%"]
    A[complex-template-resolver]
  end
  MCP --> Skills
  Skills -->|needsAgent| Agent
  Agent --> Skills
  Skills --> W
```

| Package | Role |
|---------|------|
| `packages/mcp-server` | MCP tools over stdio (`.vscode/mcp.json`) |
| `packages/core` | Deterministic parse/render/validate (Skills runtime) |
| `packages/orchestrator` | Pipeline, metrics, CLI for Actions |
| `.cursor/skills/dtps-*` | Cursor Skill instructions per capability |
| `agents/complex-template-resolver.md` | LLM agent for ambiguous/missing vars only |

## Quick start

```bash
npm install
npm run build
npm test

node packages/orchestrator/bin/dtps.js \
  --template-file examples/hello.md \
  --vars-file examples/vars.yaml \
  --output dist/out.md
```

Missing `login` with agent enabled (maps `GITHUB_ACTOR`):

```bash
set GITHUB_ACTOR=your-user
node packages/orchestrator/bin/dtps.js \
  --template-file examples/hello.md \
  --vars-file examples/vars-missing.yaml
```

## MCP server

```bash
npm run mcp
```

Tools: `read_template_file`, `read_template_github`, `fetch_variables_file`, `fetch_variables_github`, `get_workflow_context`, `write_processed_output`, `publish_github_issue_comment`.

GitHub fetch/publish requires [`gh`](https://cli.github.com/) authentication (`gh auth login`).

## Metrics

Each run reports:

- `elapsedMs`
- `workloadPercent` — `{ mcp, skills, agent }` vs targets 40/45/15
- `tokens` — agent-layer estimates
- `operations` — weighted audit trail

## GitHub Actions

See `.github/workflows/dtps-process.yml`. Output field compatible with `updated-text` from the reference action.

## Cursor usage (Customize / MCP pane)

Cursor does **not** read `.vscode/mcp.json` for MCP. Use **`.cursor/mcp.json`** (`mcpServers` key).

1. Open this repo as the **workspace root** (`cursor_ied_project`).
2. Run `npm install` once (builds MCP server via `postinstall`).
3. **Reload the window** or start a **new chat** (skills load at session start).
4. Open **Customize** (sidebar) → confirm **dtps-text-processing** under MCP; enable if toggled off.
5. **Settings → Rules → Agent Skills** — you should see `dtps-orchestrate`, `dtps-template-load`, etc. (folder name must match `name:` in each `SKILL.md`).
6. Invoke skill **dtps-orchestrate** or ask the agent to use DTPS MCP tools.
7. Subagent **complex-template-resolver** lives in `.cursor/agents/` (also `agents/` + `AGENTS.md` for docs).

VS Code / Copilot still use `.vscode/mcp.json` (`servers` key) if you use that stack in parallel.

## Reference

Cloned upstream for comparison: `reference/action-text-variables/`.