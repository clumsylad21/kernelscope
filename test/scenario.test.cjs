const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../public/scenario.js');
const data = require('../public/study.js');

test('each tested scenario reproduces the original evidence at full precision',()=>{
  for(const {x:grid,v,t,f} of data.rows)for(const [model,key] of Object.entries(S.models)){
    const result=S.evaluate({...S.defaults,grid,cap:parseInt(v),model});
    assert.equal(result.predicted,f[key]);
    assert.equal(result.observed,t);
    assert.equal(result.error,f[key]-t);
    assert.equal(result.between,null);
    assert.equal(result.actualFits,t<=305);
  }
});
test('the 305 µs budget distinguishes forecasts but leaves measurements intact',()=>{
  for(const model of Object.keys(S.models)){
    const config={...S.defaults,model};
    const p=S.evaluate(config);
    assert.equal(p.margin>=0,model==='rank');
    assert.equal(p.actualFits,true);
    const tighter=S.evaluate({...config,budget:304});
    assert.equal(tighter.actualFits,false);
    assert.equal(tighter.predicted,p.predicted);
    assert.equal(tighter.observed,p.observed);
    assert.equal(S.evaluate({...config,budget:p.predicted}).margin,0);
  }
});
test('all intermediate predictions are unscored and constrained to the replay range',()=>{
  for(const cap of [2,3])for(let grid=S.min;grid<=S.max;grid++){
    const p=S.evaluate({...S.defaults,grid,cap});
    if(cap===3)assert.equal(new Set(Object.values(p.forecasts)).size,1);
    if(S.grids.includes(grid))continue;
    assert.equal(p.error,null);
    assert.equal(p.observed,null);
    assert.equal(p.actualFits,null);
    const [lo,hi]=p.between;
    assert.ok(lo<grid && grid<hi);
    assert.ok(p.predicted>S.point(lo,cap).forecasts['Completion rank']);
    assert.ok(p.predicted<S.point(hi,cap).forecasts['Completion rank']);
    const x=(grid-332)/100;
    if(cap===2)assert.ok(Math.abs(p.forecasts.Quadratic-p.forecasts.Linear-18.431997299*x*(x-1))<1e-8);
  }
  for(const grid of [377,431,410.1,NaN])assert.throws(()=>S.point(grid,2));
  assert.throws(()=>S.point(400,4));
  assert.throws(()=>S.evaluate({...S.defaults,budget:Infinity}));
  assert.throws(()=>S.evaluate({...S.defaults,model:'toString'}));
});
test('the measured choice and the forecast choice agree on each primary grid',()=>{
  for(const g of S.grids){
    const two=S.point(g,2),three=S.point(g,3);
    assert.ok(two.observed<three.observed);
    for(const name of Object.values(S.models))assert.ok(two.forecasts[name]<three.forecasts[name]);
  }
});
test('sharing preserves only the four public settings and rejects invalid input',()=>{
  const cfg={grid:420,cap:3,budget:310.12,model:'quadratic'};
  const link=S.hash({...cfg,private:'csv'});
  assert.equal(link,'#a100?grid=420&cap=3&model=quadratic&budget=310.12');
  assert.deepEqual(S.parse(link),cfg);
  assert.deepEqual(S.parse('#a100?grid=9999&cap=4&model=__proto__&budget=NaN'),S.defaults);
  assert.deepEqual(S.parse(''),S.defaults);
});
test('the illustration conserves blocks and respects the residency ceiling at every grid',()=>{
  for(const cap of [2,3])for(let g=S.min;g<=S.max;g++){
    const timeline=S.schedule(g,cap);
    assert.equal(timeline.slots,cap*108);
    assert.equal(timeline.frame(0).queued,g-108*cap);
    assert.equal(timeline.frame(0).running,cap*108);
    assert.equal(timeline.frame(1).finished,g);
    assert.equal(timeline.frame((timeline.first+timeline.last)/2).phase,'Refill');
    assert.equal(timeline.frame((1+timeline.last)/2).phase,'Tail');
    let done=0,waiting=g;
    for(let i=0;i<=100;i++){
      const f=timeline.frame(i/100);
      assert.equal(f.running+f.free,108*cap);
      assert.equal(f.first+f.refill,f.running);
      assert.equal(f.running+f.finished+f.queued,g);
      assert.ok(f.finished>=done && f.queued<=waiting && f.free>=0 && f.queued>=0);
      assert.ok(!f.queued||!f.free);
      done=f.finished;waiting=f.queued;
    }
  }
});
