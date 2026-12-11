/**
 * Extract {{ variable }} and dotted paths from Mustache/Nunjucks-style templates.
 * @param {string} template
 * @returns {string[]}
 */
function extractPlaceholders(template) {
  const names = new Set()
  const patterns = [
    /\{\{\s*([\w.]+)\s*\}\}/g,
    /\{%\s*for\s+\w+\s+in\s+([\w.]+)\s*%\}/g,
    /\{%\s*if\s+([\w.]+)/g
  ]
  for (const re of patterns) {
    let m
    while ((m = re.exec(template)) !== null) {
      names.add(m[1].split('.')[0])
    }
  }
  return [...names].sort()
}

module.exports = { extractPlaceholders }