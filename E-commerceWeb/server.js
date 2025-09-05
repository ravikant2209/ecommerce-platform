const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");

const PORT = process.env.PORT || 8000;

// MIME types for different file extensions
const mimeTypes = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".eot": "application/vnd.ms-fontobject",
};

const server = http.createServer((req, res) => {
  // Parse the URL
  const parsedUrl = url.parse(req.url);
  let pathname = parsedUrl.pathname;

  // Default to index.html for root path
  if (pathname === "/") {
    pathname = "/index.html";
  }

  // Get the file path
  const filePath = path.join(__dirname, pathname);

  // Get file extension
  const extname = path.extname(filePath).toLowerCase();

  // Set content type
  const contentType = mimeTypes[extname] || "application/octet-stream";

  // Read the file
  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === "ENOENT") {
        // File not found
        res.writeHead(404, { "Content-Type": "text/html" });
        res.end("<h1>404 - File Not Found</h1>");
      } else {
        // Server error
        res.writeHead(500, { "Content-Type": "text/html" });
        res.end("<h1>500 - Internal Server Error</h1>");
      }
    } else {
      // Success
      res.writeHead(200, {
        "Content-Type": contentType,
        "Service-Worker-Allowed": "/",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(content);
    }
  });
});

server.listen(PORT, () => {
  console.log(`🚀 ShopSmart PWA server running on http://localhost:${PORT}`);
  console.log(`📱 Open this URL in your browser to test the PWA`);
  console.log(`🔧 For PWA features, use HTTPS or localhost`);
  console.log(`📋 Press Ctrl+C to stop the server`);
});

// Handle graceful shutdown
process.on("SIGINT", () => {
  console.log("\n🛑 Shutting down server...");
  server.close(() => {
    console.log("✅ Server stopped");
    process.exit(0);
  });
});

// Error handling
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`❌ Port ${PORT} is already in use`);
    console.log(`💡 Try using a different port: PORT=8001 node server.js`);
  } else {
    console.error("❌ Server error:", err);
  }
  process.exit(1);
});
