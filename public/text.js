export const escapeHtml = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]
  )
export const encoded = encodeURIComponent
export const entityUrl = (t, e) => '/e/' + t.key + '/' + encoded(e.slug)
export const ext = 'target="_blank" rel="noopener noreferrer"'
export const source = (type = 'q', slug = '') =>
  'https://www.genrank.com/ko-kr/' + (slug ? type + '/' + encoded(slug) : '')
