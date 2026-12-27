let session = {}
export async function request(path, method = 'GET', body) {
  const form = body instanceof URLSearchParams
  const headers = { Accept: 'application/json' }
  if (method !== 'GET') headers['X-CSRF-TOKEN'] = session.csrf
  if (body && !form) headers['Content-Type'] = 'application/json'
  const res = await fetch('/api/' + path, {
    method,
    headers,
    body: form ? body : JSON.stringify(body),
    cache: 'no-store',
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if ((res.status === 401 || res.status === 403) && path !== 'login' && session.role !== 'GUEST') {
      window.location.reload()
    }
    throw new Error(
      data?.message ||
        (path === 'login'
          ? 'Check your ID and password and try again.'
          : 'Could not save the change. Check your connection or refresh the page.')
    )
  }
  return data
}
export async function identify() {
  return (session = await request('session'))
}
export async function login(form) {
  await request('login', 'POST', new URLSearchParams(form))
  return identify()
}
export const logout = () => request('logout', 'POST')
