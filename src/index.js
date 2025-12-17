import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import express from 'express';
import { server } from './config/server.js';
import { initializeNetworkTools } from './tools/networkTools.js';
import { initializeUserTools } from './tools/userTools.js';

/**
 * Punto de entrada del servidor MCP de la plantilla.
 *
 * - Inicializa las tools MCP (network, users) sobre una única instancia de McpServer.
 * - Expone un servidor Express con:
 *   - GET /sse: canal SSE para el transporte MCP.
 *   - POST /messages: endpoint HTTP para mensajes MCP.
 *
 * En la mayoría de proyectos derivados, este archivo suele cambiar poco.
 * Lo habitual es:
 * - Añadir nuevas funciones `initializeXTools` en `src/tools/*.js`.
 * - Llamarlas aquí junto a `initializeNetworkTools` e `initializeUserTools`.
 */

// Inicializar todas las herramientas MCP registradas en la instancia de `server`
initializeNetworkTools();
initializeUserTools();

const app = express();
const PORT = process.env.PORT || 3000;

// Transporte SSE actual asociado al cliente MCP
let transport = null;

// Ruta para inicializar el transporte SSE y conectar con el McpServer
app.get('/sse', (req, res) => {
  transport = new SSEServerTransport('/messages', res);
  server.connect(transport);
});

// Ruta para recibir mensajes MCP (tools, etc.) desde el cliente
app.post('/messages', (req, res) => {
  if (transport) {
    transport.handlePostMessage(req, res);
  } else {
    res.status(503).send('MCP transport not initialized. Call /sse first.');
  }
});

// Iniciar el servidor HTTP
app.listen(PORT, () => {
  console.log(`Servidor MCP ejecutándose en http://localhost:${PORT}/sse`);
});