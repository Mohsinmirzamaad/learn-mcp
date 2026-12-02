import { createMcpHandler } from "agents/mcp/server";
import { createServer } from "./server";

// Created once, when the Worker starts. The handler holds no data about any
// request: on every request it calls createServer() to build a fresh MCP server.
const mcpHandler = createMcpHandler(createServer, { route: "/mcp" });

// Export an object with fetch, not the handler itself: Wrangler treats a
// function default export as a WorkerEntrypoint class.
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") {
      return mcpHandler(request, env, ctx);
    }
    return new Response("Not found. The MCP endpoint is /mcp.", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
