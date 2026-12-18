const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');

const readEnvFile = (name) => {
  const file = path.join(root, name);
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(
    fs.readFileSync(file, 'utf8')
      .split('\n')
      .map((line) => line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.replace(/^["']|["']$/g, '')]),
  );
};

const env = { ...readEnvFile('.env'), ...readEnvFile('.env.production'), ...process.env };
const client = (env.EXPO_PUBLIC_ADSENSE_CLIENT || '').trim();

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('[web-ads] dist/index.html not found. Run the web export first.');
  process.exit(1);
}

if (!/^ca-pub-\d+$/.test(client)) {
  console.log('[web-ads] EXPO_PUBLIC_ADSENSE_CLIENT not set. Ad slots will show placeholders.');
  process.exit(0);
}

fs.writeFileSync(
  path.join(dist, 'ads.txt'),
  `google.com, ${client.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`,
);

const indexPath = path.join(dist, 'index.html');
const html = fs.readFileSync(indexPath, 'utf8');
if (!html.includes('adsbygoogle.js')) {
  const tag = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}" crossorigin="anonymous"></script>`;
  fs.writeFileSync(indexPath, html.replace('</head>', `${tag}</head>`));
}

console.log(`[web-ads] AdSense enabled for ${client}: wrote ads.txt and added the script to index.html.`);
