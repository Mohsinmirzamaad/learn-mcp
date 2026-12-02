# Step 01 notes

**Live MCP URL:** https://learn-mcp-step-01.mohsin-mcp.workers.dev/mcp

A minimal remote MCP server on Cloudflare Workers with two read-only tools, `greet` and `get_time`, served over Streamable HTTP at `/mcp` with no auth.

## How it is built

- `src/index.ts` creates the handler once at module level with `createMcpHandler(createServer, { route: "/mcp" })` and exports `{ fetch }`. Any other path returns 404.
- `src/server.ts` is the factory. The handler calls it on every request, so each request gets a fresh `McpServer`. Nothing about a request is kept in module scope.
- `src/tools/` has one file per tool, each with a Zod 4 input and output schema, `readOnlyHint: true`, and a short text reply plus `structuredContent`.

## Run it locally

From `step-01-hello-world/`:

```
npm install
npm run dev
```

The server is at `http://localhost:8787/mcp`. To inspect it, run this in a second terminal:

```
npx @modelcontextprotocol/inspector@2.17.0
```

Choose **Streamable HTTP**, enter `http://localhost:8787/mcp`, click **Connect**, then **Tools → List Tools** and run each tool.

## Test it

```
npm run typecheck   # wrangler types && tsc (type-check only, no build output)
npm test            # Vitest inside the Workers runtime
```

`test/stateless.test.ts` sends 20 concurrent `greet` calls with different names and checks that each reply has its own id and its own name. If the `McpServer` were created once at module level instead of in the factory, this test fails with a 500 error, because one server can't serve overlapping requests.

## Deploy it

```
npx wrangler login     # once, in the browser, with the bootcamp Cloudflare account
npm run deploy
```

The MCP URL is the printed `workers.dev` address with `/mcp` on the end. Check it with:

```
npx @modelcontextprotocol/inspector@2.17.0 --cli https://learn-mcp-step-01.mohsin-mcp.workers.dev/mcp --transport http --method tools/list
```

## Connect it

- **claude.ai:** Customize → Connectors → Add custom connector, paste the URL, Authentication: No sign-in. It syncs to Claude Desktop.
- **ChatGPT:** chatgpt.com/plugins → + → Add custom MCP server, paste the URL, No authentication, then install it and call it with `@`.

Screenshots: `claude.png` and `chatgpt.png` in this folder.

## Reflection

<!-- Write these three lines yourself, in your own words. -->
- What I learned: an MCP server is a web service that AI apps like Claude can call. Mine has two tools (greet and get_time), runs on Cloudflare, and builds a fresh server for every request so users never mix
- What was hard, and how I got past it: npm run dev crashed with "write EOF". The log showed a missing DLL, and installing the Microsoft Visual C++ Redistributable fixed it
- What I will learn next on my own: practice reading TypeScript (async/await and zod), because I couldn't answer Check 3 in Step 00 without help.
