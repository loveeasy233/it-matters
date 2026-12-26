import http from "node:http";import fs from "node:fs";import path from "node:path";import {fileURLToPath} from "node:url";
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const port=process.env.PORT||8791;
// Simulate Vercel: static index + /api/* returning 503 (no key locally) so fallback paths get exercised.
http.createServer((req,res)=>{
  if(req.url.startsWith("/api/")){res.writeHead(503,{"Content-Type":"application/json"});return res.end(JSON.stringify({error:"live table not configured (local dev)"}));}
  const file=path.join(root,"index.html");
  res.writeHead(200,{"Content-Type":"text/html"});res.end(fs.readFileSync(file));
}).listen(port,()=>console.log("dev http://localhost:"+port));
