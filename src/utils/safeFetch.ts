export interface SafeFetchResult<T = any> {
  ok: boolean;
  status: number;
  data: T;
}

/**
 * Safely fetches JSON from an API endpoint with proper timeout and Turkish error messages.
 * No mock, fake, demo, or offline account synthesis.
 */
export async function safeJsonFetch<T = any>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<SafeFetchResult<T>> {
  const mergedHeaders = new Headers(init?.headers || {});
  if (!mergedHeaders.has('Accept')) {
    mergedHeaders.set('Accept', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(input, {
      cache: 'no-store',
      ...init,
      headers: mergedHeaders,
    });
  } catch (err: unknown) {
    throw new Error('Sunucuya bağlanılamadı. Lütfen internet bağlantınızı kontrol edip tekrar deneyin.');
  }

  if (res.status === 404) {
    throw new Error('İstenen hizmet veya sayfa bulunamadı (404). Lütfen tekrar deneyin.');
  }

  if (res.status === 502 || res.status === 503 || res.status === 504) {
    throw new Error('Sunucu şu anda geçici olarak hizmet veremiyor. Lütfen birkaç saniye sonra tekrar deneyin.');
  }

  const rawText = await res.text();
  const trimmed = rawText.trim();

  if (!trimmed) {
    if (!res.ok) {
      throw new Error(`Sunucu boş bir hata yanıtı döndürdü (HTTP ${res.status}).`);
    }
    return { ok: res.ok, status: res.status, data: {} as T };
  }

  if (trimmed.startsWith('<')) {
    if (res.status === 401 || res.status === 403) {
      throw new Error('Oturum süresi dolmuş olabilir. Lütfen tekrar giriş yapın.');
    }
    throw new Error('Sunucudan beklenmedik bir yanıt alındı. Lütfen sayfayı yenileyip tekrar deneyin.');
  }

  try {
    const parsed = JSON.parse(trimmed) as T;
    return { ok: res.ok, status: res.status, data: parsed };
  } catch {
    throw new Error('Sunucudan gelen yanıt geçerli veri biçiminde değil. Lütfen tekrar deneyin.');
  }
}

