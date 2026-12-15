const fs = require('fs');
const { Client } = require('ssh2');

function getConnectConfig() {
  return {
    host: process.env.BPHTB_SSH_HOST || '100.108.177.13',
    port: parseInt(process.env.BPHTB_SSH_PORT || '2201', 10),
    username: process.env.BPHTB_SSH_USER || 'hnf',
    password: process.env.BPHTB_SSH_PASSWORD || '@programmer',
    readyTimeout: 15000,
  };
}

function runRemoteCommand(cmd) {
  return new Promise((resolve, reject) => {
    const sshTarget = new Client();
    sshTarget.on('ready', () => {
      sshTarget.exec(cmd, (err, execStream) => {
        if (err) {
          sshTarget.end();
          sshTarget.destroy();
          return reject(err);
        }
        let stdout = '';
        let stderr = '';
        execStream.on('close', (code, signal) => {
          sshTarget.end();
          sshTarget.destroy();
          resolve({ code, stdout, stderr });
        });
        execStream.on('data', (d) => {
          stdout += d;
          process.stdout.write(d);
        });
        execStream.stderr.on('data', (d) => {
          stderr += d;
          process.stderr.write(d);
        });
      });
    });
    sshTarget.on('error', reject);
    sshTarget.connect(getConnectConfig());
  });
}

function execPromise(sshTarget, cmd) {
  return new Promise((resolve, reject) => {
    sshTarget.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      let stdout = '';
      let stderr = '';
      stream.on('data', (d) => {
        stdout += d;
        process.stdout.write(d);
      });
      stream.stderr.on('data', (d) => {
        stderr += d;
        process.stderr.write(d);
      });
      stream.on('close', (code) => resolve({ code, stdout, stderr }));
    });
  });
}

function syncAndDeploy() {
  const files = [
    'src/lib/bphtb.ts',
    'src/lib/simpatda.ts',
    'src/app/page.tsx',
    'src/app/api/v1/bphtb/getBPHTBService/route.ts',
    'src/app/api/v1/bphtb/inquiry/route.ts',
    'src/app/api/v1/simpatda/getOPSENMBLB/route.ts',
    'DOKUMEN_API_SIMPATDA.md',
    '.env',
  ];

  return new Promise((resolve, reject) => {
    const sshTarget = new Client();
    sshTarget.on('ready', async () => {
      try {
        console.log('SSH connected. Preparing directories...');
        await execPromise(
          sshTarget,
          'cd /home/hnf/get-BPN && mkdir -p src/app/api/v1/simpatda/getOPSENMBLB && rm -rf src/app/api/v1/simpatda/sts'
        );

        const sftp = await new Promise((res, rej) => {
          sshTarget.sftp((err, s) => (err ? rej(err) : res(s)));
        });

        for (const f of files) {
          await new Promise((res, rej) => {
            sftp.fastPut(f, `/home/hnf/get-BPN/${f}`, (err) => {
              if (err) return rej(err);
              console.log(`Uploaded: ${f}`);
              res();
            });
          });
        }
        sftp.end();

        console.log('Installing mysql2, building, and restarting PM2...');
        const res = await execPromise(
          sshTarget,
          'cd /home/hnf/get-BPN && npm install mysql2 --legacy-peer-deps && rm -rf .next && npm run build && pm2 restart get-bpn-api --update-env'
        );
        sshTarget.end();
        sshTarget.destroy();
        resolve(res);
      } catch (err) {
        sshTarget.end();
        sshTarget.destroy();
        reject(err);
      }
    });
    sshTarget.on('error', reject);
    sshTarget.connect(getConnectConfig());
  });
}

module.exports = { runRemoteCommand };

if (require.main === module) {
  const command = process.argv[2] || 'pm2 list; ls -la /home/hnf/get-BPN';
  const task = command === '--sync' ? syncAndDeploy() : runRemoteCommand(command);
  task
    .then(() => process.exit(0))
    .catch((e) => {
      console.error('Error:', e);
      process.exit(1);
    });
}
