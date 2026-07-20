const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const distDir = path.join(__dirname, '..', 'dist');
const expoNotFoundPath = path.join(distDir, '+not-found.html');
const firebaseNotFoundPath = path.join(distDir, '404.html');
const landingTemplatePath = path.join(__dirname, '..', 'public', 'landing.html');
const landingStylesPath = path.join(
  __dirname,
  '..',
  'src',
  'features',
  'site',
  'presentation',
  'screens',
  'landing-screen.web.css'
);
const firebaseLandingPath = path.join(distDir, 'index.html');

function readEnvironmentValue(name) {
  if (process.env[name]) {
    return process.env[name];
  }

  for (const fileName of ['.env.local', '.env']) {
    const environmentPath = path.join(__dirname, '..', fileName);

    if (!fs.existsSync(environmentPath)) {
      continue;
    }

    const line = fs
      .readFileSync(environmentPath, 'utf8')
      .split(/\r?\n/)
      .find((entry) => entry.trim().startsWith(`${name}=`));

    if (line) {
      return line.slice(line.indexOf('=') + 1).trim().replace(/^['"]|['"]$/g, '');
    }
  }

  return '';
}

function buildAnalyticsMarkup() {
  const measurementId = readEnvironmentValue('EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID');

  if (!/^G-[A-Z0-9]+$/i.test(measurementId)) {
    console.log('No Google Analytics measurement ID found. Landing-page analytics skipped.');
    return '';
  }

  return `<script async src="https://www.googletagmanager.com/gtag/js?id=${measurementId}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${measurementId}');
    </script>`;
}

if (!fs.existsSync(distDir)) {
  throw new Error('dist directory not found. Run the web export before preparing Firebase Hosting output.');
}

if (fs.existsSync(expoNotFoundPath)) {
  fs.copyFileSync(expoNotFoundPath, firebaseNotFoundPath);
  console.log('Prepared dist/404.html for Firebase Hosting.');
} else {
  console.log('No +not-found.html found. Skipped Firebase 404 page preparation.');
}

const landingStyles = fs.readFileSync(landingStylesPath);
const landingStylesHash = crypto.createHash('sha256').update(landingStyles).digest('hex').slice(0, 12);
const landingStylesFileName = `landing-${landingStylesHash}.css`;
const firebaseLandingStylesPath = path.join(distDir, landingStylesFileName);
const copiedLandingTemplatePath = path.join(distDir, 'landing.html');
const landingHtml = fs
  .readFileSync(landingTemplatePath, 'utf8')
  .replace('__LANDING_STYLES__', landingStylesFileName)
  .replace('__GOOGLE_ANALYTICS__', buildAnalyticsMarkup());

for (const fileName of fs.readdirSync(distDir)) {
  if (fileName === 'landing.css' || /^landing-[a-f0-9]{12}\.css$/.test(fileName)) {
    fs.unlinkSync(path.join(distDir, fileName));
  }
}

fs.writeFileSync(firebaseLandingPath, landingHtml);
fs.writeFileSync(firebaseLandingStylesPath, landingStyles);

if (fs.existsSync(copiedLandingTemplatePath)) {
  fs.unlinkSync(copiedLandingTemplatePath);
}

console.log('Prepared the static marketing landing page at dist/index.html.');
