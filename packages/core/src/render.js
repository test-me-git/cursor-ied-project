const nunjucks = require('nunjucks')
const Mustache = require('mustache')

const nunjucksEnv = new nunjucks.Environment(null, {
  autoescape: true,
  throwOnUndefined: false
})

/**
 * @param {'mustache' | 'nunjucks'} engine
 */
function renderTemplate(template, vars, engine = 'nunjucks') {
  if (engine === 'mustache') {
    return Mustache.render(template, vars)
  }
  return nunjucksEnv.renderString(template, vars)
}

module.exports = { renderTemplate }