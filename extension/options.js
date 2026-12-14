const DEFAULT_SITE = 'https://jobsearch26.netlify.app'
chrome.storage.sync.get({ site: DEFAULT_SITE }, ({ site }) => {
  document.getElementById('site').value = site
})
document.getElementById('save').addEventListener('click', () => {
  const site = document.getElementById('site').value.trim() || DEFAULT_SITE
  chrome.storage.sync.set({ site }, () => {
    document.getElementById('msg').textContent = 'Saved ✓'
  })
})
