## Especificación técnica - `myfirstmcpserver`

### 1. Propósito del proyecto

Este repositorio implementa un **servidor MCP (Model Context Protocol)** sencillo, pensado como ejemplo
para integrar herramientas que hablan con una **API HTTP externa local** mediante MCP.

Objetivos principales:
- Servir como base didáctica para entender cómo exponer herramientas MCP sobre HTTP/SSE.
- Demostrar cómo agrupar herramientas por dominio (`networkTools`, `userTools`).
- Facilitar la extensión futura con nuevos grupos de herramientas.

### 2. Arquitectura general

Componentes principales:
- `src/index.js`: punto de entrada. Arranca Express y conecta el transporte SSE con el `McpServer`.
- `src/config/server.js`: instancia única de `McpServer` donde se registran todas las tools.
- `src/tools/networkTools.js`: tools relacionadas con red / comprobación de estado.
- `src/tools/userTools.js`: tools relacionadas con gestión de usuarios vía API externa.

Flujo simplificado:
1. Un cliente MCP se conecta al endpoint `GET /sse` del servidor Express.
2. Se crea un `SSEServerTransport` y se conecta al `McpServer`.
3. El cliente MCP envía peticiones de herramientas MCP a `POST /messages`.
4. El transporte entrega las peticiones al `McpServer`.
5. El `McpServer` ejecuta la tool correspondiente (`ping`, `apiStatus`, `getUsers`, `createUser`).
6. Algunas tools llaman a la API externa (`http://localhost:3001`) y devuelven el resultado al cliente MCP.

Diagrama lógico:

```mermaid
flowchart LR
  subgraph clientSide [MCP Client]
    mcpClient[McpClient]
  end

  subgraph serverSide [myfirstmcpserver]
    expressApp[ExpressApp]
    sseTransport[SSEServerTransport]
    mcpServer[McpServer]
    tools["MCP Tools (networkTools, userTools)"]
  end

  externalApi["External API (http://localhost:3001)"]

  mcpClient -->|SSE GET /sse, POST /messages| expressApp
  expressApp --> sseTransport
  sseTransport --> mcpServer
  mcpServer --> tools
  tools -->|HTTP calls| externalApi
```

### 3. Entorno y dependencias

Requisitos recomendados:
- **Node.js** ≥ 18 (se usa `fetch` nativo de Node).
- **npm** para gestión de dependencias.

Dependencias principales (ver también `package.json`):
- `@modelcontextprotocol/sdk`: SDK oficial MCP.
- `express`: servidor HTTP para exponer los endpoints `/sse` y `/messages`.

Scripts relevantes (desde la raíz del proyecto):
- `npm install` — instalar dependencias.
- `npm run dev` — desarrollo con `nodemon`.
- `npm start` — ejecución normal del servidor.

### 4. Servidor MCP y transporte

Archivo: `src/index.js`

- Crea una instancia de `express()`.
- Expone:
  - `GET /sse`: inicializa `SSEServerTransport` con la ruta interna `/messages` y conecta con `server.connect(transport)`.
  - `POST /messages`: delega en `transport.handlePostMessage(req, res)` si el transporte está inicializado.
- Inicializa previamente todas las herramientas llamando a:
  - `initializeNetworkTools()`
  - `initializeUserTools()`

Archivo: `src/config/server.js`

- Define una instancia única de `McpServer` con nombre y versión.
- Esta instancia se importa en los módulos de tools para registrar las distintas herramientas.

### 5. Herramientas MCP disponibles

Las tools se registran sobre la instancia `server` del `McpServer` usando el método `server.tool(name, schema, handler)`.
Los esquemas de entrada se definen con **Zod** y las respuestas se devuelven en el formato estándar MCP:

```ts
return {
  content: [
    {
      type: "text",
      text: "<cadena JSON o mensaje descriptivo>"
    }
  ]
};
```

#### 5.1. Network tools (`src/tools/networkTools.js`)

##### Tool: `ping`

- **Nombre**: `ping`
- **Entrada (Zod)**:
  - `url: z.string()`
- **Comportamiento**:
  - Realiza un `fetch(url)`.
  - Si la petición tiene éxito, devuelve en `content[0].text` una cadena JSON con:
    - `status`: `"success"`
    - `statusCode`: código HTTP de la respuesta.
  - Si hay error de red o de `fetch`, devuelve:
    - `status`: `"error"`
    - `error`: mensaje de error
    - `url`: la URL utilizada.

Ejemplo de respuesta (lo que contiene la cadena JSON en `text`):

```json
{
  "status": "success",
  "statusCode": 200
}
```

En caso de error:

```json
{
  "status": "error",
  "error": "connect ECONNREFUSED 127.0.0.1:1234",
  "url": "http://localhost:1234"
}
```

##### Tool: `apiStatus`

