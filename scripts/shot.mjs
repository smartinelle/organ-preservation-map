// Headless screenshot of the running dev server, so the look can be reviewed.
// Usage: node scripts/shot.mjs [outfile] [regimeIndex 0..5]
// Requires a local Chrome and puppeteer-core. Dev server must be running on :5173.
import puppeteer from "puppeteer-core";

const OUT = process.argv[2] || "shot.png";
const REGIME = process.argv[3] !== undefined ? Number(process.argv[3]) : 2;
const CHROME =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
await page.goto("http://localhost:5173", { waitUntil: "networkidle0" });

// scroll to the requested regime (0..5 across the full scrollable height)
await page.evaluate((idx) => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  window.scrollTo(0, (idx / 5) * max);
}, REGIME);

await new Promise((r) => setTimeout(r, 2500)); // let shaders warm + ice ease settle
await page.screenshot({ path: OUT });
await browser.close();
console.log("wrote", OUT, "regime", REGIME);
