export async function request(path, body, bearer) {
  const headers = {}
  if (bearer) headers.Authorization = 'Bearer ' + bearer
  if (body) headers['Content-Type'] = 'application/json'
  const options = { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers }
  let response
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await fetch(path, { ...options, signal: AbortSignal.timeout(12000) })
      break
    } catch {
      const retryable = body?.requestId || path === '/api/ticket' || (path.startsWith('/api/ticket/') && body?.action === 'reply')
      if (!retryable || attempt) throw new Error('연결이 끊겼어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.')
    }
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw Object.assign(
    new Error(data?.error || '결과를 불러오지 못했어요. 페이지를 다시 열어 주세요.'), { status: response.status, reason: data?.reason })
  return data
}
