// The interviewers you can practice with. Each has a voice preference list (best, most natural voices first:
// Edge "Natural" neural voices, Apple Premium/Enhanced voices, Chrome's Google voices) and a script that fits.
import { pickFrom } from './speech.js'

const sample = (list, i) => list[i % list.length]

export const INTERVIEWERS = [
  {
    id: 'sam', name: 'Sam', style: 'Warm and encouraging', lang: 'en-US', rate: 0.95, pitch: 1.04,
    voices: [/Ava.*(Natural|Multilingual)/i, /Emma.*(Natural|Multilingual)/i, /Jenny.*Natural/i, /Aria.*Natural/i, /Ava \((Premium|Enhanced)\)/i, /Zoe \((Premium|Enhanced)\)/i, /Samantha \((Premium|Enhanced)\)/i, /Google US English/i, /^Samantha/i, /^Ava/i, /Allison/i, /Zira/i],
    intro: (n, role) => `Hi, I'm Sam. Thanks so much for making time today. I'm really looking forward to hearing about you${role ? ` and why the ${role} role caught your eye` : ''}. I've got ${n} questions for you. There are no trick questions here, so just take your time. Ready? Let's start.`,
    acksShort: ['Okay, thank you.', 'Got it, thanks.', 'Alright, thanks for that.'],
    acksLong: ['Thank you, that\'s a really helpful example.', 'I appreciate you walking me through that.', 'That\'s great, thanks for sharing.'],
    transitions: ['Okay. Next one.', 'Let\'s move on.', 'Alright, here\'s the next question.', 'Great. So,'],
    lastLead: 'And here\'s my last question.',
    closing: 'That\'s everything from me. You did really well getting through all of that, so thank you. Give me just a moment, and I\'ll put together some feedback for you.',
    sample: 'Hi, I\'m Sam. It\'s really nice to meet you. Take your time with each answer, there\'s no rush at all.',
  },
  {
    id: 'marcus', name: 'Marcus', style: 'Calm and professional', lang: 'en-US', rate: 0.93, pitch: 0.96,
    voices: [/Andrew.*(Natural|Multilingual)/i, /Brian.*(Natural|Multilingual)/i, /Guy.*Natural/i, /Christopher.*Natural/i, /Eric.*Natural/i, /(Evan|Nathan|Tom|Aaron) \((Premium|Enhanced)\)/i, /Microsoft David/i, /^(Evan|Nathan|Tom|Aaron|Alex|Fred)\b/i],
    intro: (n, role) => `Good to meet you. I'm Marcus, and I'll be running today's interview${role ? ` for the ${role} position` : ''}. We'll go through ${n} questions. Feel free to pause and think before you answer. Let's begin.`,
    acksShort: ['Okay.', 'Understood, thank you.', 'Alright.'],
    acksLong: ['Thank you. That was clear and well structured.', 'Good, thanks for the detail.', 'Understood. That\'s helpful context.'],
    transitions: ['Moving on.', 'Next question.', 'Let\'s turn to something different.', 'Okay.'],
    lastLead: 'Final question.',
    closing: 'That concludes the interview. Thank you for your time and your thoughtful answers. I\'ll take a moment to put your feedback together.',
    sample: 'Good to meet you. I\'m Marcus. Feel free to pause and think before you answer.',
  },
  {
    id: 'olivia', name: 'Olivia', style: 'Polished and friendly (British)', lang: 'en-GB', rate: 0.95, pitch: 1.02,
    voices: [/Sonia.*Natural/i, /Libby.*Natural/i, /Maisie.*Natural/i, /(Serena|Kate|Stephanie) \((Premium|Enhanced)\)/i, /Google UK English Female/i, /Microsoft Hazel/i, /^(Serena|Kate|Stephanie|Martha)\b/i],
    intro: (n, role) => `Hello, I'm Olivia. Lovely to meet you, and thanks for coming in today. I've got ${n} questions${role ? ` about the ${role} role` : ''} for you. Do take your time. Shall we get started?`,
    acksShort: ['Lovely, thank you.', 'Right, thanks.', 'Okay, thank you.'],
    acksLong: ['Thank you, that\'s a really good example.', 'Brilliant, thanks for explaining that.', 'That\'s really helpful, thank you.'],
    transitions: ['Right then, next question.', 'Lovely. Moving on.', 'Okay, let\'s try another one.', 'Right.'],
    lastLead: 'And one final question for you.',
    closing: 'That\'s all from me. Thank you ever so much, you did really well. Give me a moment and I\'ll pull together some feedback.',
    sample: 'Hello, I\'m Olivia. Lovely to meet you. Do take your time with each answer.',
  },
  {
    id: 'leo', name: 'Leo', style: 'Relaxed and conversational', lang: 'en-GB', rate: 0.97, pitch: 0.98,
    voices: [/Ryan.*Natural/i, /Thomas.*Natural/i, /William.*Natural/i, /Daniel \((Premium|Enhanced)\)/i, /(Oliver|Arthur) \((Premium|Enhanced)\)/i, /Google UK English Male/i, /Microsoft George/i, /^Daniel\b/i, /^(Oliver|Arthur|Lee)\b/i],
    intro: (n, role) => `Hey, I'm Leo. Thanks for joining me. Think of this as a relaxed chat${role ? ` about the ${role} role` : ''}. I've got ${n} questions, and there's no rush. Let's get into it.`,
    acksShort: ['Cool, thanks.', 'Okay, nice.', 'Got it.'],
    acksLong: ['Nice, that\'s a solid example.', 'Thanks, I like that answer.', 'Great, that gives me a good picture.'],
    transitions: ['Okay, next one.', 'Let\'s switch gears a bit.', 'Alright.', 'So,'],
    lastLead: 'Last one, I promise.',
    closing: 'And that\'s a wrap. Thanks for chatting with me, that was really good. Give me a sec and I\'ll put some feedback together for you.',
    sample: 'Hey, I\'m Leo. Thanks for joining me. Think of this as a relaxed chat.',
  },
]

/** The interviewers this device can voice well, each with its best voice. */
export function availableInterviewers(voices) {
  const used = new Set()
  const out = []
  for (const iv of INTERVIEWERS) {
    const voice = pickFrom(voices, iv.voices, used)
    if (voice) { used.add(voice.name); out.push({ ...iv, voice }) }
  }
  // Devices with few voices: fall back to any English voice in the right accent, then any English voice.
  if (out.length < 2) {
    for (const iv of INTERVIEWERS) {
      if (out.some((o) => o.id === iv.id)) continue
      const voice = voices.find((v) => v.lang?.replace('_', '-').startsWith(iv.lang) && !used.has(v.name)) || voices.find((v) => !used.has(v.name))
      if (voice) { used.add(voice.name); out.push({ ...iv, voice }) }
      if (out.length >= 3) break
    }
  }
  return out
}

/** What the interviewer says after an answer, before the next question. */
export function between(iv, answerWords, index, total) {
  const ack = sample(answerWords >= 40 ? iv.acksLong : iv.acksShort, index)
  const lead = index + 2 === total ? iv.lastLead : sample(iv.transitions, index)
  return `${ack} ${lead}`
}
