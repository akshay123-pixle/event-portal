export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: Record<string, string[] | undefined> = {},
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

interface ErrorBody {
  error?: {
    code: string;
    message: string;
    fields?: Record<string, string[]>;
    details?: Record<string, unknown>;
  };
}

/** Calls the API. JSON bodies are encoded; FormData is sent as it is. */
export async function api<T>(
  path: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      ...(body !== undefined && { body: isForm ? body : JSON.stringify(body) }),
      ...(body !== undefined && !isForm && { headers: { 'Content-Type': 'application/json' } }),
    });
  } catch {
    throw new ApiError(0, 'OFFLINE', 'Could not reach the server. Check your connection.');
  }
  if (res.status === 204) return undefined as T;

  const json = (await res.json().catch(() => ({}))) as unknown;
  if (!res.ok) {
    const { error } = json as ErrorBody;
    throw new ApiError(
      res.status,
      error?.code ?? 'UNKNOWN',
      error?.message ?? 'Something went wrong. Please try again.',
      error?.fields,
      error?.details,
    );
  }
  return json as T;
}
