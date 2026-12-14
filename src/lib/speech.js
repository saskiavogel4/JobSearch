// Free, built-in browser speech: the browser speaks the questions and transcribes the answers.
// No extra service or key needed. Works best in Chrome, Edge and Safari.

const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)

export const speechSupport = () => ({
  speak: typeof window !== 'undefined' && 'speechSynthesis' in window,
  listen: Boolean(Recognition),
})

// Natural-sounding voices first (names differ per browser and OS).
const PREFERRED = [
  /natural/i, /neural/i, /Google US English/i, /Samantha/i, /Ava/i, /Allison/i, /Serena/i, /Karen/i, /Moira/i,
  /Aria/i, /Jenny/i, /Zira/i, /Google UK English Female/i,
]

export function loadVoices() {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis
    const pick = () => synth.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('en'))
    const now = pick()
    if (now.length) return resolve(now)
    synth.onvoiceschanged = () => resolve(pick())
    setTimeout(() => resolve(pick()), 1500)
  })
}

export function friendliestVoice(voices) {
  for (const re of PREFERRED) {
    const v = voices.find((x) => re.test(x.name))
    if (v) return v
  }
  return voices.find((v) => v.default) || voices[0] || null
}

/** First voice matching the preference list, skipping voices already taken. */
export function pickFrom(voices, patterns, taken = new Set()) {
  for (const re of patterns) {
    const v = voices.find((x) => re.test(x.name) && !taken.has(x.name))
    if (v) return v
  }
  return null
}

let speechRun = 0
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Speaks like a person: one sentence at a time with short, slightly varied pauses,
 * and small changes in pace, instead of one flat block of text.
 */
export async function speakNatural(text, voice, { rate = 0.96, pitch = 1 } = {}) {
  const run = ++speechRun
  const sentences = String(text).match(/[^.!?]+[.!?]*\s*/g) || [text]
  for (let i = 0; i < sentences.length; i++) {
    const s = sentences[i].trim()
    if (!s) continue
    if (run !== speechRun) return
    const question = s.endsWith('?')
    const short = s.split(/\s+/).length <= 4
    await speak(s, voice, { rate: rate * (short ? 0.97 : 1) * (0.985 + Math.random() * 0.03), pitch: pitch * (question ? 1.02 : 1) })
    if (run !== speechRun) return
    if (i < sentences.length - 1) await wait(short ? 260 : 340 + Math.random() * 160)
  }
}

export function speak(text, voice, { rate = 0.97, pitch = 1.05 } = {}) {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    if (voice) u.voice = voice
    u.rate = rate
    u.pitch = pitch
    // Chrome can stall on longer sentences and never fire onend: keep it awake,
    // and resolve anyway after a generous estimate of the speaking time.
    let done = false
    const keepAlive = setInterval(() => { if (synth.speaking) { synth.pause(); synth.resume() } }, 10000)
    const fallback = setTimeout(finish, 4000 + text.split(/\s+/).length * 600)
    function finish() {
      if (done) return
      done = true
      clearInterval(keepAlive)
      clearTimeout(fallback)
      resolve()
    }
    u.onend = finish
    u.onerror = finish
    synth.speak(u)
  })
}

export function stopSpeaking() {
  speechRun++
  if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel()
}

/**
 * Starts listening. Calls onText(fullTranscriptSoFar) as words arrive.
 * Returns a controller with stop() that resolves to the final transcript.
 */
export function listen(onText) {
  const rec = new Recognition()
  rec.lang = 'en-US'
  rec.continuous = true
  rec.interimResults = true
  let finalText = ''
  let interim = ''
  let stopped = false
  let resolveStop
  const stoppedPromise = new Promise((r) => { resolveStop = r })

  rec.onresult = (e) => {
    interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript
      if (e.results[i].isFinal) finalText += t + ' '
      else interim += t
    }
    onText((finalText + interim).trim())
  }
  // Browsers end recognition after a pause; restart until the user says they're done.
  rec.onend = () => {
    if (!stopped) {
      try { rec.start() } catch { /* already starting */ }
    } else {
      resolveStop((finalText + interim).trim())
    }
  }
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      stopped = true
      onText(null, 'Microphone access is blocked. Allow it in your browser’s address bar and try again.')
    }
  }
  rec.start()
  return {
    stop() {
      stopped = true
      try { rec.stop() } catch { resolveStop((finalText + interim).trim()) }
      setTimeout(() => resolveStop((finalText + interim).trim()), 1500)
      return stoppedPromise
    },
  }
}

const FILLERS = ['um', 'uh', 'erm', 'like', 'you know', 'kind of', 'sort of', 'basically', 'actually', 'literally']

/** Simple delivery stats computed on the device. */
export function deliveryStats(answers) {
  let words = 0, seconds = 0, fillers = 0
  const fillerCounts = {}
  for (const a of answers) {
    const text = ` ${(a.a || '').toLowerCase()} `
    const w = text.trim() ? text.trim().split(/\s+/).length : 0
    words += w
    seconds += a.seconds || 0
    for (const f of FILLERS) {
      const n = (text.match(new RegExp(`\\b${f}\\b`, 'g')) || []).length
      if (n) { fillers += n; fillerCounts[f] = (fillerCounts[f] || 0) + n }
    }
  }
  const wpm = seconds >= 20 ? Math.round(words / (seconds / 60)) : 0
  const topFillers = Object.entries(fillerCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f]) => f)
  return {
    words, wpm, fillers, topFillers,
    avgSeconds: answers.length ? Math.round(seconds / answers.length) : 0,
    paceNote: !wpm ? '' : wpm < 110 ? 'A little slow. Try to keep momentum.' : wpm > 170 ? 'A little fast. Take a breath between points.' : 'A comfortable, clear pace.',
  }
}
