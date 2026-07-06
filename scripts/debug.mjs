import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: "new",
  args: ["--no-sandbox","--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"],
});
const p = await b.newPage();
p.on("console", m => console.log("CONSOLE:", m.type(), m.text().slice(0,400)));
p.on("pageerror", e => console.log("PAGEERROR:", e.message.slice(0,600)));
await p.goto("http://localhost:5173", { waitUntil: "networkidle0" });
await new Promise(r => setTimeout(r, 2000));
await b.close();
