const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { processTemplate } = require('../src/pipeline')

describe('processTemplate', () => {
  it('processes local template with skills-heavy workload', async () => {
    const result = await processTemplate({
      templateFile: path.join(__dirname, '../../../examples/hello.md'),
      varsText: 'login: Ada\nrepo_full_name: org/repo\n',
      allowAgent: false
    })
    assert.match(result.updatedText, /Ada/)
    assert.equal(result.outputValidation.ok, true)
    const p = result.metrics.workloadPercent
    assert.ok(p.skills > p.agent)
    assert.ok(p.mcp > 0)
  })

  it('invokes agent layer for missing login with env alias', async () => {
    const prev = process.env.GITHUB_ACTOR
    process.env.GITHUB_ACTOR = 'octo-bot'
    try {
      const result = await processTemplate({
        templateFile: path.join(__dirname, '../../../examples/hello.md'),
        varsFile: path.join(__dirname, '../../../examples/vars-missing.yaml'),
        allowAgent: true
      })
      assert.match(result.updatedText, /octo-bot/)
      assert.ok(result.agentReport)
      const agentPct = result.metrics.workloadPercent.agent
      assert.ok(agentPct >= 8 && agentPct <= 22)
    } finally {
      if (prev === undefined) delete process.env.GITHUB_ACTOR
      else process.env.GITHUB_ACTOR = prev
    }
  })
})