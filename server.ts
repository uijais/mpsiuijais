import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3002;

  // Set body parsers for JSON and URL-encoded requests with a generous limit
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // API proxy endpoint for Google Sheets GET (read) actions
  app.get("/api/gsheets-proxy", async (req, res) => {
    try {
      const gsheetsUrl = req.query.url as string;
      const action = req.query.action as string || "read";

      if (!gsheetsUrl) {
        return res.status(400).json({ error: "Missing 'url' query parameter" });
      }

      // Construct target URL with action query param
      const targetUrl = new URL(gsheetsUrl);
      targetUrl.searchParams.set("action", action);

      console.log(`[PROXY GET] Fetching from GAS: ${targetUrl.toString()}`);
      
      const response = await fetch(targetUrl.toString(), {
        method: "GET",
        headers: {
          "Accept": "application/json"
        },
        redirect: "follow" // Ensure standard Node fetch follows Google redirection (HTTP 302/307)
      });

      if (!response.ok) {
        throw new Error(`Google Sheets Web App mengembalikan HTTP ${response.status}. Sila pastikan URL adalah sah dan di-deploy dengan akses 'Anyone'.`);
      }

      const text = await response.text();
      if (text.includes("Sorry, unable to open the file") || text.includes("Page not found")) {
        return res.status(502).json({
          error: "URL Web App Google Apps Script tidak dijumpai atau tidak sah (Google 404). Sila pastikan: 1) Anda telah Deploy sebagai Web App, 2) 'Who has access' ditetapkan kepada 'Anyone', dan 3) Gunakan URL deployment terkini."
        });
      }

      try {
        const json = JSON.parse(text);
        res.json(json);
      } catch (parseError) {
        // Return raw text if not JSON
        res.send(text);
      }
    } catch (error: any) {
      console.error("[PROXY GET ERROR]", error);
      res.status(500).json({ error: error.message || "Internal Server Error in Proxy" });
    }
  });

  // API proxy endpoint for Google Sheets POST (write) actions
  app.post("/api/gsheets-proxy", async (req, res) => {
    try {
      const { url, payload } = req.body;

      if (!url) {
        return res.status(400).json({ error: "Missing 'url' in payload body" });
      }

      console.log(`[PROXY POST] Syncing to GAS: ${url}`);

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(payload),
        redirect: "follow"
      });

      const text = await response.text();

      if (!response.ok || text.includes("Sorry, unable to open the file") || text.includes("Page not found")) {
        console.error(`[PROXY POST ERROR] Google Apps Script responded with error or 404. Status: ${response.status}`);
        return res.status(502).json({
          status: "error",
          error: "URL Web App Google Apps Script tidak dijumpai atau tidak sah (Google 404). Sila pastikan: 1) Sila buka editor Apps Script, 2) Klik 'Deploy' > 'New deployment' (atau Manage deployments > Edit > New version), 3) Tetapkan 'Who has access' kepada 'Anyone', dan 4) Salin URL Web App yang baharu ke dalam sistem MPSI."
        });
      }

      try {
        const json = JSON.parse(text);
        if (json.status === "error") {
          return res.status(400).json(json);
        }
        res.json(json);
      } catch {
        res.send(text);
      }
    } catch (error: any) {
      console.error("[PROXY POST ERROR]", error);
      res.status(500).json({ error: error.message || "Internal Server Error in Proxy" });
    }
  });

  // Serve static UI assets or run Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
