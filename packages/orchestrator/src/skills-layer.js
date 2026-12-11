const {
  parseTemplateVars,
  renderTemplate,
  formatOutput,
  assessComplexity,
  validateOutput,
  extractPlaceholders,
  rootKeysPresent
} = require('@dtps/core')

/**
 * Skills layer: deterministic template processing (no LLM).
 * @param {import('./metrics').WorkloadMetrics} metrics
 */
function createSkillsLayer(metrics) {
  return {
    parseVars(raw) {
      metrics.record('skills', 'parse_template_vars', 2)
      return parseTemplateVars(raw)
    },

    listPlaceholders(template) {
      metrics.record('skills', 'extract_placeholders', 1)
      return extractPlaceholders(template)
    },

    render(template, vars, engine = 'nunjucks') {
      metrics.record('skills', 'mustache_nunjucks_replace', 3)
      const text = renderTemplate(template, vars, engine)
      return { text }
    },

    validateMissing(template, vars) {
      metrics.record('skills', 'validate_missing_variables', 2)
      const roots = extractPlaceholders(template)
      return rootKeysPresent(vars, roots)
    },

    assess(template, vars, renderResult) {
      metrics.record('skills', 'assess_complexity', 1)
      return assessComplexity(template, vars, renderResult)
    },

    format(text, options) {
      metrics.record('skills', 'format_output', 1)
      return formatOutput(text, options)
    },

    validateOutput(text, rules) {
      metrics.record('skills', 'validate_output', 1)
      return validateOutput(text, rules)
    }
  }
}

module.exports = { createSkillsLayer }