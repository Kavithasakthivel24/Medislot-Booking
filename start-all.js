const { spawnSync } = require('child_process');
const path = require('path');

function runRootScript(script) {
  console.log(`Running root npm script: ${script}`);
  const result = spawnSync('npm', ['run', script], {
    cwd: path.resolve(__dirname),
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.error) {
    console.error(`Failed to run npm script '${script}':`, result.error);
    process.exit(1);
  }

  if (result.status !== 0) {
    console.error(`npm script '${script}' exited with code ${result.status}`);
    process.exit(result.status);
  }
}

runRootScript('build');
runRootScript('start');
