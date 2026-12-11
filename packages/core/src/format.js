/**
 * Normalize line endings and trailing whitespace for workflow outputs.
 */
function formatOutput(text, options = {}) {
  const { eol = 'lf', trimTrailing = true, finalNewline = true } = options
  let out = text.replace(/\r\n/g, '\n')
  if (trimTrailing) {
    out = out
      .split('\n')
      .map(line => line.replace(/\s+$/, ''))
      .join('\n')
  }
  if (eol === 'crlf') {
    out = out.replace(/\n/g, '\r\n')
  }
  if (finalNewline && !out.endsWith(eol === 'crlf' ? '\r\n' : '\n')) {
    out += eol === 'crlf' ? '\r\n' : '\n'
  }
  return out
}

module.exports = { formatOutput }