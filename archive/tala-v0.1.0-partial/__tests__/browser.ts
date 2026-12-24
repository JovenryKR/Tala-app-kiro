// Uses the browser that Playwright installed, or any Chromium or Chrome already on this computer.
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { chromium, type Browser } from 'playwright';
export function launch(): Promise<Browser> {
  if (existsSync(chromium.executablePath())) return chromium.launch();
  const found: string[] = [];
  for (const c of [path.join(homedir(), 'Library/Caches/ms-playwright'), path.join(homedir(), '.cache/ms-playwright')]) if (existsSync(c)) for (const d of readdirSync(c).filter(x => /^chromium-\d+$/.test(x)).sort().reverse())
    for (const e of ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-linux/chrome', 'chrome-linux64/chrome']) found.push(path.join(c, d, e));
  found.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium');
  const exe = found.find(existsSync);
  if (!exe) throw new Error('No browser was found for the screen tests. Run: npx playwright install chromium');
  return chromium.launch({ executablePath: exe, args: ['--headless=new'] });
}
