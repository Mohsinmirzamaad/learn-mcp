import { McpServer } from "@modelcontextprotocol/server";
import { registerGetTime } from "./tools/get-time";
import { registerGreet } from "./tools/greet";

// The factory. The handler calls it once per request, so each request gets
// its own McpServer and nothing is shared between requests (or users).
export function createServer(): McpServer {
  const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });
  registerGreet(server);
  registerGetTime(server);
  return server;
}
