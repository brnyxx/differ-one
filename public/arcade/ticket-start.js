// The ticket is readable before its modules finish loading. Keep only the
// last question and the next view requested, never a form submission.
{
  let question, action, slow
  function retry(reason) {
    const status = document.getElementById('mt-message')
    if (!status) return
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = '다시 열기'
    button.addEventListener('click', () => location.reload())
    status.replaceChildren(reason + ' ', button)
    status.hidden = false
  }
  function early(event) {
    const target = event.target.closest('[data-question],[data-mail="write"],[data-mail="proof"]')
    if (!target || !target.closest('#mt-work:not([data-ready])')) return
    if (target.hasAttribute('data-question')) {
      question = target
      action = null
    } else action = target
    const status = document.getElementById('mt-message')
    if (status && !slow) {
      status.textContent = '영화 편지를 준비하고 있어요.'
      status.hidden = false
      slow = setTimeout(retry, 8000, '영화 편지를 여는 데 시간이 걸려요.')
    }
  }
  document.addEventListener('click', early)
  document.addEventListener('DOMContentLoaded', () => {
    document.removeEventListener('click', early)
    clearTimeout(slow)
    if (!document.getElementById('mt-data')) return
    if (!document.querySelector('#mt-work[data-ready]')) return retry('영화 편지를 불러오지 못했어요.')
    if (slow) document.getElementById('mt-message').hidden = true
    question?.click()
    action?.click()
  }, { once: true })
}
