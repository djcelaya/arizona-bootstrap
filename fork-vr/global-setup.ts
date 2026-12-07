import fs from 'fs';
import path from 'path';
import { discoverPages } from '../tests/utils/discover-pages';

// Runs once before each pass and writes the page list both passes share:
// every page in the "after" build (VR_SITE_DIR), except redirects. Hugo
// writes a redirect page for each alias (an old URL forwarding to the
// current one); it has no content of its own, the page it forwards to is
// compared anyway, and the forwarding navigation broke the screenshot.
// Pages that only exist in the "after" build are reported as new; see
// visual-regression.spec.ts.
export default async function globalSetup() {
  const siteDir = process.env.VR_SITE_DIR;
  const pagesFile = process.env.VR_PAGES_FILE;

  if (!siteDir || !pagesFile) {
    throw new Error('Set VR_SITE_DIR and VR_PAGES_FILE (scripts/fork-vr.sh does this).');
  }
  if (!fs.existsSync(siteDir)) {
    throw new Error(`Built docs not found at '${siteDir}'.`);
  }

  const isRedirect = (pagePath: string) =>
    /<meta[^>]+http-equiv=["']?refresh/i.test(
      fs.readFileSync(path.join(siteDir, pagePath, 'index.html'), 'utf-8'),
    );
  const pages = discoverPages(siteDir).filter((pagePath) => !isRedirect(pagePath));
  if (pages.length === 0) {
    throw new Error(`No pages were found under '${siteDir}'.`);
  }

  fs.mkdirSync(path.dirname(pagesFile), { recursive: true });
  fs.writeFileSync(pagesFile, JSON.stringify(pages));
}
