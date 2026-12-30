const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync, readdirSync } = require('node:fs');
const { resolve } = require('node:path');
const root = resolve(__dirname, '..');
const read = path => readFileSync(resolve(root, path), 'utf8');
const KS = require('../public/data.js');
const study = require('../public/study.js');

function load(text) {
  const table = KS.parse(text);
  return KS.normalize(table, KS.mapping(table.h));
}

test('Vercel serves only the app and all referenced resources are bundled', () => {
  const config = JSON.parse(read('vercel.json'));
  assert.equal(config.outputDirectory, 'public');
  const html = read('public/index.html');
  assert.match(html, /connect-src 'none'/);
  const assets = [...html.matchAll(/\b(?:src|href)="([^"#]+)"/g)].map(m => m[1]);
  assert.deepEqual(readdirSync(resolve(root, 'public')).sort(), ['index.html', ...assets].sort());
  for (const file of assets) {
    assert.match(file, /^[a-z0-9-]+\.(js|css|svg)$/);
    assert.ok(existsSync(resolve(root, 'public', file)));
  }
});

test('repeat measurements and named forecasts survive a CSV round trip', () => {
  const rows = load(read('examples/timing-template.csv'));
  assert.deepEqual(load(KS.csv(rows)), rows);
  const runs = KS.runs(rows);
  assert.equal(rows.length, 7);
  assert.equal(runs.length, 6);
  assert.equal(runs[0].n, 2);
  assert.equal(runs[0].t, 21.4);
  assert.ok(runs[0].cv > 0);
  assert.equal(runs[1].cv, null);
  assert.equal(KS.comparison(runs.filter(r => r.v === 'Tiled')).rows.length, 3);
});

for (const demo of KS.examples()) {
  test(demo.name + ' retains five samples per run and excludes endpoints in holdout mode', () => {
    assert.deepEqual(load(KS.csv(demo.rows)), demo.rows);
    const runs = KS.runs(demo.rows);
    assert.ok(runs.every(run => run.n === 5));
    const group = runs.filter(r => r.d === runs[0].d && r.k === runs[0].k);
    assert.equal(KS.scores(group, 'supplied').length, group.length);
    const interior = KS.scores(group, 'holdout');
    assert.equal(interior.length, group.length - 2 * new Set(group.map(r => r.v)).size);
    assert.ok(interior.every(r => r.x > group[0].x && r.x < group.at(-1).x));
  });
}

test('speedup requires a baseline with matching GPU, kernel and size', () => {
  const rows = load([
    'gpu,kernel,variant,size,time_ms',
    '"GPU,2","test ""A""",X,256,0.020',
    '"GPU,2","test ""A""",X,256,0.010',
    '"GPU,2","test ""A""",Y,256,0.005',
    'GPU3,"test ""A""",Y,256,0.008',
    '"GPU,2",B,Y,256,0.007',
    '"GPU,2","test ""A""",Y,512,0.009'
  ].join('\n'));
  const runs = KS.match(KS.runs(rows), 'X');
  assert.equal(runs[0].t, 15);
  assert.equal(runs[0].k, 'test "A"');
  assert.deepEqual(runs.map(r => r.ratio), [1, 3, null, null, null]);
});

test('units are converted separately and missing forecasts use a common comparison set', () => {
  const data = load('size,time_ms,pred_A_us,pred_B_ns\n20,0.015,15,14000\n40,0.024,25,\n20,0.013,15,14000');
  const { rows, scores } = KS.comparison(KS.runs(data));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].t, 14);
  assert.deepEqual(scores.map(s => s.mae), [1, 0]);
  const disjoint = load('size,latency_us,pred_A_us,pred_B_us\n1,10,,1\n2,12,1,');
  assert.equal(KS.comparison(KS.runs(disjoint)).rows.length, 0);
  assert.equal(load('grid\tcap\tplain_us\n512\t2\t12.3')[0].t, 12.3);
  assert.equal(load('latency_ns;size\n1200;0')[0].t, 1.2);
  assert.equal(load('time_s\n0.5')[0].t, 500000);
});

test('interpolation excludes the target and refuses extrapolation', () => {
  const measurements = [{ x: 1, t: 4 }, { x: 3, t: 16 }, { x: 2, t: 101 }];
  assert.equal(KS.estimate(measurements, 2).value, 10);
  assert.equal(KS.estimate(measurements, 3), null);
  assert.equal(KS.estimate(measurements, 0), null);
});

test('invalid rows and inconsistent predictions are rejected', () => {
  for (const text of [
    'latency_us\n-1', 'latency_us\n0', 'latency_us\nNaN', 'latency_us\n"1',
    'size\n5', 'size,latency_us\n1', 'latency_us,LATENCY_US\n1,1',
    'size,latency_us,pred_Foo_us\n1,10,-11',
    'latency_us,predicted_us\n1,2\n1,3',
    'size,latency_us,pred_Foo_us\n1,10,11\n1,11,12'
  ]) assert.throws(() => KS.runs(load(text)));
  assert.throws(() => load('latency_us\n' + '1\n'.repeat(20001)));
});

test('CSV export escapes spreadsheet formula prefixes in labels', () => {
  for (const prefix of ['=', '+', '-', '@']) {
    const rows = load('latency_us,variant\n1,' + prefix + '5+5');
    assert.ok(KS.csv(rows).includes("'" + prefix + '5+5'));
  }
});

test('the public A100 file carries the exact ten medians and model predictions', () => {
  assert.equal(study.rows.length, 10);
  assert.equal(study.rounds, 32);
  assert.deepEqual(load(read('examples/a100-replay.csv')), study.rows);
  assert.deepEqual(load(KS.csv(study.rows, false, true)), study.rows);
});

for (const cap of [2, 3]) {
  test('A100 error scores at ' + cap + ' blocks per SM', () => {
    const group = KS.runs(study.rows).filter(r => r.v === cap + ' blocks / SM');
    const { rows, scores } = KS.comparison(group);
    assert.deepEqual(rows.map(r => r.x), [378, 418, 424, 428, 430]);
    assert.deepEqual(scores.map(s => s.name), ['Linear', 'Quadratic', 'Completion rank']);
    assert.deepEqual(scores.map(s => s.mae.toFixed(5)), cap === 2
      ? ['2.47521', '1.13402', '0.44447'] : ['0.21791', '0.21791', '0.21791']);
    assert.deepEqual(scores.map(s => s.mape.toFixed(5)), cap === 2
      ? ['0.82747', '0.37710', '0.14923'] : ['0.06990', '0.06990', '0.06990']);
    if (cap === 2) assert.equal(((1 - scores[2].mae / scores[1].mae) * 100).toFixed(1), '60.8');
  });
}
