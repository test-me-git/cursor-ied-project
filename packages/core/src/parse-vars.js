const yaml = require('js-yaml')

/**
 * Parse template variables from JSON or YAML string (reference: action-text-variables).
 * @param {string} vars
 * @returns {Record<string, unknown>}
 */
function parseTemplateVars(vars) {
  if (typeof vars !== 'string' || !vars.trim()) {
    throw new Error("'template-vars' must be a non-empty string")
  }

  try {
    const parsed = JSON.parse(vars)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed
    }
  } catch {
    /* try YAML */
  }

  try {
    const parsed = yaml.load(vars)
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      Object.keys(parsed).length > 0
    ) {
      return parsed
    }
  } catch {
    /* invalid */
  }

  throw new Error("'template-vars' must be valid JSON or YAML")
}

module.exports = { parseTemplateVars }