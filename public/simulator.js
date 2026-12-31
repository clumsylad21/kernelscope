'use strict';
let simState = {...Scenario.defaults};
let stopSimulation = () => {};

function visitSimulator() {
  const main = $('main');
  const models = Object.entries(Scenario.models);
  main.innerHTML = `
    <div class="sim-head">
      <div class="heading">
        <h1>A100 latency simulator</h1>
        <p>Fixed-stride read · 192 iterations · 108 streaming multiprocessors (SMs)</p>
      </div>
      <div class="row">${btn('share-sim','Copy link','link')}${btn('tour','60-second tour','play','primary')}</div>
    </div>
    <aside id="tour-panel" hidden aria-label="Simulator walkthrough"></aside>
    <div class="sim-layout">
      <section class="card sim-config" id="sim-config" aria-labelledby="setup">
        <div class="cardtop"><h2 id="setup">Configuration</h2>${btn('sim-reset','Reset','restart','plain')}</div>
        <div class="sim-label"><label for="block-range">Grid size</label>
          <div class="stepper">
            <button id="less" aria-label="Decrease grid by one block">−</button>
            <output id="blocks" for="block-range"></output>
            <button id="more" aria-label="Increase grid by one block">+</button>
          </div>
        </div>
        <input type="range" id="block-range" min="${Scenario.min}" max="${Scenario.max}" step="1">
        <div class="preset-label">Measured grids (blocks)</div>
        <div class="presets">${Scenario.grids.map(n=>`<button data-grid="${n}">${n}</button>`).join('')}</div>
        <div class="sim-label" id="cap-label">Residency limit</div>
        <div class="cap-options switch" role="group" aria-labelledby="cap-label">
          <button data-res="2">2 blocks / SM</button><button data-res="3">3 blocks / SM</button>
        </div>
        <div class="sim-label budget-field">
          <label for="sim-budget">Latency budget</label>
          <div><input type="number" inputmode="decimal" id="sim-budget" min="0.01" max="9999.99" step="0.01" aria-describedby="budget-note"><span>µs</span></div>
        </div>
        <small id="budget-note">Try a limit for the median kernel time.</small>
      </section>
      <section class="card sim-results" id="sim-results" aria-labelledby="pred-title">
        <div class="cardtop"><h2 id="pred-title">Latency forecast</h2><span id="sim-badge" class="badge"></span></div>
        <div class="sim-summary" aria-live="polite" aria-atomic="true">
          <div><small id="forecast-label"></small><strong id="sim-pred"></strong></div>
          <div><small>Measured median</small><strong id="sim-median"></strong></div>
          <div><small title="Prediction minus measured median">Signed error</small><strong id="sim-error"></strong></div>
        </div>
        <div id="decision" role="status"></div>
        <div class="sim-legend"><span>Select a model</span><span id="sim-measured-key"><i></i>Measured</span><span id="sim-budget-key"></span></div>
        <div class="forecast-list" role="group" aria-label="Prediction model">
          ${models.map(([id,label],i)=>`<button data-predict="${id}" style="--series:${cmpColor(i)}">
            <span class="model-name"><i></i>${label}</span><span class="ruler" aria-hidden="true"></span>
            <span class="model-us"></span><span class="model-fit"></span></button>`).join('')}
          <div class="ruler-scale" aria-hidden="true"><div></div><div id="scale-ends"></div></div>
        </div>
        <div class="model-foot"><span id="sim-explain"></span>${btn('sim-scores','Model scores','next','plain')}</div>
      </section>
    </div>
    <section class="card sim-timeline" id="timeline" aria-labelledby="timeline-title">
      <div class="cardtop"><div class="row"><h2 id="timeline-title">Block execution</h2><span class="badge quiet">Illustration</span></div>
        <div class="phase-tabs switch" role="group" aria-label="Jump to stage">
          <button data-stage="Start">Start</button><button data-stage="Refill">Refill</button><button data-stage="Tail">Tail</button>
        </div>
      </div>
      <div class="sim-execution">
        <div class="schedule">
          <div class="gantt-key"><span>Initial blocks</span><span>Later blocks</span><span>Free slots</span></div>
          <div class="plot-area" id="gantt" aria-hidden="true"></div>
          <div class="scrub">
            <button id="play-timeline" aria-label="Play timeline"></button>
            <input type="range" min="0" max="1000" step="1" id="scrub" aria-label="Execution progress">
            <output id="playtime" for="scrub"></output>
          </div>
        </div>
        <div class="sim-counts">
          <p id="capacity"></p>
          <div class="sim-totals">${['running','queued','finished','free'].map((n,i)=>`<div><strong id="n-${n}"></strong><small>${['Running','Waiting','Finished','Free slots'][i]}</small></div>`).join('')}</div>
          <p id="phase-text"></p>
        </div>
      </div>
      <small class="illustration-note">Play or drag to see slots fill and free up. The animation uses assumed block durations. It does not drive the latency forecasts.</small>
    </section>
    <div id="sim-notes"></div>`;

  mountInsights('a100', $('sim-notes'));
  const range = $('block-range'), budget = $('sim-budget');
  const presetButtons = main.querySelectorAll('[data-grid]');
  const resButtons = main.querySelectorAll('[data-res]');
  const forecastButtons = main.querySelectorAll('[data-predict]');
  const timeLine = timelinePlayer();
  let tourIndex = -1, original;

  function sync() {
    const {grid, cap, model, budget: limit} = simState;
    const result = Scenario.evaluate(simState);
    const {observed, between, predicted, error, forecasts, margin, actualFits} = result;
    const measured = observed !== null;
    range.value = grid;
    range.setAttribute('aria-valuetext',grid+' blocks');
    $('blocks').textContent = grid;
    $('less').disabled = grid === Scenario.min;
    $('more').disabled = grid === Scenario.max;
    for(const b of presetButtons) b.setAttribute('aria-pressed', Number(b.dataset.grid) === grid);
    for(const b of resButtons) b.setAttribute('aria-pressed', Number(b.dataset.res) === cap);
    if(document.activeElement !== budget) budget.value = limit;
    const badge = $('sim-badge');
    badge.className='badge '+(measured?'measured':'between');
    badge.textContent = measured ? 'Measured · 32 rounds' : 'Unmeasured grid';
    $('forecast-label').textContent = Scenario.models[model];
    const stat = value => value == null ? '—' : value+' <span>µs</span>';
    $('sim-pred').innerHTML = stat(precise(predicted));
    $('sim-median').innerHTML = stat(measured ? precise(observed) : null);
    $('sim-error').innerHTML = stat(measured ? signed(error) : null);
    const pass = margin >= 0;
    const verdict = pass ? 'Fits budget' : 'Over budget';
    const outcome = !measured ? 'No measurement at '+grid+' blocks.' :
       'Measured median '+(actualFits?'fits':'exceeds')+' the '+num(limit)+' µs budget.';
    const amount = Math.abs(margin) < 0.005 && margin !== 0 ? '&lt;0.01' : display(Math.abs(margin));
    $('decision').className = pass?'fits':'over';
    $('decision').innerHTML = `<strong>${verdict}${margin===0?' exactly':' by '+amount+' µs'}</strong><span>${outcome}</span>`;

    // Keep small differences legible even for budgets well outside the plot.
    const values = Object.values(forecasts);
    if(measured) values.push(observed);
    const low = Math.min(...values), high = Math.max(...values);
    const pad = Math.max(0.4,(high-low)*0.18);
    const near = limit >= low-2*pad && limit <= high+2*pad;
    const left = Math.floor((Math.min(low,near?limit:low)-pad)*10)/10;
    const right = Math.ceil((Math.max(high,near?limit:high)+pad)*10)/10;
    const atPct = t => (t-left)/(right-left)*100+'%';
    $('scale-ends').innerHTML = '<span>'+num(left)+' µs</span><span>'+num(right)+' µs</span>';
    $('sim-measured-key').hidden = !measured;
    $('sim-budget-key').innerHTML = (near?'<i></i>':(limit<left?'← ':''))+'Budget '+num(limit)+' µs'+(!near&&limit>right?' →':'');
    for(const b of forecastButtons){
      const key = b.dataset.predict, y = forecasts[Scenario.models[key]];
      b.setAttribute('aria-pressed',key===model);
      b.querySelector('.model-us').textContent = display(y,4)+' µs';
      const fit = b.querySelector('.model-fit');
      fit.textContent = y<=limit?'Fits':'Over';
      fit.className = 'model-fit '+(y<=limit?'gain':'loss');
      b.querySelector('.ruler').innerHTML =
        (measured?`<i class="deviation" style="left:${atPct(Math.min(y,observed))};width:${Math.abs(y-observed)/(right-left)*100}%"></i><i class="actual-mark" style="left:${atPct(observed)}"></i>`:'')+
        (near?`<i class="budget-mark" style="left:${atPct(limit)}"></i>`:'')+
        `<b style="left:${atPct(y)}"></b>`;
    }
    $('sim-explain').textContent =
      cap===3 ? 'All three methods share a linear baseline at three blocks per SM.' :
      model==='rank' ? (measured ?
        'Rank adjusts the linear forecast using the order in which blocks finished during calibration.' :
        'Interpolated between rank forecasts at '+between.join(' and ')+' blocks. No trace was used at this grid.') :
      model==='quadratic' ? 'Quadratic bends the linear estimate using the change in latency between residency limits.' :
      'Linear connects the calibrated times at 332 and 432 blocks.';
    if(!measured && cap===2 && model!=='rank') $('sim-explain').textContent += ' The rank estimate interpolates between '+between.join(' and ')+ ' blocks.';
    $('sim-scores').textContent = measured?'Model scores':'5 tested grids';
    timeLine.set(grid, cap);
  }

  function change(delta) {
    Object.assign(simState,delta);
    sync();
  }
  function gridTo(grid) {
    if(Scenario.isGrid(grid)) change({grid});
  }
  range.oninput=()=>gridTo(range.valueAsNumber);
  on('less',()=>gridTo(simState.grid-1));
  on('more',()=>gridTo(simState.grid+1));
  for(const b of presetButtons) b.onclick=()=>gridTo(+b.dataset.grid);
  for(const b of resButtons) b.onclick=()=>change({cap:+b.dataset.res});
  for(const b of forecastButtons) b.onclick=()=>change({model:b.dataset.predict});
  function editBudget(){
    const ok=Scenario.isBudget(budget.valueAsNumber) && budget.validity.valid;
    budget.setAttribute('aria-invalid',!ok);
    $('budget-note').textContent=ok?'Try a limit for the median kernel time.':'Enter 0.01–9,999.99 µs with up to two decimals.';
    if(ok)change({budget:budget.valueAsNumber});
    else $('decision').textContent='Using the previous budget of '+num(simState.budget)+' µs.';
  }
  budget.oninput=editBudget;
  budget.onblur=()=>{budget.value=simState.budget;editBudget();};
  budget.onkeydown=e=>{if(e.key==='Enter')budget.blur()};
  on('sim-reset',()=>{change(Scenario.defaults);timeLine.seek('Refill')});
  on('share-sim',()=>copyScenario(location.origin+location.pathname+Scenario.hash(simState)));
  on('sim-scores',()=>go('models'));

  const steps=[
    ['Would you accept this configuration?', 'At 424 blocks, Linear predicts 306.77 µs. It would reject a run that actually fits a 305 µs budget.', {model:'linear'}, 'sim-results'],
    ['Try a different prediction', 'Completion rank predicts 303.85 µs and gets the decision right. Select Quadratic to compare, or change the budget.', {}, 'sim-results'],
    ['Where does the wait come from?', 'Two blocks per SM give 216 slots. Another 208 blocks need a slot to open. Press play or drag the timeline to follow them.', {}, 'timeline', 'Start'],
    ['Would more slots help?', 'Three slots per SM leave only 100 blocks waiting. Yet the measured median rises from 304.23 to 312.12 µs. The slot count alone cannot explain the change.', {cap:3}, 'sim-config'],
    ['Try a grid between measurements', 'At 420 blocks we can interpolate a forecast. There is no measured median here. Select a measured grid to check the error again.', {grid:420}, 'sim-config'],
    ['What did we learn?', 'At two blocks per SM, completion rank cut mean absolute error by 60.8% versus quadratic. All three models still picked the same faster configuration at every tested grid.', {}, 'sim-notes']
  ];
  const panel=$('tour-panel');
  function endTour(restore){
    tourIndex=-1;
    panel.hidden=true;
    $('tour').hidden=false;
    main.querySelectorAll('.tour-focus').forEach(el=>el.classList.remove('tour-focus'));
    change(restore?original:Scenario.defaults);
    timeLine.seek('Refill');
    $('tour').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function step(i){
    if(i===steps.length) return endTour(false);
    tourIndex=i;
    const [title,body,config,id,stage]=steps[i];
    change({...Scenario.defaults,...config});
    timeLine.seek(stage||'Refill');
    main.querySelectorAll('.tour-focus').forEach(el=>el.classList.remove('tour-focus'));
    const target=$(id);
    target.classList.add('tour-focus');
    const mobile=window.matchMedia('(max-width: 760px)').matches;
    (mobile?target:target.closest('.sim-layout')||target).before(panel);
    panel.hidden=false;
    $('tour').hidden=true;
    panel.innerHTML=`<div class="tour-copy"><strong tabindex="-1" id="tour-title"><span>${i+1} / ${steps.length}</span>${title}</strong><p>${body}</p></div>
      <div class="row">${btn('tour-exit','Exit tour','','plain')}${i?btn('tour-back','Back'):''}${btn('tour-next',i===steps.length-1?'Finish':'Next','next','primary')}</div>`;
    on('tour-exit',()=>endTour(true));
    on('tour-back',()=>step(i-1));
    on('tour-next',()=>step(i+1));
    $('tour-title').focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
  }
  on('tour',()=>{original={...simState};step(0)});
  function escape(e){
    if(e.key==='Escape' && tourIndex>=0 && !$('modal').open && !document.body.classList.contains('open'))endTour(true);
  }
  window.addEventListener('keydown',escape,true);
  stopSimulation=()=>{timeLine.stop();window.removeEventListener('keydown',escape,true)};
  sync();
}

async function copyScenario(url){
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied with grid, residency, model and budget.');
  } catch {
    modal('Share this scenario',`<label class="field">Copy this public link<input id="manual-link" readonly value="${esc(url)}"></label>`,btn('cancel','Done','','primary'));
    $('manual-link').select();
  }
}

