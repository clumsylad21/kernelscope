'use strict';

// Only the ten rows in the public replay are used in the simulator.
const Scenario = ((study) => {
  const models = {linear: 'Linear', quadratic: 'Quadratic', rank: 'Completion rank'};
  const defaults = {grid: 424, cap: 2, model: 'rank', budget: 305};
  const SMs = 108;
  const groups = new Map([2,3].map(cap => [cap, study.rows
    .filter(r => r.v === cap + ' blocks / SM').sort((a,b) => a.x - b.x)]));
  const grids = groups.get(2).map(r => r.x);
  const min = grids[0], max = grids.at(-1);
  const nearest = grid => grids.reduce((a,b)=>Math.abs(a-grid)<=Math.abs(b-grid)?a:b);
  const isGrid = n => Number.isInteger(n) && n >= min && n <= max;
  const isBudget = n => Number.isFinite(n) && n >= 0.01 && n <= 9999.99;
  function parse(hash) {
    const params = new URLSearchParams(hash.split('?')[1] || '');
    const grid = Number(params.get('grid')), model = params.get('model');
    const budget = Number(params.get('budget'));
    return {
      grid: isGrid(grid) ? grid : defaults.grid,
      cap: params.get('cap') === '3' ? 3 : 2,
      model: Object.hasOwn(models,model) ? model : defaults.model,
      budget: isBudget(budget) ? Number(budget.toFixed(2)) : defaults.budget
    };
  }
  function hash({grid, cap, model, budget}) {
    return '#a100?' + new URLSearchParams({grid, cap, model, budget});
  }

  // Original quadratic B2 + K(x²-x), x=(grid-332)/100. Recover K from
  // one pair of published forecasts. Measurements never feed the predictors.
  const bend = grid => {
    const x = (grid - 332) / 100;
    return x * (x - 1);
  };
  const anchor = groups.get(2)[0];
  const K = (anchor.f.Quadratic - anchor.f.Linear) / bend(anchor.x);
  function point(grid, cap) {
    if (!isGrid(grid) || !groups.has(cap)) throw RangeError('Outside the A100 study');
    const rows = groups.get(cap);
    const exact = rows.find(r => r.x === grid);
    if (exact) return {observed: exact.t, forecasts: {...exact.f}, between: null};
    const i = rows.findIndex(r => r.x > grid);
    const a = rows[i - 1], b = rows[i];
    const interpolate = key => a.f[key] + (b.f[key] - a.f[key]) * (grid - a.x) / (b.x - a.x);
    const linear = interpolate(models.linear);
    return {
      observed: null, between: [a.x, b.x],
      forecasts: {
        Linear: linear,
        Quadratic: cap === 2 ? linear + K * bend(grid) : linear,
        // The public export omits completion traces. Use interpolation here.
        'Completion rank': cap === 2 ? interpolate(models.rank) : linear
      }
    };
  }
  function evaluate({grid, cap, model, budget}) {
    if (!Object.hasOwn(models,model) || !isBudget(budget)) throw RangeError('Invalid scenario');
    const p = point(grid,cap);
    const predicted = p.forecasts[models[model]];
    const slots = SMs * cap;
    return {...p, predicted, slots, waiting: grid - slots, margin: budget - predicted,
      error: p.observed === null ? null : predicted - p.observed,
      actualFits: p.observed === null ? null : p.observed <= budget};
  }

  // Unitless illustration. A finite pool fills immediately, with one refill
  // per released slot while blocks wait. Each refill outlasts the first cohort.
  // The schedule is independent of the forecasts and hardware measurements.
  function schedule(grid, cap) {
    if (!isGrid(grid) || !groups.has(cap)) throw RangeError('Outside the A100 study');
    const slots = SMs * cap, waiting = grid - slots;
    const release = Array.from({length:slots}, (_,i) => 0.32 + 0.32 * i / (slots-1));
    const end = release.slice(0, waiting).map(t => t + 0.43);
    const finish = end.at(-1), lastStart = release[waiting-1];
    function frame(progress) {
      const t = Math.min(1, Math.max(0, progress)) * finish;
      const done = release.filter(u => u <= t).length;
      const admitted = Math.min(waiting, done);
      const finished = done + end.filter(u => u <= t).length;
      const first = slots - done, queued = waiting - admitted;
      const running = grid - finished - queued;
      return {first, refill: running - first, running, free: slots - running,
        queued, finished, phase: !running ? 'Complete' : queued === 0 ? 'Tail' : done ? 'Refill' : 'Start'};
    }
    return {slots, waiting, last: lastStart/finish, first: release[0]/finish, frame};
  }
  return {models, grids, SMs, defaults, min, max, nearest, isGrid, isBudget, parse, hash, point, evaluate, schedule};
})(typeof module !== 'undefined' ? require('./study.js') : A100Study);
if (typeof module !== 'undefined') module.exports = Scenario;
