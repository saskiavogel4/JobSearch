// Built-in mock interview questions, used when AI isn't switched on.
const GENERAL_START = (title, company) => `Thanks for joining me today. To start, could you tell me a little about yourself and what draws you to ${title ? `this ${title} role` : 'this role'}${company ? ` at ${company}` : ''}?`
const BEHAVIORAL = [
  'Tell me about a time you worked on a team project. What was your role, and how did it turn out?',
  'Describe a challenge you faced in school or at work, and what you did to overcome it.',
  'Tell me about a time you had to learn something new quickly.',
  'Can you share an example of when you received feedback and what you did with it?',
]
const BY_INDUSTRY = {
  'Technology': ['Walk me through a technical project you’re proud of. What problem did it solve?', 'How do you go about debugging something when you’re stuck?'],
  'Marketing & Media': ['Tell me about a campaign or piece of content you created. How did you measure whether it worked?', 'Which brand do you think does social media really well, and why?'],
  'Finance & Insurance': ['How would you explain a complex financial idea to someone without a finance background?', 'Tell me about a time you worked carefully with numbers and caught a mistake.'],
  'Healthcare': ['How do you stay calm and helpful when someone is frustrated or stressed?', 'Why do you want to work in healthcare specifically?'],
  'Logistics & Supply Chain': ['Tell me about a time you used data to improve a process.', 'How would you handle a shipment that is suddenly delayed?'],
  'Retail & Consumer': ['Tell me about a time you turned around a difficult customer interaction.', 'What makes a great customer experience in your view?'],
  'Education': ['How would you explain a difficult concept to a student who is struggling?', 'Tell me about a time you supported someone’s learning.'],
  'Energy': ['What interests you about the energy sector right now?', 'Tell me about a time you analyzed data to answer a question.'],
  'Nonprofit & Government': ['Why does this mission matter to you?', 'Tell me about a time you worked with limited resources to get something done.'],
}
const CLOSE = 'Finally, why do you think you’d be a great fit for this team?'

export function bankQuestions({ title, company, industry }, count = 6) {
  const specific = BY_INDUSTRY[industry] || ['What do you know about the day-to-day work in this kind of role?', 'Which of your skills would help you most in this job, and why?']
  const list = [GENERAL_START(title, company), ...specific, ...BEHAVIORAL, CLOSE]
  const picked = [list[0], ...list.slice(1, -1).slice(0, Math.max(1, count - 2)), CLOSE]
  return picked.slice(0, count)
}
