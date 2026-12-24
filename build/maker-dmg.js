// Creates the disk image for macOS: it shows the app next to a link to the
// applications folder, so installing the app means dragging one onto the other.
//
// @electron-forge/maker-dmg is not used on purpose. It depends on native modules
// (fs-xattr, macos-alias) that an install script has to compile, and install
// scripts are turned off in the CI. hdiutil is part of macOS and does the job.
const { execFile } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const { promisify } = require('node:util');
const { MakerBase } = require('@electron-forge/maker-base');

const run = promisify(execFile);
const ATTEMPTS = 5;

class MakerDmg extends MakerBase {
  name = 'dmg';
  defaultPlatforms = ['darwin'];
  requiredExternalBinaries = ['ditto', 'hdiutil'];

  isSupportedOnCurrentPlatform() {
    return process.platform === 'darwin';
  }

  async make({ dir, makeDir, appName, packageJSON, targetArch }) {
    const image = path.resolve(makeDir, 'dmg', targetArch, `${appName}-${packageJSON.version}-${targetArch}.dmg`);
    await this.ensureFile(image);

    // The content folder becomes the root of the image. It is a subfolder because
    // mkdtemp makes its own folder private, and the image would keep that.
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'ogs-planer-dmg-'));
    const content = path.join(temp, 'content');
    try {
      await fs.mkdir(content);
      // ditto keeps links and extended attributes, which the signature covers.
      await run('ditto', [path.join(dir, `${appName}.app`), path.join(content, `${appName}.app`)]);
      await fs.symlink('/Applications', path.join(content, 'Applications'));
      await createImage(appName, content, image);
    } finally {
      await fs.rm(temp, { recursive: true, force: true });
    }
    return [image];
  }
}

// hdiutil mounts the image while it fills it. On CI runners a virus or index scan
// sometimes still holds on to it then, and hdiutil gives up with "Resource busy".
async function createImage(volume, content, image) {
  const args = ['create', '-volname', volume, '-srcfolder', content, '-fs', 'HFS+', '-format', 'ULFO', '-ov', image];
  for (let attempt = 1; ; attempt++) {
    try {
      await run('hdiutil', args);
      return;
    } catch (error) {
      if (attempt === ATTEMPTS || !/resource busy/i.test(error.stderr)) throw error;
      await wait(attempt * 2000);
    }
  }
}

module.exports = { MakerDmg };
