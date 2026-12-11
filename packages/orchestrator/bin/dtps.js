#!/usr/bin/env node
const fs = require('node:fs/promises')
const path = require('node:path')
const { processTemplate } = require('../src/pipeline')

async function main() {
  const args = process.argv.slice(2)
  const opts = { allowAgent: true }

  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--template-file') opts.templateFile = args[++i]
    else if (a === '--template-text') opts.templateText = args[++i]
    else if (a === '--vars-file') opts.varsFile = args[++i]
    else if (a === '--vars') opts.varsText = args[++i]
    else if (a === '--output') opts.outputFile = args[++i]
    else if (a === '--engine') opts.engine = args[++i]
    else if (a === '--no-agent') opts.allowAgent = false
    else if (a === '--github-template') {
      const spec = args[++i]
      const [owner, repo, ...rest] = spec.split('/')
      const filePath = rest.join('/')
      opts.githubTemplateCoords = { owner, repo, path: filePath }
    } else if (a === '--config') {
      const configPath = path.resolve(args[++i])
      Object.assign(opts, JSON.parse(await fs.readFile(configPath, 'utf8')))
    } else if (a === '--metrics-only') opts.metricsOnly = true
    else if (a === '--help') {
      console.log(`Usage: dtps [options]
  --template-file <path>
  --template-text <text>
  --github-template owner/repo/path/to/template.md
  --vars-file <path>
  --vars <json|yaml>
  --output <path>
  --engine nunjucks|mustache
  --no-agent
  --config <json file>
  --metrics-only`)
      process.exit(0)
    }
  }

  const result = await processTemplate(opts)
  const payload = {
    updatedText: result.updatedText,
    metrics: result.metrics,
    complexity: result.complexity,
    outputValidation: result.outputValidation,
    agentReport: result.agentReport
  }

  if (opts.metricsOnly) {
    console.log(JSON.stringify(result.metrics, null, 2))
  } else if (process.env.GITHUB_OUTPUT) {
    const out = result.updatedText.replace(/\n/g, '%0A')
    await fs.appendFile(process.env.GITHUB_OUTPUT, `updated-text=${out}\n`)
    await fs.appendFile(
      process.env.GITHUB_OUTPUT,
      `dtps-metrics=${JSON.stringify(result.metrics)}\n`
    )
    console.log(payload.metrics)
  } else {
    console.log(JSON.stringify(payload, null, 2))
  }
}

main().catch(err => {
  console.error(err.message)
  process.exit(1)
})