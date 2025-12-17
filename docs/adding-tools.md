## Guía para añadir nuevas tools en proyectos derivados

Esta plantilla está pensada para que la reutilices en otros proyectos MCP. El patrón general
para añadir nuevas herramientas es el siguiente:

1. Crea un nuevo módulo de tools, por ejemplo:
   - `src/tools/adminTools.js`
   - `src/tools/metricsTools.js`
2. Define en ese módulo una función de inicialización siguiendo el mismo patrón:
   - `export const initializeAdminTools = () => { /* server.tool(...) */ };`
3. Registra las tools en la instancia compartida de `McpServer` (`server`) importada desde
   `src/config/server.js`, usando `server.tool(name, schema, handler)`.
4. Llama a la nueva función `initializeXTools` desde `src/index.js`, igual que se hace con
   `initializeNetworkTools()` e `initializeUserTools()`.

### Patrón recomendado de tool

Cada tool sigue un esquema básico:

- Definir el **esquema de entrada** con Zod.
- Implementar un **handler asíncrono** que:
  - Valide/consuma los parámetros.
  - Llame a servicios externos (APIs HTTP, BDs, etc.) si es necesario.
  - Devuelva una respuesta en el formato MCP estándar (`content: [{ type: "text", text }]`).

Ejemplo conceptual de registro de tool (simplificado):

```ts
server.tool(
  "toolName",
  { someParam: z.string() },
  async ({ someParam }) => {
    const result = await doSomething(someParam);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }
);
```

Puedes usar `networkTools` y `userTools` como referencia de estilo:

- Uso de `API_BASE_URL` para apuntar a la API externa.
- Estructura de manejo de errores con mensajes claros.
- Formateo de salidas con `JSON.stringify(..., null, 2)` para facilitar lectura.

### Adaptar o eliminar tools de ejemplo

En proyectos derivados es perfectamente válido:

- Eliminar completamente `networkTools` o `userTools` si no son relevantes.
- Cambiar las rutas de la API externa (por ejemplo, otra base URL o paths diferentes).
- Ajustar el formato de los objetos devueltos para encajar con tu dominio.

Recomendaciones:

- Mantén la firma de las tools lo más estable posible si esperas usarlas desde varios clientes.
- Documenta las nuevas tools tanto en `docs/spec.md` como en el `README.md` del proyecto derivado.

