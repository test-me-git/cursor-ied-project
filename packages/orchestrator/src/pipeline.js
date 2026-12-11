const { WorkloadMetrics } = require('./metrics')
const { createMcpLayer } = require('./mcp-layer')
const { createSkillsLayer } = require('./skills-layer')
const { createAgentLayer } = require('./agent-layer')

/**
 * @typedef {object} ProcessRequest
 * @property {string} [templateFile]
 * @property {string} [templateText]
 * @property {string} [varsFile]
 * @property {string} [varsText]
 * @property {string} [githubTemplate]
 * @property {{owner:string,repo:string,path:string,ref?:string}} [githubTemplateCoords]
 * @property {'nunjucks'|'mustache'} [engine]
 * @property {string} [outputFile]
 * @property {boolean} [allowAgent]
 */

async function processTemplate(request) {
  const metrics = new WorkloadMetrics()
  const mcp = createMcpLayer(metrics)
  const skills = createSkillsLayer(metrics)
  const agent = createAgentLayer(metrics)

  let template = request.templateText ?? ''
  if (!template && request.templateFile) {
    const loaded = await mcp.readTemplateFile(request.templateFile)
    template = loaded.content
  }
  if (!template && request.githubTemplateCoords) {
    const loaded = await mcp.readTemplateGithub(request.githubTemplateCoords)
    template = loaded.content
  }
  if (!template) {
    throw new Error('Provide templateText, templateFile, or githubTemplateCoords')
  }

  let varsRaw = request.varsText ?? ''
  if (!varsRaw && request.varsFile) {
    const loaded = await mcp.fetchVariablesFile(request.varsFile)
    varsRaw = loaded.raw
  }
  if (!varsRaw) {
    throw new Error('Provide varsText or varsFile')
  }

  const context = await mcp.getWorkflowContext()
  let vars = skills.parseVars(varsRaw)

  skills.listPlaceholders(template)
  let renderResult = skills.render(template, vars, request.engine ?? 'nunjucks')
  let complexity = skills.assess(template, vars, renderResult)

  let agentReport = null
  if (request.allowAgent !== false && complexity.needsAgent) {
    const resolution = agent.resolveMissing(complexity.missing, vars, context)
    vars = resolution.vars
    agentReport = {
      resolution,
      interpretation: agent.interpretTemplateIntent(template, complexity)
    }
    renderResult = skills.render(template, vars, request.engine ?? 'nunjucks')
    complexity = skills.assess(template, vars, renderResult)
  }

  let output = skills.format(renderResult.text)
  const outputValidation = skills.validateOutput(output, { minLength: 1 })

  if (request.outputFile) {
    await mcp.writeProcessedOutput(request.outputFile, output)
  }

  const summary = metrics.summary()
  return {
    updatedText: output,
    complexity,
    outputValidation,
    agentReport,
    metrics: summary
  }
}

module.exports = { processTemplate, WorkloadMetrics }