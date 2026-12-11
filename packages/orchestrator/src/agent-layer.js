/**
 * Agent layer: only for complex resolution (target 10–20% workload weight).
 * Maps common GitHub/workflow aliases; Cursor agents extend this via agents/*.md.
 * @param {import('./metrics').WorkloadMetrics} metrics
 */
function createAgentLayer(metrics) {
  const ALIASES = {
    login: ['GITHUB_ACTOR', 'actor'],
    actor: ['GITHUB_ACTOR'],
    repository: ['GITHUB_REPOSITORY'],
    repo_full_name: ['GITHUB_REPOSITORY'],
    ref: ['GITHUB_REF'],
    sha: ['GITHUB_SHA'],
    workflow: ['GITHUB_WORKFLOW'],
    run_id: ['GITHUB_RUN_ID']
  }

  return {
    /**
     * @param {string[]} missing
     * @param {Record<string, unknown>} vars
     * @param {Record<string, string>} context
     */
    resolveMissing(missing, vars, context) {
      metrics.record('agent', 'resolve_ambiguous_variables', 2)
      const resolved = { ...vars }
      const notes = []

      for (const key of missing) {
        const candidates = ALIASES[key] || []
        let found = false
        for (const envKey of candidates) {
          if (context[envKey]) {
            resolved[key] = context[envKey]
            notes.push(`mapped ${key} <- ${envKey}`)
            found = true
            break
          }
        }
        if (!found && key.includes('.')) {
          notes.push(`skipped nested path ${key} (requires manual agent reasoning)`)
        }
      }

      metrics.recordAgentTokens(notes.length * 120)
      return { vars: resolved, notes, stillMissing: missing.filter(k => !(k in resolved) || resolved[k] == null) }
    },

    interpretTemplateIntent(template, complexity) {
      metrics.record('agent', 'interpret_template_intent', 2)
      metrics.recordAgentTokens(250)
      return {
        summary:
          complexity.reasons.length > 0
            ? `Complex template needs review: ${complexity.reasons.join('; ')}`
            : 'Template is straightforward; skills-only path is sufficient.',
        recommendations: complexity.missing.map(m => `Provide or alias variable: ${m}`)
      }
    }
  }
}

module.exports = { createAgentLayer }