const http = require('http');

function req(method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL('http://localhost:5000' + path);
    const o = {
      hostname: u.hostname,
      port: u.port,
      path: u.pathname,
      method,
      headers: { ...headers },
    };
    if (body) {
      o.headers['Content-Type'] = 'application/json';
      o.headers['Content-Length'] = Buffer.byteLength(body);
    }
    const r = http.request(o, (rr) => {
      let d = '';
      rr.on('data', (c) => (d += c));
      rr.on('end', () => resolve({ status: rr.statusCode, headers: rr.headers, body: d }));
    });
    r.on('error', reject);
    if (body) r.write(body);
    r.end();
  });
}

(async () => {
  // Register
  const r1 = await req('POST', '/api/auth/register', JSON.stringify({
    username: 'devuser',
    email: 'dev@example.com',
    password: 'password123',
  }));
  console.log('REGISTER', r1.status, r1.body);

  // Login
  const r2 = await req('POST', '/api/auth/login', JSON.stringify({
    email: 'dev@example.com',
    password: 'password123',
  }));
  console.log('LOGIN', r2.status, r2.body);
  const token = JSON.parse(r2.body).token;

  // Create scan with vulnerable code
  const code = 'var x = 1;\neval(userInput);\nconst query = "SELECT * FROM users WHERE id = " + id;\nfor (const item of items) { await doThing(item); }\nconsole.log("debug");\nconst password = "sk-1234567890abcdef";\n';
  const r3 = await req('POST', '/api/scans', JSON.stringify({
    title: 'Test Scan',
    language: 'javascript',
    code,
  }), { Authorization: 'Bearer ' + token });
  console.log('CREATE SCAN', r3.status, r3.body);
  const scan = JSON.parse(r3.body).scan;

  // List scans
  const r4 = await req('GET', '/api/scans', null, { Authorization: 'Bearer ' + token });
  console.log('LIST SCANS', r4.status, r4.body);

  // Get scan
  const r5 = await req('GET', '/api/scans/' + scan.id, null, { Authorization: 'Bearer ' + token });
  console.log('GET SCAN', r5.status, r5.body);

  // Unauthorized access
  const r6 = await req('GET', '/api/scans', null);
  console.log('UNAUTHORIZED', r6.status, r6.body);
})();
