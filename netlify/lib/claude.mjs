// One place to call Claude from the server.
import Anthropic from '@anthropic-ai/sdk'

export const MODEL = 'claude-opus-5-5'

/**
 * Sends one request and returns the final text. Supports server tools such as web search:
 * if the turn pauses (pause_turn), it continues the same turn a few times.
 */
export async function askClaude({ system, content, effort = 'low', schema, tools, env = process.env }) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
  const messages = [{ role: 'user', content }]
  let container
  for (let i = 0; i < 4; i++) {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      output_config: { effort, ...(schema ? { format: { type: 'json_schema', schema } } : {}) },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system,
      messages,
      ...(tools ? { tools } : {}),
      ...(container ? { container } : {}),
    })
    const response = await stream.finalMessage()
    // Web search with dynamic filtering runs in a container: keep using it when the turn continues.
    if (response.container?.id) container = response.container.id
    if (response.stop_reason === 'refusal') throw Object.assign(new Error('refused'), { refusal: true })
    if (response.stop_reason === 'pause_turn') {
      messages.push({ role: 'assistant', content: response.content })
      continue
    }
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('')
    const sources = []
    for (const b of response.content) {
      for (const c of b.citations || []) if (c.url && !sources.some((s) => s.url === c.url)) sources.push({ url: c.url, title: c.title || c.url })
    }
    return { text, sources, usage: response.usage }
  }
  throw new Error('The AI took too many steps. Please try again.')
}

export const RateLimitError = Anthropic.RateLimitError
