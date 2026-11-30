const apiBase = import.meta.env.VITE_API_URL ?? ''
let signInPrompted = false

export async function staffFetch(path: string, init?: RequestInit): Promise<Response> {
  const password = sessionStorage.getItem('cafeIqStaffPassword')
  const send = (secret: string | null) => fetch(`${apiBase}${path}`, {
    ...init,
    headers: {
      ...init?.headers,
      ...(secret ? { Authorization: `Basic ${btoa(`staff:${secret}`)}` } : {}),
    },
  })
  let response = await send(password)
  if (response.status === 401 && !signInPrompted) {
    signInPrompted = true
    const entered = window.prompt('Staff sign-in required. Enter the staff password:')
    if (entered) {
      sessionStorage.setItem('cafeIqStaffPassword', entered)
      response = await send(entered)
      if (response.ok) signInPrompted = false
      else sessionStorage.removeItem('cafeIqStaffPassword')
    }
  }
  return response
}