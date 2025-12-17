import { z } from "zod";
import { server } from "../config/server.js";

// URL base de la API externa. Se puede sobreescribir con la variable de entorno API_BASE_URL.
const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:3001";

/**
 * Registra herramientas MCP relacionadas con red / salud de APIs externas.
 *
 * Este módulo actúa como ejemplo de grupo de tools de dominio en la plantilla.
 * Puedes copiar este patrón para crear otros grupos (admin, metrics, etc.).
 */
export const initializeNetworkTools = () => {
  // Tool simple para comprobar conectividad a una URL arbitraria.
  server.tool(
    "ping",
    { url: z.string() },
    async ({ url }) => {
      try {
        const response = await fetch(url);
        await response.text(); // Consumimos el cuerpo por completitud, aunque no se usa.
        return {
          content: [{
            type: "text",
            text: JSON.stringify(
              {
                status: "success",
                statusCode: response.status,
              },
              null,
              2,
            ),
          }],
        };
      } catch (error) {
        return {
          content: [{
            type: "text",
            text: JSON.stringify(
              {
                status: "error",
                error: error.message,
                url,
              },
              null,
              2,
            ),
          }],
        };
      }
    },
  );

  // Herramienta para saber si la API externa está funcionando haciendo un ping a /status.
  server.tool(
    "apiStatus",
    {},
    async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/status`);
        const status = await response.json();
        return {
          content: [{
            type: "text",
            text: `Estado de la API: ${JSON.stringify(status, null, 2)}`,
          }],
        };
      } catch (error) {
        return {
          content: [{
            type: "text",
            text: `Error al verificar el estado de la API: ${error.message}`,
          }],
        };
      }
    },
  );
};