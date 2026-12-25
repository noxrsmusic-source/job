const chromium = require('@sparticuz/chromium');
const { chromium: playwrightChromium } = require('playwright-core');

async function launchBrowser() {
  return playwrightChromium.launch({
    args: [...chromium.args, '--no-sandbox', '--disable-setuid-sandbox'],
    executablePath: await chromium.executablePath(),
    headless: true,
  });
}

// Usage example:
// const browser = await launchBrowser();
// const page = await browser.newPage();
// ...
// await browser.close();
