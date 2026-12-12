const maxBytes = 64 * 1024;

export async function readAiQuestion(request: Request): Promise<string | null> {
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    const question = JSON.parse(text + decoder.decode())?.question;
    return typeof question === "string" && question.trim() && question.length <= 12000 ? question : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
