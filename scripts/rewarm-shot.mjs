// One-off: scroll to the floor, click Initiate rewarm, capture the failed/cracked state.
import puppeteer from "puppeteer-core";
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
await page.goto("http://localhost:5173", { waitUntil: "networkidle0" });
await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
await new Promise((r) => setTimeout(r, 1500));
// click the rewarm button
await page.evaluate(() => document.querySelector(".rewarm-btn")?.click());
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: "scratch-rewarm-warming.png" });
await new Promise((r) => setTimeout(r, 2400)); // let it reach the failed state + cracks ease in
await page.screenshot({ path: "scratch-rewarm-failed.png" });
await browser.close();
console.log("wrote rewarm shots");
