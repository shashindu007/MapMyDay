// MapMyDay · server/scripts/check-trust-proxy.js
// Asks the LIVE API whether TRUST_PROXY is too low, right or too high. Run it after changing the setting or the host.
// BUG-002 · docs/bugs/BUG-002-shared-rate-limit.md

//   cd server
//   node scripts/check-trust-proxy.js https://mapmyday-api.onrender.com
//
// It only sends about 12 GET requests without a login (each answers 401) and saves nothing.
//
// HOW IT KNOWS: every /api answer has a ratelimit-policy header with a code, pk, made from the
// address the server counted. We make the same code from our own public address and compare:
//   not our code                     -> the server counts a machine in the middle: TOO LOW
//   our code, also with a fake one   -> RIGHT
//   our code, but a fake one changes it -> visitors can choose their own counter: TOO HIGH

const http = require('node:http');
const https = require('node:https');
const { createHash } = require('node:crypto');

const REQUESTS = 6; // several, because the host can send each one through a different machine
const FAKES = ['203.0.113.9', '203.0.113.10', '203.0.113.9, 198.51.100.7']; // addresses reserved for examples
const TIMEOUT_MS = 100_000; // Render's free server may need a minute to wake up

// family: 4, so every request leaves from the same kind of address (IPv6 is counted per network, not per address).
const get = (url, headers = {}) =>
  new Promise((resolve, reject) => {
    const req = (url.protocol === 'http:' ? http : https).get(url, { family: 4, headers, timeout: TIMEOUT_MS }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ headers: res.headers, body }));
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('no answer in time')));
    req.on('error', reject);
  });

// The same sum as express-rate-limit (getPartitionKey, version 8).
const codeOf = (ip) => Buffer.from(createHash('sha256').update(ip).digest('hex').slice(0, 12)).toString('base64');

const main = async () => {
  if (!process.argv[2]) throw new Error('give the address of the API, like https://mapmyday-api.onrender.com');
  const base = new URL(process.argv[2]);

  // Cloudflare, which stands in front of Render, tells each visitor their own address here.
  const myCode = async () => {
    const ip = /^ip=([\d.]+)$/m.exec((await get(new URL('/cdn-cgi/trace', base))).body)?.[1];
    if (!ip) throw new Error('could not learn your public address: /cdn-cgi/trace gave none. Is this host behind Cloudflare?');
    return codeOf(ip);
  };
  const countedCode = async (fake) => {
    const { headers } = await get(new URL('/api/auth/me', base), fake ? { 'X-Forwarded-For': fake } : {});
    const code = /pk=:([^:]+):/.exec(headers['ratelimit-policy'] ?? '')?.[1];
    if (!code) throw new Error('the answer has no ratelimit-policy header. Is this the MapMyDay API?');
    return code;
  };

  const mine = await myCode();
  const normal = [];
  for (let i = 0; i < REQUESTS; i++) normal.push(await countedCode());
  const faked = [];
  for (const fake of FAKES) faked.push(await countedCode(fake));
  if ((await myCode()) !== mine) throw new Error('your public address changed during the check. Run it again.');

  console.log(`Your own code:       ${mine}`);
  console.log(`Normal requests:     ${[...new Set(normal)].join(', ')}`);
  console.log(`With fake addresses: ${[...new Set(faked)].join(', ')}\n`);

  if (normal.some((code) => code !== mine)) {
    console.log('TOO LOW: the server counts a machine in the middle, not you. Raise TRUST_PROXY by 1.');
    return 1;
  }
  if (faked.some((code) => code !== mine)) {
    console.log('TOO HIGH: a fake address changes your counter, so the limits can be avoided. Lower TRUST_PROXY by 1 now.');
    return 1;
  }
  console.log('RIGHT: the server always counts your own address, and a fake one changes nothing.');
  return 0;
};

main().then(
  (code) => { process.exitCode = code; },
  (err) => {
    console.error(`Check failed: ${err.message}`);
    process.exitCode = 2;
  },
);
