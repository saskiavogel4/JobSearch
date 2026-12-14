// Built-in (no-AI) interview prep and networking templates, used when AI is not set up.
// They are generic on purpose and never claim experience the user hasn't given.

export function templateInterview(app, skills = []) {
  const tags = skills.length ? skills : ['the main skills in the posting']
  return `## Likely questions
1. **Tell me about yourself.** Hint: 60 seconds: your degree, one project you're proud of, and why this role at ${app.company || 'this company'}.
2. **Why do you want to work at ${app.company || 'our company'}?** Hint: name one specific thing about them (a product, value or recent news).
3. **Tell me about a time you worked on a team project.** Hint: use STAR (Situation, Task, Action, Result) with a class or capstone project.
4. **Describe a challenge you faced and how you handled it.** Hint: pick a real example and focus on what *you* did.
5. **How have you used ${tags[0]}?** Hint: one concrete example with a result.
6. **Tell me about a time you learned something quickly.** Hint: new grads shine here, so show curiosity.
7. **How do you prioritize when you have several deadlines?** Hint: mention a tool or habit you actually use.
8. **Where do you see yourself in two to three years?** Hint: growth inside this kind of role, not "in your job".

## Questions to ask them
- What does success look like in the first 90 days?
- How does the team support new graduates as they learn?
- What do you enjoy most about working here?
- What are the next steps in the process?

## Gaps to prepare for
- If the posting asks for experience you don't have yet, prepare one honest sentence on how you'd learn it, plus a related example.`
}

export function templateNetworking(app, name = '') {
  const me = name || '[Your name]'
  const role = app.title || 'this role'
  const co = app.company || 'your company'
  return `## Connection request (under 300 characters)
Hi [Name], I'm a recent graduate applying for the ${role} position at ${co}. I'd love to connect and learn a bit about your experience on the team. Thank you! ${me}

## Message to a recruiter
Hi [Name],

I recently applied for the ${role} role at ${co}. [One sentence on your most relevant experience or project.] I'm excited about [one specific thing about ${co}] and would be grateful for any insight into the next steps.

Thank you for your time,
${me}

## Message to an alum or employee (asking for a 15-minute chat)
Hi [Name],

I'm a recent [your degree] graduate and noticed you work at ${co}. I'm applying for the ${role} role and would really value 15 minutes to hear what the work is like and any advice you'd give someone starting out. Happy to work around your schedule.

Thanks so much,
${me}`
}

export function templateOutreach(app, name = '') {
  const role = app.title || 'this role'
  const co = app.company || 'the company'
  const me = name || '[Your name]'
  return `## Who to contact
The hiring manager for a ${role} role is usually the lead of the team the job sits in (for example "${/analyst/i.test(role) ? 'Analytics Manager or Head of Data' : /market/i.test(role) ? 'Marketing Manager' : 'Team Lead or Manager'}"). A recruiter for that department is a good second choice.

## How to find them
- On LinkedIn, search: ${co} + the team name + "manager" or "lead"
- Check ${co}'s careers and team pages for the department lead
- Look at who shared or commented on the job post
- Double-check they still work there before you reach out

## Connection note
Hi [Name], I just applied for the ${role} role at ${co} and would love to connect. I'm a recent graduate and the work your team does really interests me. Thank you!

## Message
Hi [Name],

I recently applied for the ${role} position at ${co}. [One sentence on a real project or experience that matches the job.] I'd be grateful for 15 minutes to hear what success looks like on your team in the first few months.

Thank you for your time,
${me}

## Before you send
- Replace every [bracket] with your own words
- Keep it short and send it on a weekday morning
- Follow up once after a week if you don't hear back`
}

/** Very small Markdown renderer for headings, bold, lists and paragraphs (escapes HTML first). */
export function renderMarkdown(md) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const inline = (s) => esc(s)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
  const out = []
  let list = null
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd()
    const ol = line.match(/^\s*\d+\.\s+(.*)/)
    const ul = line.match(/^\s*[-*]\s+(.*)/)
    if (ol || ul) {
      const tag = ol ? 'ol' : 'ul'
      if (list !== tag) { if (list) out.push(`</${list}>`); out.push(`<${tag}>`); list = tag }
      out.push(`<li>${inline((ol || ul)[1])}</li>`)
      continue
    }
    if (list) { out.push(`</${list}>`); list = null }
    const h = line.match(/^(#{1,4})\s+(.*)/)
    if (h) out.push(`<h${Math.min(4, h[1].length + 1)}>${inline(h[2])}</h${Math.min(4, h[1].length + 1)}>`)
    else if (line.trim()) out.push(`<p>${inline(line)}</p>`)
  }
  if (list) out.push(`</${list}>`)
  return out.join('\n')
}
