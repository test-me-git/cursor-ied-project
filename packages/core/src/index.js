const { parseTemplateVars } = require('./parse-vars')
const { renderTemplate } = require('./render')
const { formatOutput } = require('./format')
const {
  assessComplexity,
  validateOutput,
  rootKeysPresent,
  findUnresolvedTokens
} = require('./validate')
const { extractPlaceholders } = require('./extract-placeholders')

module.exports = {
  parseTemplateVars,
  renderTemplate,
  formatOutput,
  assessComplexity,
  validateOutput,
  rootKeysPresent,
  findUnresolvedTokens,
  extractPlaceholders
}