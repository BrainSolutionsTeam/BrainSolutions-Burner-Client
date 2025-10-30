const BASE_URL = import.meta.env.VITE_API_BASE_URL;

/**
 * Makes a request to the API and returns the JSON response.
 *
 * @param {string} path - The path to append to the API base URL.
 * @param {RequestInit} [options] - The options to pass to the fetch function.
 * @returns {Promise<JSON>} - The JSON response from the API.
 * @throws {Error} - If the API returns an error.
 */
async function apiFetch(path: string, options?: RequestInit) {
  const url = `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  return response.json();
}

export default apiFetch;
