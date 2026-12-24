export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, body?: object | Blob): Promise<T> {
  // /api/... 요청은 next.config.ts의 rewrites가 백엔드로 전달한다
  const response = await fetch(`/api${path}`, {
    ...(body && {
      method: "POST",
      // 파일(Blob)은 내용을 그대로, 나머지는 JSON으로 보낸다
      headers: { "Content-Type": body instanceof Blob ? "application/octet-stream" : "application/json" },
      body: body instanceof Blob ? body : JSON.stringify(body),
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