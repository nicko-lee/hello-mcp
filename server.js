import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = resolve(fileURLToPath(new URL(".", import.meta.url)));
const widgetJsPath = resolve(__dirname, "widget-dist/widget.js");
const widgetCssPath = resolve(__dirname, "widget-dist/widget.css");

function getYearProgressData() {
  const now = new Date();
  const year = now.getFullYear();
  const startOfYear = new Date(year, 0, 1);
  const startOfNextYear = new Date(year + 1, 0, 1);

  const msPerDay = 24 * 60 * 60 * 1000;
  const totalDays = Math.round((startOfNextYear - startOfYear) / msPerDay);
  const dayOfYear = Math.floor((now - startOfYear) / msPerDay) + 1;
  const daysRemaining = totalDays - dayOfYear;
  const elapsedPercent = (dayOfYear / totalDays) * 100;

  const barWidth = 30;
  const filled = Math.round((elapsedPercent / 100) * barWidth);
  const textBar = `${"#".repeat(filled)}${"-".repeat(barWidth - filled)}`;

  return {
    year,
    dayOfYear,
    totalDays,
    daysRemaining,
    elapsedPercent: Number(elapsedPercent.toFixed(2)),
    textBar
  };
}

function getYearProgressText(data) {
  return [
    `Year progress for ${data.year}`,
    `[${data.textBar}] ${data.elapsedPercent.toFixed(2)}%`,
    `Day ${data.dayOfYear} of ${data.totalDays}`,
    `${data.daysRemaining} day${data.daysRemaining === 1 ? "" : "s"} remaining`
  ].join("\n");
}

function getWidgetHtml() {
  try {
    const css = readFileSync(widgetCssPath, "utf8");
    const js = readFileSync(widgetJsPath, "utf8");

    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${css}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${js}</script>
  </body>
</html>`;
  } catch {
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
  </head>
  <body style="font-family: sans-serif; padding: 16px;">
    <h3>Widget build missing</h3>
    <p>Run <code>npm run build:widget</code> to render the year progress card UI.</p>
  </body>
</html>`;
  }
}

function createServer() {
  const server = new McpServer({
    name: "hello-world-server",
    version: "1.0.0"
  });

  server.registerResource(
    "year-progress-widget",
    "ui://widget/year-progress.html",
    {
      title: "Year Progress Widget",
      description: "Card view for current-year progress",
      mimeType: "text/html"
    },
    async () => {
      return {
        contents: [
          {
            uri: "ui://widget/year-progress.html",
            mimeType: "text/html",
            text: getWidgetHtml(),
            _meta: {
              ui: {
                prefersBorder: true
              },
              "openai/widgetDescription":
                "Shows an interactive card with year progress, percentage complete, and days remaining.",
              "openai/widgetPrefersBorder": true
            }
          }
        ]
      };
    }
  );

  server.registerTool(
    "hello_world",
    {
      description: "Returns a Hello World message",
      inputSchema: {}
    },
    async () => {
      return {
        content: [
          {
            type: "text",
            text: "Hello, World!"
          }
        ]
      };
    }
  );

  server.registerTool(
    "year_progress",
    {
      description:
        "Shows how much of the current year has elapsed with a visual progress bar and days remaining",
      inputSchema: {},
      _meta: {
        ui: {
          resourceUri: "ui://widget/year-progress.html"
        },
        "openai/outputTemplate": "ui://widget/year-progress.html",
        "openai/toolInvocation/invoking": "Calculating year progress...",
        "openai/toolInvocation/invoked": "Year progress ready"
      }
    },
    async () => {
      const data = getYearProgressData();

      return {
        structuredContent: data,
        content: [
          {
            type: "text",
            text: getYearProgressText(data)
          }
        ],
        _meta: {
          generatedAt: new Date().toISOString()
        }
      };
    }
  );

  server.registerTool(
    "show_year_progress_card",
    {
      description: "Renders the year progress card UI",
      inputSchema: {},
      _meta: {
        ui: {
          resourceUri: "ui://widget/year-progress.html"
        },
        "openai/outputTemplate": "ui://widget/year-progress.html"
      }
    },
    async () => {
      const data = getYearProgressData();
      return {
        structuredContent: data,
        content: [
          {
            type: "text",
            text: "Year progress card rendered."
          }
        ]
      };
    }
  );

  return server;
}

const app = createMcpExpressApp({ host: "0.0.0.0" });
const port = Number(process.env.PORT || 3000);

app.get("/", (_req, res) => {
  res.json({
    ok: true,
    message: "Hello MCP server is running",
    mcpEndpoint: "/mcp"
  });
});

app.post("/mcp", async (req, res) => {
  const server = createServer();

  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);

    res.on("close", () => {
      transport.close();
      server.close();
    });
  } catch (error) {
    console.error("Error handling MCP request:", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: {
          code: -32603,
          message: "Internal server error"
        },
        id: null
      });
    }
  }
});

app.get("/mcp", (_req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed. Use POST /mcp."
    },
    id: null
  });
});

app.listen(port, "0.0.0.0", error => {
  if (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
  console.error(`hello-world-server listening on http://localhost:${port}`);
});
