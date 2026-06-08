/**
 * authFetch — A wrapper around fetch that automatically handles
 * 401 (JWT expired / unauthorized) responses by dispatching a
 * custom "auth:expired" event, which the AdminLayout listens to
 * and uses to clear the token and redirect to /login.
 */
export async function authFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = localStorage.getItem("token") || "";

  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: token,
    },
  });

  if (res.status === 401) {
    // Dispatch event — AdminLayout will handle logout + redirect
    window.dispatchEvent(new Event("auth:expired"));
  }

  return res;
}
