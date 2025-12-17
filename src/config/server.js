import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

/**
 * Instancia principal de McpServer.
 * Aquí se registran todas las herramientas MCP del proyecto.
 */
export const server = new McpServer({
  name: "myfirstmcpserver",
  version: "1.0.0"
});