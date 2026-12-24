// Electron Forge only runs the makers whose platform matches the *host*, so the
// build workflow builds every target on its own runner (see
// .github/workflows/ci.yml). Windows gets two artifacts on purpose:
//
//   * the Squirrel installer, for machines where the user may install software
//   * a plain .zip, for locked-down school machines where they may not - unpack
//     it anywhere and run ogs-planer-app.exe
const fs = require('fs');
const path = require('path');
const { MakerDmg } = require('./build/maker-dmg');

// Forge appends the platform-specific extension (.ico / .icns) to this path.
const ICON = path.join(__dirname, 'build', 'icons', 'icon');

// Shared by the .deb and the .rpm package. The categories decide where the
// application menu lists the app; the default is "Utility".
const LINUX_OPTIONS = {
  icon: `${ICON}.png`,
  categories: ['Education'],
};

// Matches everything the packaged app does not need: only these files, the build
// output and the production dependencies go into it. The libraries of the user
// interface are bundled into dist, which is why they are devDependencies.
const NOT_NEEDED =
  /^\/(?!(main\.js|preload\.js|package\.json|LICENSE)$|dist$|(dist\/ogs-planer-app|node_modules)(\/|$))/;

// better-sqlite3 ships a prebuilt Node-API binary for every platform and picks
// prebuilds/<platform>-<arch>.node (or linuxmusl-<arch>.node) at runtime. Only
// the target's binaries belong in the package: the others are dead weight, and
// rpmbuild's strip step aborts on the arm64 ELF files of an x64 build.
//
// The SQLite sources are only there to compile the binding and go as well.
function pruneSqlite(buildPath, platform, arch) {
  const sqlite = path.join(buildPath, 'node_modules', 'better-sqlite3');
  for (const sources of ['deps', 'src']) fs.rmSync(path.join(sqlite, sources), { recursive: true, force: true });

  const prebuilds = path.join(sqlite, 'prebuilds');
  if (!fs.existsSync(prebuilds)) return;
  for (const file of fs.readdirSync(prebuilds)) {
    const [target, binaryArch] = path.basename(file, '.node').split('-');
    const matchesPlatform = target === platform || (platform === 'linux' && target === 'linuxmusl');
    if (!matchesPlatform || binaryArch !== arch) {
      fs.rmSync(path.join(prebuilds, file));
    }
  }
}

module.exports = {
  packagerConfig: {
    ignore: [NOT_NEEDED],
    icon: ICON,
    appCopyright: `Copyright (C) ${new Date().getFullYear()} Sebastiano Schwarz`,
    // The user-facing name comes from `productName` in package.json ("OGS
    // Planer") - that is what the window, the Start menu entry and the macOS
    // bundle are called. The binary itself keeps the hyphenated name so no
    // Windows shortcut or Squirrel command line has to deal with a space in the
    // executable path. On macOS the packager also uses it as the display name of
    // the app, so the user-facing name stays there.
    executableName: process.platform === 'darwin' ? undefined : 'ogs-planer-app',

    // macOS only: without these, the app identifies itself as
    // com.electron.ogs-planer and is listed as a developer tool. The data does
    // not depend on the identifier, its folder is named after `productName`.
    appBundleId: 'com.sebastianoschwarz.ogs-planer',
    appCategoryType: 'public.app-category.education',

    // Bundling the app into a single archive cuts the file count massively,
    // which on Windows is what makes installation and Defender's first scan
    // slow. The native SQLite binding has to stay outside the archive: Windows
    // cannot load a DLL that isn't a real file on disk.
    //
    // Forge builds each platform on its own runner, so the host platform is
    // also the target platform here.
    asar: process.platform === 'win32' ? { unpack: '**/*.node' } : false,

    // There is no Apple certificate for this app, so it gets an ad-hoc signature
    // ("-"). Without one, only Electron's original signature is left, which no
    // longer matches the packaged files - and macOS calls such a download
    // damaged and offers no way to open it. Hardened runtime has to stay off: it
    // rejects libraries that are not signed by a certified team.
    osxSign: {
      identity: '-',
      identityValidation: false,
      continueOnError: false,
      optionsForFile: () => ({ hardenedRuntime: false }),
    },
  },
  rebuildConfig: {},
  hooks: {
    packageAfterPrune: async (_config, buildPath, _electronVersion, platform, arch) =>
      pruneSqlite(buildPath, platform, arch),
  },
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        // Icon baked into setup.exe and the shortcuts it creates.
        setupIcon: `${ICON}.ico`,
        // Squirrel fetches this for the "Apps & features" entry at install
        // time; without it Windows shows a generic placeholder. It has to be a
        // publicly reachable URL, not a local path.
        iconUrl: 'https://raw.githubusercontent.com/svierk/ogs-planer-app/main/build/icons/icon.ico',
      },
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['win32'],
    },
    new MakerDmg(),
    {
      name: '@electron-forge/maker-deb',
      config: {
        options: LINUX_OPTIONS,
      },
    },
    {
      name: '@electron-forge/maker-rpm',
      config: {
        options: LINUX_OPTIONS,
      },
    },
  ],
};