function timelinePlayer() {
  const play=$('play-timeline'), scrub=$('scrub'), plot=$('gantt');
  const jumps=document.querySelectorAll('[data-stage]');
  let chart, progress=0, id=0, key='', stage='Refill';
  function draw(t) {
    progress = Math.min(1, Math.max(0, t));
    const f = chart.frame(progress);
    scrub.value=Math.round(progress*1000);
    scrub.setAttribute('aria-valuetext',`${Math.round(progress*100)}%, ${f.phase}, ${f.running} running, ${f.queued} waiting`);
    $('playtime').textContent=Math.round(progress*100)+'%';
    plot.style.setProperty('--time',progress*100+'%');
    for(const k of ['running','queued','finished','free']) $('n-'+k).textContent=f[k];
    stage=f.phase;
    for(const b of jumps)b.setAttribute('aria-pressed',b.dataset.stage===stage);
    $('phase-text').innerHTML='<b>'+stage+'</b> '+({
      Start:'The first blocks occupy every slot. The rest wait for a completion.',
      Refill:`${f.refill===1?'One later block has taken over a slot':f.refill+' later blocks have taken over slots'} from the first group.`,
      Tail:'The final block has started. As blocks finish, their slots stay free.',
      Complete:'The last block has finished. All slots are free again.'
    })[stage];
  }
  function stop(){
    cancelAnimationFrame(id);
    id=0;
    play.innerHTML=ico('play',16);
    play.setAttribute('aria-label','Play timeline');
    play.title='Play timeline';
  }
  function seek(name) {
    stop();
    draw(({Start:0,Refill:(chart.first+chart.last)/2,Tail:(chart.last+1)/2,Complete:1})[name]);
  }
  function set(grid,cap) {
    if(key===grid+'/'+cap)return;
    key=grid+'/'+cap;
    chart=Scenario.schedule(grid,cap);
    const {slots,waiting,last}=chart;
    $('capacity').innerHTML=`<b>${slots} block slots</b> · ${waiting} initially waiting`;
    // Count bands on a normalized axis. The first cohort shrinks as later
    // blocks enter. The unfilled portion is capacity released during the tail.
    const points=Array.from({length:401},(_,i)=>{
      const f=chart.frame(i/400);
      return {x:i*2.5,y:100*f.first/slots,h:100*f.running/slots};
    });
    const path=(field)=>points.map(p=>`${p.x},${p[field].toFixed(2)}`).join(' ');
    plot.innerHTML=`
      <div class="axis-top"><span>Launch</span><b style="left:${last*100}%">Last start</b><span>Finish</span></div>
      <div class="capacity-plot">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
          <polygon points="0,0 ${path('h')} 1000,0" fill="#169c8c"/>
          <polygon points="0,0 ${path('y')} 1000,0" fill="#6957dc"/>
          ${Array.from({length:11},(_,i)=>`<path d="M0 ${(i+1)*100/12}h1000" stroke="#fff" stroke-width="1.6"/>`).join('')}
          <line x1="${last*1000}" x2="${last*1000}" y1="0" y2="100" stroke="#372f63" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-dasharray="4 3"/>
        </svg>
        <div class="play-cursor"></div>
      </div>`;
    seek(stage==='Complete'?'Start':stage);
  }
  play.onclick=()=>{
    if(id){stop();return;}
    if(progress>=1)draw(0);
    const start=performance.now()-progress*8500;
    const animate=now=>{
      draw((now-start)/8500);
      if(progress<1) id=requestAnimationFrame(animate);
      else stop();
    };
    play.innerHTML=ico('pause',16);
    play.setAttribute('aria-label','Pause timeline');
    play.title='Pause timeline';
    id=requestAnimationFrame(animate);
  };
  for(const b of jumps)b.onclick=()=>seek(b.dataset.stage);
  scrub.oninput=()=>{stop();draw(scrub.valueAsNumber/1000)};
  return {set,seek,stop};
}

