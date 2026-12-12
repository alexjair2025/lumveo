type ApiError = { error?: string };

export async function apiJson<T>(action: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/index.php?action=${encodeURIComponent(action)}`, {
    credentials: "same-origin",
    ...init,
  });
  const result = (await response.json()) as T & ApiError;
  if (!response.ok) {
    throw new Error(result.error || `La solicitud falló (${response.status}).`);
  }
  return result;
}
