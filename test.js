const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');
if (fs.existsSync(DATA_FILE)) fs.unlinkSync(DATA_FILE);

let pass = 0;
let fail = 0;

function assert(label, condition) {
  if (condition) {
    console.log(`  PASS  ${label}`);
    pass++;
  } else {
    console.error(`  FAIL  ${label}`);
    fail++;
  }
}

function req(method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost',
      port: 5001,
      path: urlPath,
      method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data ? Buffer.byteLength(data) : 0,
      },
    };
    const request = http.request(options, (res) => {
      let buf = '';
      res.on('data', (chunk) => (buf += chunk));
      res.on('end', () => resolve({ status: res.statusCode, body: buf }));
    });
    request.on('error', reject);
    if (data) request.write(data);
    request.end();
  });
}

async function waitForServer(retries = 20) {
  for (let i = 0; i < retries; i++) {
    try {
      await req('GET', '/categories');
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error('Server did not start in time');
}

async function run() {
  const server = spawn('node', ['app.js'], { cwd: __dirname });
  server.stderr.on('data', (d) => process.stderr.write(d));

  try {
    await waitForServer();
    console.log('Server ready.\n');

    let r, body;

    console.log('GET /categories');
    r = await req('GET', '/categories');
    body = JSON.parse(r.body);
    assert('status 200', r.status === 200);
    assert('3 categories', body.length === 3);
    assert('has General', body.some((c) => c.name === 'General'));
    assert('has Technology', body.some((c) => c.name === 'Technology'));
    assert('has Random', body.some((c) => c.name === 'Random'));

    console.log('\nGET /posts (empty)');
    r = await req('GET', '/posts');
    assert('status 200', r.status === 200);
    assert('empty array', r.body.trim() === '[]');

    console.log('\nGET /posts/generateSampleData');
    r = await req('GET', '/posts/generateSampleData');
    assert('status 200', r.status === 200);

    console.log('\nGET /posts after seed');
    r = await req('GET', '/posts');
    body = JSON.parse(r.body);
    assert('3 posts', body.length === 3);
    assert('each has category', body.every((p) => p.category !== undefined));
    assert('newest first', body[0].timeStamp >= body[body.length - 1].timeStamp);

    console.log('\nGET /posts?categoryId=2');
    r = await req('GET', '/posts?categoryId=2');
    body = JSON.parse(r.body);
    assert('status 200', r.status === 200);
    assert('all categoryId=2', body.every((p) => p.categoryId === 2));

    console.log('\nGET /posts/:id');
    r = await req('GET', '/posts/1');
    body = JSON.parse(r.body);
    assert('status 200', r.status === 200);
    assert('id matches', body.id === 1);
    assert('nested category', body.category && body.category.id === body.categoryId);

    r = await req('GET', '/posts/9999');
    assert('404 unknown id', r.status === 404);

    console.log('\nPOST /posts');
    r = await req('POST', '/posts', { title: 'New Post', text: '<p>Content</p>', categoryId: 1 });
    body = JSON.parse(r.body);
    assert('status 200', r.status === 200);
    assert('has id', typeof body.id === 'number');
    assert('has timeStamp', !!body.timeStamp);
    assert('category null', body.category === null);

    const createdId = body.id;
    const createdTs = body.timeStamp;

    r = await req('POST', '/posts', { title: 'x', categoryId: 1 });
    assert('400 missing text', r.status === 400);

    r = await req('POST', '/posts', { title: 'x', text: 'x', categoryId: 999 });
    assert('400 invalid category', r.status === 400);

    console.log('\nPUT /posts');
    r = await req('PUT', '/posts', { id: createdId, title: 'Updated', text: '<p>New</p>', categoryId: 2 });
    body = JSON.parse(r.body);
    assert('status 200', r.status === 200);
    assert('title updated', body.title === 'Updated');
    assert('timeStamp preserved', body.timeStamp === createdTs);
    assert('category null', body.category === null);

    r = await req('PUT', '/posts', { id: 9999, title: 'x', text: 'x', categoryId: 1 });
    assert('404 unknown id', r.status === 404);

    console.log('\nDELETE /posts/:id');
    r = await req('DELETE', '/posts/' + createdId);
    assert('status 200', r.status === 200);

    r = await req('GET', '/posts/' + createdId);
    assert('post gone', r.status === 404);

    r = await req('DELETE', '/posts/9999');
    assert('404 unknown id', r.status === 404);

    console.log('\nDELETE /posts (all)');
    r = await req('DELETE', '/posts');
    assert('status 200', r.status === 200);

    r = await req('GET', '/posts');
    body = JSON.parse(r.body);
    assert('all deleted', body.length === 0);

    console.log(`\n${pass} passed, ${fail} failed`);
  } finally {
    server.kill();
    if (fs.existsSync(DATA_FILE)) fs.unlinkSync(DATA_FILE);
  }

  process.exit(fail > 0 ? 1 : 0);
}

run().catch((e) => { console.error(e); process.exit(1); });
