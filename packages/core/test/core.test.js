const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const {
  parseTemplateVars,
  renderTemplate,
  formatOutput,
  assessComplexity,
  extractPlaceholders
} = require('../src/index')

describe('parseTemplateVars', () => {
  it('parses JSON', () => {
    assert.deepEqual(parseTemplateVars('{"login":"octo"}'), { login: 'octo' })
  })
  it('parses YAML', () => {
    assert.deepEqual(parseTemplateVars('login: octo\n'), { login: 'octo' })
  })
})

describe('renderTemplate', () => {
  it('replaces mustache-style variables via nunjucks', () => {
    const out = renderTemplate('Hello {{ login }}!', { login: 'Ada' })
    assert.equal(out, 'Hello Ada!')
  })
})

describe('extractPlaceholders', () => {
  it('finds root keys', () => {
    assert.deepEqual(extractPlaceholders('{{ a }} {{ b.c }}'), ['a', 'b'])
  })
})

describe('assessComplexity', () => {
  it('flags missing vars for agent path', () => {
    const t = 'Hello {{ login }}'
    const vars = {}
    const text = renderTemplate(t, vars)
    const c = assessComplexity(t, vars, { text })
    assert.equal(c.needsAgent, true)
    assert.ok(c.missing.includes('login'))
  })
})

describe('formatOutput', () => {
  it('adds final newline', () => {
    assert.equal(formatOutput('x'), 'x\n')
  })
})