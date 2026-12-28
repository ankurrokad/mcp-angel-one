import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { CREDENTIAL_VARS, missingCredentials } from "../config.js";

export function registerServerStatus(
  server: McpServer,
  version: string,
  env: NodeJS.ProcessEnv,
): void {
  server.registerTool(
    "server_status",
    {
      title: "Server status",
      description:
        "Report the server version and whether Angel One credentials are configured. " +
        "Does not contact Angel One and never returns credential values.",
      outputSchema: z.object({
        version: z.string(),
        credentialsConfigured: z.boolean(),
        missingVariables: z.array(z.enum(CREDENTIAL_VARS)),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      const missingVariables = missingCredentials(env);
      const status = {
        version,
        credentialsConfigured: missingVariables.length === 0,
        missingVariables,
      };
      return {
        content: [{ type: "text", text: JSON.stringify(status, null, 2) }],
        structuredContent: status,
      };
    },
  );
}
