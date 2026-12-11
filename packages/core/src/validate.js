const { extractPlaceholders } = require('./extract-placeholders')

/**
 * @param {Record<string, unknown>} vars
 * @param {string[]} roots - top-level keys referenced in template
 */
function rootKeysPresent(vars, roots) {
  const missing = []
  const extra = Object.keys(vars).filter(k => !roots.includes(k))
  for (const key of roots) {
    if (!(key in vars) || vars[key] === undefined || vars[key] === null) {
      missing.push(key)
    }
  }
  return { missing, extra, roots }
}

/**
 * Detect unresolved {{ tokens }} after render (strict check).
 */
function findUnresolvedTokens(text) {
  const re = /\{\{\s*([\w.]+)\s*\}\}/g
  const left = []
  let m
  while ((m = re.exec(text)) !== null) {
    left.push(m[1])
  }
  return [...new Set(left)]
}

/**
 * Heuristics for when an Agent should resolve ambiguity (target ~15% workload).
 */
function assessComplexity(template, vars, renderResult) {
  const reasons = []
  const placeholders = extractPlaceholders(template)
  const { missing } = rootKeysPresent(vars, placeholders)
  const unresolved = findUnresolvedTokens(renderResult.text)

  if (missing.length > 0) {
    reasons.push(`missing_root_vars:${missing.join(',')}`)
  }
  if (unresolved.length > 0) {
    reasons.push(`unresolved_after_render:${unresolved.join(',')}`)
  }
  if (/\{%\s*if\s+[^%]+\s*%\}/.test(template) && missing.length > 0) {
    reasons.push('conditional_with_missing_vars')
  }
  if (placeholders.length > 20) {
    reasons.push('large_template')
  }

  return {
    needsAgent: reasons.length > 0,
    reasons,
    missing,
    unresolved,
    placeholderCount: placeholders.length
  }
}

function validateOutput(text, { minLength = 0, requiredSubstrings = [] } = {}) {
  const errors = []
  if (text.length < minLength) {
    errors.push(`output shorter than minLength ${minLength}`)
  }
  for (const sub of requiredSubstrings) {
    if (!text.includes(sub)) {
      errors.push(`missing required substring: ${sub}`)
    }
  }
  return { ok: errors.length === 0, errors }
}

module.exports = {
  rootKeysPresent,
  findUnresolvedTokens,
  assessComplexity,
  validateOutput,
  extractPlaceholders
}