// Usage: node record.mjs <imgRoot> <outDir> <chromeExe>
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const [imgRoot, outDir, chromeExe, musicFile, query = ""] = process.argv.slice(2);
const here = path.dirname(fileURLToPath(import.meta.url));
fs.mkdirSync(outDir, { recursive: true });
let chrome;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(fs.readFileSync(path.join(here, "reel.html")));
  }
  if (req.method === "GET" && url.pathname === "/music") {
    res.writeHead(200, { "Content-Type": "audio/mpeg" });
    return res.end(fs.readFileSync(musicFile));
  }
  if (req.method === "GET" && url.pathname.startsWith("/img/")) {
    const rel = decodeURIComponent(url.pathname.slice(5));
    const file = path.resolve(imgRoot, rel);
    if (!file.startsWith(path.resolve(imgRoot)) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": "image/webp" });
    return res.end(fs.readFileSync(file));
  }
  if (req.method === "POST") {
    const bufs = [];
    for await (const ch of req) bufs.push(ch);
    if (url.pathname === "/save") {
      const name = path.basename(url.searchParams.get("name"));
      fs.writeFileSync(path.join(outDir, name), Buffer.concat(bufs));
      console.log("saved", name, Buffer.concat(bufs).length);
    }
    res.writeHead(200); res.end();
    if (url.pathname === "/done-log") console.log("log", Object.fromEntries(url.searchParams));
    if (url.pathname === "/done") {
      console.log("done", Object.fromEntries(url.searchParams));
      chrome?.kill();
      setTimeout(() => process.exit(0), 300);
    }
    return;
  }
  res.writeHead(404); res.end();
});

server.listen(0, "127.0.0.1", () => {
  const { port } = server.address();
  chrome = spawn(chromeExe, [
    "--headless", "--disable-gpu", "--hide-scrollbars", "--window-size=1080,1920",
    "--disable-background-timer-throttling", "--autoplay-policy=no-user-gesture-required", "--disable-renderer-backgrounding",
    `http://127.0.0.1:${port}/${query}`,
  ], { stdio: "ignore" });
});
setTimeout(() => { console.log("timeout"); chrome?.kill(); process.exit(1); }, 120000);
