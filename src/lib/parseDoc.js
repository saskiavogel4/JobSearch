// Extracts plain text from an uploaded file in the browser, so match scores and
// AI tailoring can use the user's real experience. Heavy libraries load only when needed.
export async function extractText(file) {
  try {
    if (file.type === 'text/plain') return (await file.text()).slice(0, 60000)
    if (file.type === 'application/pdf') {
      const pdfjs = await import('pdfjs-dist')
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
      let out = ''
      for (let i = 1; i <= Math.min(pdf.numPages, 20); i++) {
        const page = await pdf.getPage(i)
        const content = await page.getTextContent()
        out += content.items.map((it) => it.str).join(' ') + '\n'
      }
      return out.slice(0, 60000)
    }
    if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const mammoth = (await import('mammoth/mammoth.browser.js')).default
      const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
      return value.slice(0, 60000)
    }
  } catch (e) {
    console.warn('Could not read text from', file.name, e)
  }
  return null
}
