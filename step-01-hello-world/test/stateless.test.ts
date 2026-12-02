import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// localhost is one of the handler's default allowed hostnames.
const MCP_URL = "http://localhost/mcp";

// The JSON-RPC body for one tools/call request to greet.
function greetRequest(id: number, name: string): RequestInit {
  return {
    method: "POST",
    headers: {
      // A direct call inside the test runtime has no Host header, and the
      // handler checks it (DNS rebinding protection), so set it explicitly.
      host: "localhost",
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: "greet", arguments: { name } },
    }),
  };
}

type GreetReply = {
  id: number;
  result?: { structuredContent?: { greeting?: string } };
};

// The handler may answer with plain JSON or as a Server-Sent Events stream.
// For SSE, read only until the first complete "data:" line, then cancel the
// stream: waiting for the whole body would hang if the stream stays open.
async function readReply(response: Response): Promise<GreetReply> {
  if (!response.headers.get("content-type")?.includes("text/event-stream")) {
    return (await response.json()) as GreetReply;
  }
  if (!response.body) throw new Error("SSE reply has no body");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffered = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (value) buffered += value;
      const dataLine = buffered.split("\n").find((line) => line.startsWith("data: "));
      if (dataLine && buffered.includes(dataLine + "\n")) {
        return JSON.parse(dataLine.slice("data: ".length)) as GreetReply;
      }
      if (done) throw new Error(`No data line in SSE reply: ${buffered}`);
    }
  } finally {
    await reader.cancel();
  }
}

describe("stateless /mcp", () => {
  it("answers 20 concurrent greet calls, each with its own name", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `Learner ${i + 1}`);

    // Send all 20 requests at once, so they overlap inside the same Worker.
    const responses = await Promise.all(
      names.map((name, i) => exports.default.fetch(MCP_URL, greetRequest(i + 1, name))),
    );

    for (const response of responses) {
      expect(response.status).toBe(200);
    }
    const replies = await Promise.all(responses.map(readReply));

    replies.forEach((reply, i) => {
      // Each reply must match its own request: the same id and the same name,
      // never a name from another request.
      expect(reply.id).toBe(i + 1);
      expect(reply.result?.structuredContent?.greeting).toBe(
        `Hello, ${names[i]}! Welcome to Stockroom's MCP server.`,
      );
    });
  });
});
