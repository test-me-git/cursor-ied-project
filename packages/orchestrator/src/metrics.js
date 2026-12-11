/**
 * Tracks layer workload distribution (MCP 40%, Skills 45%, Agent 15%).
 */
class WorkloadMetrics {
  constructor() {
    this.startedAt = Date.now()
    this.layers = { mcp: 0, skills: 0, agent: 0 }
    this.ops = []
    this.tokens = { agent: 0, estimate: 0 }
  }

  /**
   * @param {'mcp'|'skills'|'agent'} layer
   * @param {string} operation
   * @param {number} [weight=1]
   */
  record(layer, operation, weight = 1) {
    this.layers[layer] += weight
    this.ops.push({
      layer,
      operation,
      weight,
      at: Date.now() - this.startedAt
    })
  }

  recordAgentTokens(count) {
    this.tokens.agent += count
    this.tokens.estimate += count
  }

  distribution() {
    const total = this.layers.mcp + this.layers.skills + this.layers.agent || 1
    return {
      mcp: (this.layers.mcp / total) * 100,
      skills: (this.layers.skills / total) * 100,
      agent: (this.layers.agent / total) * 100,
      raw: { ...this.layers }
    }
  }

  summary() {
    const elapsedMs = Date.now() - this.startedAt
    const dist = this.distribution()
    return {
      elapsedMs,
      workloadPercent: {
        mcp: Number(dist.mcp.toFixed(1)),
        skills: Number(dist.skills.toFixed(1)),
        agent: Number(dist.agent.toFixed(1))
      },
      workloadTargets: { mcp: 40, skills: 45, agent: 15 },
      operations: this.ops,
      tokens: this.tokens,
      withinAgentBudget:
        dist.agent === 0 || (dist.agent >= 10 && dist.agent <= 20)
    }
  }
}

module.exports = { WorkloadMetrics }