- **Nombre**: `apiStatus`
- **Entrada (Zod)**:
  - Sin parámetros (`{}`).
- **Comportamiento**:
  - Llama a `http://localhost:3001/status`.
  - Intenta hacer `response.json()` sobre la respuesta.
  - Devuelve un mensaje de texto en español con el JSON embebido:
    - Éxito: `Estado de la API: <JSON formateado>`
    - Error: `Error al verificar el estado de la API: <mensaje>`

Ejemplo de contenido conceptual (simplificado):

```text
Estado de la API: {
  "status": "ok",
  "uptime": 1234
}
```

#### 5.2. User tools (`src/tools/userTools.js`)

##### Tool: `getUsers`

- **Nombre**: `getUsers`
- **Entrada (Zod)**:
  - Sin parámetros (`{}`).
- **Comportamiento**:
  - Realiza un `GET http://localhost:3001/users`.
  - Convierte la respuesta a JSON.
  - Devuelve en `content[0].text` el array de usuarios formateado con `JSON.stringify(users, null, 2)`.

Ejemplo de estructura de usuarios esperada (orientativa, depende de la API externa):

```json
[
  {
    "_id": "123",
    "name": {
      "first": "Ada",
      "last": "Lovelace"
    },
    "email": "ada@example.com"
  }
]
```

En caso de error:

```text
Error al obtener usuarios: <mensaje de error>
```

##### Tool: `createUser`

- **Nombre**: `createUser`
- **Entrada (Zod)**:
  - `name: z.string()` — nombre completo tal y como lo introduce el usuario.
  - `email: z.string().email()` — email válido.
- **Comportamiento**:
  - Separa el `name` en:
    - `first`: primera palabra.
    - `last`: resto de palabras unidas por espacio (o cadena vacía si no hay).
  - Envía un `POST http://localhost:3001/users` con body JSON:
    - `name.first`
    - `name.last`
    - `email`
  - Devuelve en `content[0].text` un mensaje:
    - Éxito: `Usuario creado exitosamente: <JSON del usuario creado>`
    - Error: `Error al crear usuario: <mensaje>`

Ejemplo de body enviado a la API externa:

```json
{
  "name": {
    "first": "Ada",
    "last": "Lovelace"
  },
  "email": "ada@example.com"
}
```

### 6. API externa esperada

Este servidor MCP **no implementa** la API en `http://localhost:3001`; simplemente la consume.
Se asume la existencia de un servicio HTTP con, al menos, las rutas:

- `GET /status` — Devuelve un JSON con información de estado general.
- `GET /users` — Devuelve un array de usuarios.
- `POST /users` — Crea un nuevo usuario a partir de un body JSON como el mostrado arriba.

La forma exacta de esa API puede variar, pero las tools están pensadas para trabajar con ese esquema.

### 7. Extensiones futuras

Ideas para evolucionar este proyecto:

- Añadir nuevos grupos de tools, por ejemplo:
  - `adminTools` para tareas de administración del sistema.
  - `metricsTools` para consultar métricas o logs externos.
- Reorganizar `src/tools/` en subcarpetas por dominio (por ejemplo, `src/tools/users/`, `src/tools/monitoring/`, etc.).
- Añadir validaciones adicionales con Zod en las respuestas de la API externa.
- Incluir tests automatizados de las tools usando un servidor HTTP simulado.

### 8. Guía para añadir nuevas tools en proyectos derivados

Esta plantilla está pensada para que la reutilices en otros proyectos MCP. El patrón general
para añadir nuevas herramientas es el siguiente:

1. Crear un nuevo módulo de tools, por ejemplo:
   - `src/tools/adminTools.js`
   - `src/tools/metricsTools.js`
2. Definir en ese módulo una función de inicialización siguiendo el mismo patrón:
   - `export const initializeAdminTools = () => { /* server.tool(...) */ };`
3. Registrar las tools en la instancia compartida de `McpServer` (`server`) importada desde
   `src/config/server.js`, usando `server.tool(name, schema, handler)`.
4. Llamar a la nueva función `initializeXTools` desde `src/index.js`, igual que se hace con
   `initializeNetworkTools()` e `initializeUserTools()`.

#### 8.1. Patrón recomendado de tool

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

#### 8.2. Adaptar o eliminar tools de ejemplo

En proyectos derivados es perfectamente válido:

- Eliminar completamente `networkTools` o `userTools` si no son relevantes.
- Cambiar las rutas de la API externa (por ejemplo, otra base URL o paths diferentes).
- Ajustar el formato de los objetos devueltos para encajar con tu dominio.

Recomendaciones:

- Mantén la firma de las tools lo más estable posible si esperas usarlas desde varios clientes.
- Documenta las nuevas tools tanto en `docs/spec.md` como en el `README.md` del proyecto derivado.