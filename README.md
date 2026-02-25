# Hello MCP: Tool + Widget Example

This project is a simple MCP server built with Node.js.

It demonstrates:
- Basic MCP tools (`hello_world`, `year_progress`, `show_year_progress_card`)
- An HTTP MCP endpoint for ChatGPT connector usage (`POST /mcp`)
- A UI widget bundle (React + `@openai/apps-sdk-ui`) rendered from tool output

## How It Works

### Server
- File: `server.js`
- Uses `@modelcontextprotocol/sdk` with `StreamableHTTPServerTransport`
- Exposes:
  - `hello_world`: returns static text
  - `year_progress`: calculates current year progress and returns:
    - text summary
    - `structuredContent` for UI rendering
  - `show_year_progress_card`: explicitly returns data for widget rendering
- Registers a resource:
  - `ui://widget/year-progress.html`
  - Serves HTML that inlines built widget JS/CSS from `widget-dist/`

### Widget
- Source files:
  - `ui/src/main.jsx`
  - `ui/src/main.css`
  - `ui/index.html`
  - `ui/vite.config.js`
- Built output:
  - `widget-dist/widget.js`
  - `widget-dist/widget.css`
- The widget reads tool data from `window.openai.toolOutput`.

## Prerequisites

- Node.js 18+ (Node 20+ recommended)
- npm

## Install

```bash
npm install
```

## Run Modes

### 1. Run MCP server (for connector calls)

```bash
npm start
```

Server listens on:
- `http://localhost:3000`
- MCP endpoint: `http://localhost:3000/mcp`

### 2. Preview widget UI locally (frontend only)

```bash
npm run dev:widget
```

Open:
- `http://127.0.0.1:4173`

This is only UI preview. It does not run MCP tools.

### 3. Build widget bundle used by MCP resource

```bash
npm run build:widget
```

Run this whenever widget code changes before testing in ChatGPT.

## Test with ChatGPT Web

1. Build widget:
   ```bash
   npm run build:widget
   ```
2. Start server:
   ```bash
   npm start
   ```
3. Expose local server with tunnel (example using ngrok):
   ```bash
   ngrok http 3000
   ```
4. In ChatGPT connector settings:
   - URL: `https://<your-tunnel-domain>/mcp`
   - Auth: `No Authentication`
5. Re-sync tools in ChatGPT connector.
6. Test prompts:
   - `Call hello_world`
   - `Call year_progress`
   - `Call show_year_progress_card`

If you stop ngrok, ChatGPT cannot reach your local server until tunnel is restarted.

## Inspect / Debug

- Official MCP inspector can validate tools/resources/protocol behavior.
- For UI-template rendering checks, use an inspector that supports `openai/outputTemplate` such as `npx @mcp-use/inspector`

## Add New Features

## Add a new tool

1. In `server.js`, add `server.registerTool("my_tool", { ... }, async () => { ... })`.
2. If tool schema changes, re-sync connector in ChatGPT.
3. Restart server:
   ```bash
   npm start
   ```

## Add/modify widget UI

1. Edit `ui/src/main.jsx` and `ui/src/main.css`.
2. Preview quickly:
   ```bash
   npm run dev:widget
   ```
3. Build for MCP server:
   ```bash
   npm run build:widget
   ```
4. Restart MCP server and test in ChatGPT.

## Add a new widget template

1. Create new UI source entry or component in `ui/`.
2. Build assets with `npm run build:widget`.
3. Register a new `server.registerResource(...)` URI in `server.js`.
4. Point tool metadata to that resource URI using:
   - `_meta.ui.resourceUri`
   - `_meta["openai/outputTemplate"]`

## Common Issues

- `Invalid Host` with tunnel domain:
  - Ensure server is started with the current host settings in this repo.
  - Restart server after code changes.
- Tool missing in ChatGPT:
  - Re-sync connector tools.
  - Start a new chat.
- Widget not updating:
  - Rebuild widget (`npm run build:widget`).
  - Restart server.

## Scripts

- `npm start`: run MCP server
- `npm run dev`: run MCP server in watch mode
- `npm run build:widget`: build widget assets into `widget-dist/`
- `npm run dev:widget`: run standalone UI preview server
