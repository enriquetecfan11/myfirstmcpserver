import { z } from "zod";
import { server } from "../config/server.js";

// URL base de la API externa. Se puede sobreescribir con la variable de entorno API_BASE_URL.
const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:3001";

/**
 * Registra herramientas MCP relacionadas con gestión de usuarios
 * sobre la API externa.
 *
 * Este módulo es un ejemplo de cómo modelar operaciones de dominio (usuarios)
 * como tools MCP dentro de la plantilla.
 */
export const initializeUserTools = () => {
  // Obtiene la lista completa de usuarios desde la API externa.
  server.tool(
    "getUsers",
    {},
    async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/users`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });
        const users = await response.json();
        return {
          content: [{
            type: "text",
            text: JSON.stringify(users, null, 2),
          }],
        };
      } catch (error) {
        return {
          content: [{
            type: "text",
            text: `Error al obtener usuarios: ${error.message}`,
          }],
        };
      }
    },
  );

  // Crea un usuario nuevo a partir de un nombre completo y un email.
  server.tool(
    "createUser",
    {
      name: z.string(),
      email: z.string().email(),
    },
    async ({ name, email }) => {
      try {
        // Separar el nombre completo en nombre y apellido(s)
        const [firstName, ...lastNameParts] = name.split(" ");
        const lastName = lastNameParts.join(" ");

        const response = await fetch(`${API_BASE_URL}/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: {
              first: firstName,
              last: lastName || "", // En caso de que no haya apellido
            },
            email,
          }),
        });
        const newUser = await response.json();
        return {
          content: [{
            type: "text",
            text: `Usuario creado exitosamente: ${JSON.stringify(
              newUser,
              null,
              2,
            )}`,
          }],
        };
      } catch (error) {
        return {
          content: [{
            type: "text",
            text: `Error al crear usuario: ${error.message}`,
          }],
        };
      }
    },
  );
};