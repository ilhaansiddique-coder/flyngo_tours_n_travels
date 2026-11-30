const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const compose = readFileSync(path.join(__dirname, '../docker-compose.yml'), 'utf8');
function label(key) {
  const line = compose.split(/\r?\n/).map(line => line.trim()).find(line => line.startsWith(`- ${key}=`));
  assert.ok(line, `Missing proxy label: ${key}`);
  return line.slice(line.indexOf('=') + 1);
}

// Evaluate only the Host/Path/PathPrefix expression grammar used by these labels.
// Checking requests catches accidental host/path grouping or prefix regressions.
function matches(rule, address) {
  const url = new URL(address);
  const expression = rule.replace(/(Host|Path|PathPrefix)\(`([^`]+)`\)/g, (_, kind, value) => {
    const result = kind === 'Host' ? url.hostname === value
      : kind === 'Path' ? url.pathname === value : url.pathname.startsWith(value);
    return result ? 'true' : 'false';
  });
  const tokens = expression.match(/true|false|&&|\|\||[()]/g) ?? [];
  assert.equal(tokens.join(''), expression.replace(/\s/g, ''), 'Unsupported routing syntax');
  let cursor = 0;
  function atom() {
    const token = tokens[cursor++];
    if (token === '(') {
      const value = or();
      assert.equal(tokens[cursor++], ')');
      return value;
    }
    assert.ok(token === 'true' || token === 'false');
    return token === 'true';
  }
  function and() {
    let value = atom();
    while (tokens[cursor] === '&&') { cursor++; const right = atom(); value = value && right; }
    return value;
  }
  function or() {
    let value = and();
    while (tokens[cursor] === '||') { cursor++; const right = and(); value = value || right; }
    return value;
  }
  const value = or();
  assert.equal(cursor, tokens.length);
  return value;
}

for (const router of ['vbt-frontend', 'vbt-frontend-http']) {
  const rule = label(`traefik.http.routers.${router}.rule`);
  test(`${router}: both public hostnames route membership, assets and API to VBT`, () => {
    for (const host of ['flyngo.world', 'www.flyngo.world']) {
      for (const pathname of ['/VBT', '/VBT/', '/VBT/membership', '/VBT/_next/static/app.js', '/VBT/api/v1/public/site']) {
        assert.equal(matches(rule, `https://${host}${pathname}`), true, `${host}${pathname}`);
      }
    }
  });
  test(`${router}: leaves FlynGo routes and unrelated hosts alone`, () => {
    for (const host of ['flyngo.world', 'www.flyngo.world']) {
      for (const pathname of ['/', '/admin', '/api/v1/users', '/hotels', '/VBT-other', '/VBTmembership']) {
        assert.equal(matches(rule, `https://${host}${pathname}`), false, `${host}${pathname}`);
      }
    }
    assert.equal(matches(rule, 'https://unrelated.example/VBT/membership'), false);
    assert.equal(label(`traefik.http.routers.${router}.priority`), '100');
  });
}
