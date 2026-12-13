#!/usr/bin/env node
/**
 * Smoke-invokes DTPS MCP tools (stdio) + @dtps/core skills paths + orchestrator.
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

const report = {
  mcpTools: {},
  skills: {},
  packages: {},
  agents: {},
  plugins: {},
  errors: []
}

function ok(name, layer, detail) {
  report[layer][name] = { status: 'executed', ...detail }
}

function fail(name, layer, err) {
  report[layer][name] = { status: 'failed', error: String(err.message || err) }
  report.errors.push({ name, layer, error: String(err.message || err) })
}

async function invokeMcpTools() {
  const transport = new StdioClientTransport({
    command: 'node',
    args: [path.join(root, 'packages/mcp-server/dist/index.js')]
  })
  const client = new Client({ name: 'dtps-invoker', version: '1.0.0' }, { capabilities: {} })
  await client.connect(transport)

  const listed = await client.listTools()
  ok('list_tools', 'mcpTools', { count: listed.tools.length, names: listed.tools.map(t => t.name) })

  const hello = path.join(root, 'examples/hello.md')
  const vars = path.join(root, 'examples/vars.yaml')

  const calls = [
    ['read_template_file', { filePath: hello }],
    ['fetch_variables_file', { filePath: vars }],
    ['get_workflow_context', {}],
    [
      'read_template_github',
      {
        owner: 'skills',
        repo: 'action-text-variables',
        path: 'examples/hello.md'
      }
    ],
    [
      'fetch_variables_github',
      {
        owner: 'test-me-git',
        repo: 'cursor-ied-project',
        path: 'examples/vars.yaml'
      }
    ],
    [
      'write_processed_output',
      {
        filePath: path.join(root, 'dist/invoke-mcp-output.md'),
        content: '# MCP write_processed_output smoke test\n'
      }
    ]
  ]

  for (const [name, args] of calls) {
    try {
      const result = await client.callTool({ name, arguments: args })
      const text = result.content?.[0]?.text ?? ''
      ok(name, 'mcpTools', { preview: text.slice(0, 200) })
    } catch (err) {
      fail(name, 'mcpTools', err)
    }
  }

  try {
    const { stdout: listOut } = await execFileAsync(
      'gh',
      ['api', '/repos/test-me-git/cursor-ied-project/issues?per_page=1&state=all'],
      { maxBuffer: 2 * 1024 * 1024 }
    )
    const issues = JSON.parse(listOut)
    let issueNumber = issues[0]?.number
    if (!issueNumber) {
      const { stdout: created } = await execFileAsync('gh', [
        'issue',
        'create',
        '-R',
        'test-me-git/cursor-ied-project',
        '-t',
        'DTPS MCP smoke test (auto)',
        '-b',
        'Temporary issue for publish_github_issue_comment tool verification.'
      ])
      const match = created.match(/\/issues\/(\d+)/)
      issueNumber = match ? Number(match[1]) : undefined
      if (!issueNumber) throw new Error(`Could not parse issue number from: ${created}`)
    }
    const result = await client.callTool({
      name: 'publish_github_issue_comment',
      arguments: {
        owner: 'test-me-git',
        repo: 'cursor-ied-project',
        issueNumber,
        body: '**DTPS MCP** `publish_github_issue_comment` executed successfully (automated smoke test).'
      }
    })
    ok('publish_github_issue_comment', 'mcpTools', {
      issueNumber,
      preview: result.content?.[0]?.text?.slice(0, 200)
    })
  } catch (err) {
    fail('publish_github_issue_comment', 'mcpTools', err)
  }

  await client.close()
}

function invokeSkillsLayer() {
  const core = require('@dtps/core')
  const template = 'Hello {{ login }} from {{ repo_full_name }}!'
  const raw = 'login: skill-runner\nrepo_full_name: test/repo\n'

  const vars = core.parseTemplateVars(raw)
  ok('dtps-vars-yaml-json (parseTemplateVars)', 'skills', { keys: Object.keys(vars) })

  const placeholders = core.extractPlaceholders(template)
  ok('dtps-template-load + validate (extractPlaceholders)', 'skills', { placeholders })

  const rendered = core.renderTemplate(template, vars, 'nunjucks')
  ok('dtps-mustache-replace (renderTemplate)', 'skills', { preview: rendered.slice(0, 80) })

  const complexity = core.assessComplexity(template, vars, { text: rendered })
  ok('dtps-validate-variables (assessComplexity)', 'skills', { needsAgent: complexity.needsAgent })

  const formatted = core.formatOutput(rendered)
  const validation = core.validateOutput(formatted, { minLength: 1 })
  ok('dtps-format-output (formatOutput + validateOutput)', 'skills', validation)
}

async function invokePackages() {
  try {
    const { stdout } = await execFileAsync('npm', ['test'], { cwd: root, shell: true })
    ok('npm test (@dtps/core + @dtps/orchestrator)', 'packages', {
      lines: stdout.split('\n').slice(-8).join('\n')
    })
  } catch (err) {
    fail('npm test', 'packages', err)
  }

  try {
    const { stdout } = await execFileAsync(
      'node',
      [
        path.join(root, 'packages/orchestrator/bin/dtps.js'),
        '--template-file',
        path.join(root, 'examples/hello.md'),
        '--vars-file',
        path.join(root, 'examples/vars-missing.yaml'),
        '--output',
        path.join(root, 'dist/orchestrator-out.md'),
        '--metrics-only'
      ],
      { cwd: root }
    )
    ok('dtps-orchestrate (CLI + pipeline)', 'packages', { metrics: JSON.parse(stdout) })
  } catch (err) {
    fail('dtps-orchestrate CLI', 'packages', err)
  }

  ok('@dtps/mcp-server', 'packages', { note: 'invoked via MCP client above' })
  ok('@dtps/core', 'packages', { note: 'invoked via skills layer above' })
}

async function invokeAgentLayer() {
  const { processTemplate } = require(path.join(root, 'packages/orchestrator/src/pipeline.js'))
  process.env.GITHUB_ACTOR = process.env.GITHUB_ACTOR || 'dtps-agent-smoke'
  const result = await processTemplate({
    templateFile: path.join(root, 'examples/hello.md'),
    varsFile: path.join(root, 'examples/vars-missing.yaml'),
    allowAgent: true
  })
  ok('complex-template-resolver (agent-layer + assessComplexity)', 'agents', {
    agentUsed: Boolean(result.agentReport),
    preview: result.updatedText.trim()
  })
}

async function recordPlugins() {
  report.plugins['.vscode/mcp.json:dtps-text-processing'] = {
    status: 'created',
    executed: report.mcpTools.list_tools?.status === 'executed'
  }
  report.plugins['.vscode/mcp.json:github (http MCP)'] = {
    status: 'configured_not_invoked',
    note: 'Copilot GitHub MCP requires Cursor session auth; not called from this script'
  }
}

async function main() {
  invokeSkillsLayer()
  await invokePackages()
  await invokeAgentLayer()
  await invokeMcpTools()
  await recordPlugins()

  const outPath = path.join(root, 'dist/invoke-report.json')
  await import('node:fs/promises').then(fs =>
    fs.mkdir(path.dirname(outPath), { recursive: true }).then(() =>
      fs.writeFile(outPath, JSON.stringify(report, null, 2))
    )
  )
  console.log(JSON.stringify(report, null, 2))
  if (report.errors.length) process.exit(1)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})