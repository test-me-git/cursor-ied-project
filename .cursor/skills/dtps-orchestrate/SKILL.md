---
name: dtps-orchestrate
description: Run the full DTPS pipeline—MCP load, Skills process, Agent only if complex. Use for GitHub Actions or local template automation end-to-end.
---

# DTPS Orchestration

## CLI (preferred for CI)

```bash
npm install
npm run build
node packages/orchestrator/bin/dtps.js \
  --template-file examples/hello.md \
  --vars-file examples/vars.yaml \
  --output dist/output.md
```

GitHub template:

```bash
node packages/orchestrator/bin/dtps.js \
  --github-template skills/action-text-variables/examples/hello.md \
  --vars "login: octocat"
```

## Layer order

1. MCP — load template + vars + context.
2. Skills — parse, render, validate, format.
3. Agent — only if `assessComplexity.needsAgent` (or `--no-agent` to skip).

## Metrics

Every run returns `metrics.workloadPercent` (mcp / skills / agent) and `tokens` estimates. Target: **40 / 45 / 15**.

## Reference

Behavior aligns with https://github.com/skills/action-text-variables (`updated-text` output).