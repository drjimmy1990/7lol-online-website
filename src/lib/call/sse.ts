/**
 * A Server-Sent Events response for live calls. Nginx and Cloudflare pass it on as it is written
 * (no buffering, no transform), and a comment every 20 s keeps both from closing a quiet stream
 * (Cloudflare gives up after 100 s, nginx after 120). `attach` gets the send function and returns
 * the cleanup, called once when the browser goes away; null means there is nothing to stream.
 */

export type SseSend = (event: string, data: unknown) => void;

const HEARTBEAT_MS = 20_000;
const enc = new TextEncoder();

export const SSE_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  "X-Accel-Buffering": "no",
  Connection: "keep-alive",
};

export function sseResponse(request: Request, attach: (send: SseSend) => (() => void) | null): Response {
  let stop: (() => void) | null = null;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      let cleanup: (() => void) | null = null;
      let beat: ReturnType<typeof setInterval> | null = null;
      const write = (text: string) => {
        if (closed) return;
        try {
          controller.enqueue(enc.encode(text));
        } catch {
          stop?.();
        }
      };
      stop = () => {
        if (closed) return;
        closed = true;
        if (beat) clearInterval(beat);
        request.signal.removeEventListener("abort", onAbort);
        const c = cleanup;
        cleanup = null;
        c?.();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      const onAbort = () => stop?.();
      const send: SseSend = (event, data) => write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

      // the browser reconnects 3 s after a drop (EventSource); the first line opens the stream
      write("retry: 3000\n: ok\n\n");
      cleanup = attach(send);
      if (!cleanup) {
        send("gone", {});
        stop();
        return;
      }
      beat = setInterval(() => write(": hb\n\n"), HEARTBEAT_MS);
      beat.unref?.();
      if (request.signal.aborted) stop();
      else request.signal.addEventListener("abort", onAbort);
    },
    cancel() {
      stop?.();
    },
  });
  return new Response(stream, { headers: SSE_HEADERS });
}
