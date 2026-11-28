const { readFileSync } = require("node:fs");
const { createServer } = require("node:http");
const { join } = require("node:path");

const page = readFileSync(join(__dirname, "index.html"));

createServer((request, response) => {
  if (request.url?.split("?")[0] !== "/") {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  response.end(request.method === "HEAD" ? undefined : page);
}).listen(Number(process.env.PORT || 3000), "0.0.0.0");
