const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const packages = ['backend', 'clinic-public', 'clinic-staff'];

function runInstall(directory) {
  const cwd = path.resolve(__dirname, directory);
  if (!fs.existsSync(cwd)) {
    console.error(`Directory not found: ${cwd}`);
    return false;
  }

  console.log(`\nInstalling dependencies in ${directory}...`);
  const result = spawnSync('npm', ['install'], {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.error) {
    console.error(`Failed to install dependencies in ${directory}:`, result.error);
    return false;
  }

  if (result.status !== 0) {
    console.error(`npm install failed in ${directory} with exit code ${result.status}`);
    return false;
  }

  console.log(`Dependencies installed successfully in ${directory}`);
  return true;
}

function main() {
  let allPassed = true;

  for (const pkg of packages) {
    const success = runInstall(pkg);
    if (!success) {
      allPassed = false;
      break;
    }
  }

  if (!allPassed) {
    process.exit(1);
  }
}

main();
