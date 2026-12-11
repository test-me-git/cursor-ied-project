const fs = require('node:fs/promises')
const path = require('node:path')
const { execFile } = require('node:child_process')
const { promisify } = require('node:util')

const execFileAsync = promisify(execFile)

/**
 * MCP layer adapters (same contracts as dtps MCP server tools).
 * @param {import('./metrics').WorkloadMetrics} metrics
 */
function createMcpLayer(metrics) {
  return {
    async readTemplateFile(filePath) {
      metrics.record('mcp', 'read_template_file', 3)
      const resolved = path.resolve(filePath)
      const content = await fs.readFile(resolved, 'utf8')
      return { filePath: resolved, content }
    },

    async readTemplateGithub({ owner, repo, path: filePath, ref }) {
      metrics.record('mcp', 'read_template_github', 4)
      const refParam = ref ? `?ref=${encodeURIComponent(ref)}` : ''
      const apiPath = `/repos/${owner}/${repo}/contents/${filePath.replace(/^\//, '')}${refParam}`
      const { stdout } = await execFileAsync('gh', ['api', apiPath])
      const parsed = JSON.parse(stdout)
      const content = Buffer.from(parsed.content, 'base64').toString('utf8')
      return { owner, repo, path: filePath, content, sha: parsed.sha }
    },

    async fetchVariablesFile(filePath) {
      metrics.record('mcp', 'fetch_variables_file', 3)
      const raw = await fs.readFile(path.resolve(filePath), 'utf8')
      return { filePath: path.resolve(filePath), raw }
    },

    async getWorkflowContext() {
      metrics.record('mcp', 'get_workflow_context', 2)
      const context = {}
      for (const k of Object.keys(process.env)) {
        if (k.startsWith('GITHUB_') || k === 'CI' || k === 'RUNNER_OS') {
          context[k] = process.env[k]
        }
      }
      return context
    },

    async writeProcessedOutput(filePath, content) {
      metrics.record('mcp', 'write_processed_output', 3)
      const resolved = path.resolve(filePath)
      await fs.mkdir(path.dirname(resolved), { recursive: true })
      await fs.writeFile(resolved, content, 'utf8')
      return { filePath: resolved, bytes: Buffer.byteLength(content) }
    }
  }
}

module.exports = { createMcpLayer }