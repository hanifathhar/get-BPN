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
    sshTarget.on('ready', () => {
      sshTarget.exec('cd /home/hnf/get-BPN && mkdir -p src/app/api/v1/simpatda/getOPSENMBLB && rm -rf src/app/api/v1/simpatda/sts', (err, prepStream) => {
        if (err) {
          sshTarget.end();
          return reject(err);
        }
        prepStream.on('close', () => {
          sshTarget.sftp((sftpErr, sftp) => {
            if (sftpErr) {
              sshTarget.end();
              return reject(sftpErr);
            }
            const uploads = files.map(
              (f) =>
                new Promise((res, rej) => {
                  sftp.fastPut(f, `/home/hnf/get-BPN/${f}`, (putErr) => {
                    if (putErr) return rej(putErr);
                    console.log(`Uploaded: ${f}`);
                    res();
                  });
                })
            );
            Promise.all(uploads)
              .then(() => {
                const buildCmd =
                  'cd /home/hnf/get-BPN && npm install mysql2 --legacy-peer-deps && rm -rf .next && npm run build && pm2 restart get-bpn-api --update-env';
                sshTarget.exec(buildCmd, (execErr, execStream) => {
                  if (execErr) {
                    sshTarget.end();
                    return reject(execErr);
                  }
                  execStream.on('close', (code) => {
                    sshTarget.end();
                    sshTarget.destroy();
                    resolve({ code });
                  });
                  execStream.on('data', (d) => process.stdout.write(d));
                  execStream.stderr.on('data', (d) => process.stderr.write(d));
                });
              })
              .catch((uErr) => {
                sshTarget.end();
                reject(uErr);
              });
          });
        });
      });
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
