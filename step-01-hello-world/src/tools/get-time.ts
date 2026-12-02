import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const inputSchema = z.object({
  timezone: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .optional()
    .describe(
      "An IANA time zone name such as \"Asia/Karachi\" or \"America/New_York\". Leave it out to get UTC.",
    ),
});

const outputSchema = z.object({
  timezone: z.string().describe("The IANA time zone the time is given in."),
  iso: z.string().describe("The current instant in ISO 8601 format (UTC)."),
  local: z.string().describe("The current date and time in that time zone, human-readable."),
});

// Intl throws a RangeError for an unknown zone, so check first and return a
// recoverable error the model can fix by retrying with a valid name.
function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function registerGetTime(server: McpServer): void {
  server.registerTool(
    "get_time",
    {
      title: "Get the current time",
      description:
        "Get the current date and time. Pass an IANA time zone to get the local time there; with no time zone, the time is given in UTC.",
      inputSchema,
      outputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ timezone }) => {
      const zone = timezone ?? "UTC";
      if (!isValidTimeZone(zone)) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `"${zone}" is not a known IANA time zone. Try a name like "Europe/London" or "Asia/Karachi", or leave the time zone out for UTC.`,
            },
          ],
        };
      }

      const now = new Date();
      const local = new Intl.DateTimeFormat("en-US", {
        timeZone: zone,
        dateStyle: "full",
        timeStyle: "long",
      }).format(now);
      const output = { timezone: zone, iso: now.toISOString(), local };
      return {
        content: [{ type: "text", text: `It is ${local} (${zone}).` }],
        structuredContent: output,
      };
    },
  );
}