function mountInsights(projectId,container){
  const data={
    a100:[
      ['Research question','Can the order in which blocks finish help predict latency?',
       'A grid can be larger than the number of blocks that fit at once. We asked whether the order of initial completions at a calibration grid helps predict when the final block can start at another size.'],
      ['Observation','A closer forecast can still lead to the same choice.',
       'At two blocks per SM, mean absolute error fell from 1.13402 µs for quadratic to 0.44447 µs for completion rank. All three models favored two over three blocks per SM at all five test grids. The medians agreed. A 305 µs budget at grid 424 is one example where the models give different decisions.'],
      ['Hypothesis','The last available slot may help explain the curve.',
       'With 424 blocks and 216 slots, 208 blocks wait. The model uses the 208th initial completion from a separate 432-block calibration to estimate a correction. Resource contention and the time left after the final start could also affect latency.'],
      ['Limitations','One kernel, one A100, five held-out grids.',
       'Four grids are near 432. The rank model needs extra calibration traces. At three blocks per SM, the methods share a baseline by design. These data cannot establish a hardware scheduling policy or transfer to another GPU. The budget concerns medians, so individual launches may exceed it. Only tested grids count toward model scores.']
    ],
    gemm:[
      ['Research question','When does a larger tile pay off?','Use the size selector to compare the untiled implementation with two tile shapes at a fixed GPU and precision.'],
      ['Observation','The fastest tile changes with input size.','In the synthetic GPU A BF16 example, 64×64 wins at size 128. At 384, the 128×128 tile has a lower median.'],
      ['Hypothesis','Reuse and parallelism can pull in different directions.','A larger tile could reuse data while reducing the number of independent blocks. Collect occupancy and traffic data before attributing the change to either mechanism.'],
      ['Limitations','These are illustrative timings.','These examples teach the comparison workflow. Import your own kernel measurements to check whether a crossover occurs on your hardware.']
    ],
    attention:[
      ['Research question','When do additional splits help?','Keep the GPU and operation fixed and inspect the median as the input grows.'],
      ['Observation','The best split count changes across this sweep.','In the synthetic GPU A decode example, one split wins at 512. At 4,096, eight splits win.'],
      ['Hypothesis','Parallel work might offset the cost of combining results.','Extra splits may help when one request exposes too little parallel work. Time the reduction separately to check how much of the gain it absorbs.'],
      ['Limitations','These timings are synthetic.','No particular hardware or model is represented. A real test needs matched input shapes, cache state and batch size.']
    ]
  }[projectId];
  if(!data)return;
  const study=projectId==='a100';
  container.insertAdjacentHTML('beforeend',`<section class="card insights">
    <div class="cardtop"><h2>Research insights</h2>${study?btn('study-methods','Experiment details','info','plain'):'<span class="badge">Synthetic example</span>'}</div>
    ${data.map(([label,title,body],i)=>`<details${i===1?' open':''}><summary><span>${label}</span><b>${title}</b><i></i></summary><p>${body}</p></details>`).join('')}
  </section>`);
  if(study)on('study-methods',studyMethods);
}
