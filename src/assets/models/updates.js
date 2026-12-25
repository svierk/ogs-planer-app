// Looks for a newer release of the app on GitHub and remembers whether it may do
// so on its own. Free of Electron, see schema.js.
const fs = require('node:fs');

const LATEST_RELEASE_URL = 'https://api.github.com/repos/svierk/ogs-planer-app/releases/latest';
const DOWNLOAD_URL = 'https://github.com/svierk/ogs-planer-app/releases/latest';

// A firewall that drops the request must not keep the user waiting for long.
const TIMEOUT = 10000;

function parseVersion(version) {
  const parts = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!parts) throw new Error(`Unexpected version: ${version}`);
  return parts.slice(1).map(Number);
}

function isNewer(candidate, current) {
  const currentParts = parseVersion(current);
  const differences = parseVersion(candidate).map((part, index) => part - currentParts[index]);
  return (differences.find((difference) => difference !== 0) ?? 0) > 0;
}

/**
 * Asks GitHub for the latest published release. Drafts and pre-releases are not
 * considered. The request contains nothing about the user or the data.
 * @returns the version of the release if it is newer than `currentVersion`, else ''
 * @throws if GitHub cannot be reached or gives no usable answer
 */
async function findUpdate(fetch, currentVersion) {
  const response = await fetch(LATEST_RELEASE_URL, {
    credentials: 'omit',
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'ogs-planer-app' },
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok) throw new Error(`GitHub answered with status ${response.status}`);

  const { tag_name: tag } = await response.json();
  return isNewer(tag, currentVersion) ? parseVersion(tag).join('.') : '';
}

/** The app looks for updates on start unless the user turned that off. */
function isAutomatic(settingsPath) {
  try {
    return JSON.parse(fs.readFileSync(settingsPath, 'utf8')).checkForUpdates !== false;
  } catch {
    // There is no such file until the setting is changed for the first time.
    return true;
  }
}

function setAutomatic(settingsPath, automatic) {
  fs.writeFileSync(settingsPath, JSON.stringify({ checkForUpdates: automatic }));
}

module.exports = { DOWNLOAD_URL, findUpdate, isAutomatic, isNewer, setAutomatic };
