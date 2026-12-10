export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, body?: object): Promise<T> {
  // /api/... 요청은 next.config.ts의 rewrites가 백엔드로 전달한다
  const response = await fetch(`/api${path}`, {
    ...(body && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  }).catch(() => {
    throw new Error("백엔드에 연결할 수 없습니다.");
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(response.status, typeof error.detail === "string"
      ? error.detail : "요청을 처리하지 못했습니다.");
  }
  return response.json();
}