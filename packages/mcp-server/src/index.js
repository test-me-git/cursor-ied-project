#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import fs from 'node:fs/promises'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

const server = new McpServer({
  name: 'dtps-text-processing',
  version: '1.0.0'
})

/** @type {import('@modelcontextprotocol/sdk/server/mcp.js').ToolCallback} */
function textResult(data) {
  return {
    content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }]
  }
}

async function ghApi(pathname) {
  const { stdout } = await execFileAsync(
    'gh',
    ['api', pathname, '--jq', '.'],
    { maxBuffer: 10 * 1024 * 1024 }
  )
  return stdout
}

server.registerTool(
  'read_template_file',
  {
    description: 'Read a text template from the local filesystem',
    inputSchema: {
      filePath: z.string().describe('Absolute or relative path to the template file')
    }
  },
  async ({ filePath }) => {
    const resolved = path.resolve(filePath)
    const content = await fs.readFile(resolved, 'utf8')
    return textResult({ filePath: resolved, content, bytes: Buffer.byteLength(content) })
  }
)

server.registerTool(
  'read_template_github',
  {
    description:
      'Fetch a template file from a GitHub repository via gh api (requires gh auth)',
    inputSchema: {
      owner: z.string(),
      repo: z.string(),
      path: z.string().describe('File path in the repository'),
      ref: z.string().optional().describe('Branch, tag, or commit SHA')
    }
  },
  async ({ owner, repo, path: filePath, ref }) => {
    const refParam = ref ? `?ref=${encodeURIComponent(ref)}` : ''
    const apiPath = `/repos/${owner}/${repo}/contents/${filePath.replace(/^\//, '')}${refParam}`
    const raw = await ghApi(apiPath)
    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch {
      return textResult({ error: 'Unexpected gh api response', raw: raw.slice(0, 500) })
    }
    if (parsed.content && parsed.encoding === 'base64') {
      const content = Buffer.from(parsed.content, 'base64').toString('utf8')
      return textResult({
        owner,
        repo,
        path: filePath,
        ref: ref ?? 'default',
        content,
        sha: parsed.sha
      })
    }
    return textResult(parsed)
  }
)

server.registerTool(
  'fetch_variables_file',
  {
    description: 'Load variable definitions from a local JSON or YAML file',
    inputSchema: {
      filePath: z.string()
    }
  },
  async ({ filePath }) => {
    const content = await fs.readFile(path.resolve(filePath), 'utf8')
    return textResult({ filePath, raw: content })
  }
)

server.registerTool(
  'fetch_variables_github',
  {
    description: 'Fetch a JSON/YAML variables file from GitHub',
    inputSchema: {
      owner: z.string(),
      repo: z.string(),
      path: z.string(),
      ref: z.string().optional()
    }
  },
  async ({ owner, repo, path: filePath, ref }) => {
    const refParam = ref ? `?ref=${encodeURIComponent(ref)}` : ''
    const apiPath = `/repos/${owner}/${repo}/contents/${filePath.replace(/^\//, '')}${refParam}`
    const raw = await ghApi(apiPath)
    const parsed = JSON.parse(raw)
    const content = Buffer.from(parsed.content, 'base64').toString('utf8')
    return textResult({ owner, repo, path: filePath, raw: content })
  }
)

server.registerTool(
  'get_workflow_context',
  {
    description:
      'Return GitHub Actions / local workflow context from environment variables',
    inputSchema: {}
  },
  async () => {
    const keys = Object.keys(process.env).filter(
      k => k.startsWith('GITHUB_') || k === 'CI' || k === 'RUNNER_OS'
    )
    const context = {}
    for (const k of keys.sort()) {
      context[k] = process.env[k]
    }
    return textResult(context)
  }
)

server.registerTool(
  'write_processed_output',
  {
    description: 'Write processed text to a file when authorized (local path)',
    inputSchema: {
      filePath: z.string(),
      content: z.string(),
      createDirs: z.boolean().optional()
    }
  },
  async ({ filePath, content, createDirs = true }) => {
    const resolved = path.resolve(filePath)
    if (createDirs) {
      await fs.mkdir(path.dirname(resolved), { recursive: true })
    }
    await fs.writeFile(resolved, content, 'utf8')
    return textResult({ filePath: resolved, bytes: Buffer.byteLength(content) })
  }
)

server.registerTool(
  'publish_github_issue_comment',
  {
    description:
      'Post processed text as a comment on a GitHub issue or PR (requires gh auth)',
    inputSchema: {
      owner: z.string(),
      repo: z.string(),
      issueNumber: z.number(),
      body: z.string()
    }
  },
  async ({ owner, repo, issueNumber, body }) => {
    const { stdout } = await execFileAsync('gh', [
      'api',
      `-f`,
      `body=${body}`,
      `/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
      '--method',
      'POST'
    ])
    return textResult({ published: true, response: stdout })
  }
)

async function main() {
  const transport = new StdioServerTransport()
  await server.connect(transport)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})