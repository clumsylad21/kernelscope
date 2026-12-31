'use strict';
// The replay and user-imported forecasts use the same comparison and scoring path.
let cmpMetric='mae',cmpView='errors',cmpSize;
const precise=(x,n=4)=>Math.abs(x)>0&&(Math.abs(x)<10**(-n)||Math.abs(x)>1e8)?x.toExponential(3):x.toFixed(n);
const signed=(x)=>(x>0?'+':x<0?'−':'')+precise(Math.abs(x));
const realBadge=()=>'<span class="badge measured">'+ico('chip',15)+'Measured data</span>';
const forecastLabel=(s,i)=>'<span class="variant"><span class="dot" style="--dot:'+cmpColor(i)+'"></span><span title="'+esc(s)+'">'+esc(s)+'</span></span>';
const cmpColor=i=>['#72809c','#6046dc','#078471',...palette.slice(2)][i%11];
const toggles=(label,items,value,kind)=>'<div class="switch" role="group" aria-label="'+esc(label)+'">'+items.map(([key,t])=>'<button data-'+kind+'="'+esc(key)+'" aria-pressed="'+(key===value)+'">'+esc(t)+'</button>').join('')+'</div>';

function visitStudy(){
  if(!A100Study.rows.some(r=>r.v===variant))variant=A100Study.rows[0].v;
  const cap2=variant===A100Study.rows[0].v;
  const vs=series.vs.map((v,i)=>[String(i),v]);
  $('main').innerHTML='<section class="studytitle"><div class="heading"><div class="title"><h1>A100 latency predictions</h1>'+realBadge()+'</div>'+
    '<p>Fixed-stride read kernel <i>·</i> 192 iterations <i>·</i> 5 held-out grid sizes <i>·</i> 32 rounds per size</p></div>'+
    '<div class="row">'+btn('walk','How to use','guide')+btn('open-sim','Simulator','simulate','primary')+'</div>'+'</section>'+
    '<div class="study-controls"><div><span class="caplabel">Residency limit</span>'+toggles('Residency limit',vs,cap2?'0':'1','cap')+'</div>'+
    '<span class="slots">'+ico('layers',16)+'108 SMs · '+(cap2?216:324)+' block slots</span></div><div id="view"></div>';
  on('walk',studyGuide);on('open-sim',()=>go('simulator'));
  document.querySelectorAll('[data-cap]').forEach(el=>el.onclick=()=>{
    variant=series.vs[+el.dataset.cap];visitStudy();
    document.querySelector('[data-cap][aria-pressed=true]').focus({preventScroll:true});
  });
  showForecasts(series.flat.filter(r=>r.v===variant),true);
}

function showForecasts(list,study=false){
  const input=list.map(r=>({...r,f:{...r.f}}));
  if(input.some(r=>r.p!=null)){
    let label='Imported prediction';
    while(input.some(r=>Object.hasOwn(r.f,label)))label+=' 2';
    input.forEach(r=>r.f[label]=r.p);
  }
  const {rows,names,scores}=KS.comparison(input);
  const cap2=study&&variant===A100Study.rows[0].v;
  const label=study?'Grid':'Size';
  const view=$('view');
  const alternate=study?'':'<div class="cmpAlt"><span>Compare predictions at the same input sizes.</span>'+btn('othermethod','Try interpolation','model')+'</div>';
  view.innerHTML=alternate+'<div id="forecast"></div>';
  on('othermethod',()=>{model='holdout';models();});
  if(!rows.length){
    $('forecast').innerHTML='<p class="card empty">No size has a timing and a prediction from every model. Check for missing values or select a different variant.</p>';
    return;
  }
  if(!rows.some(r=>r.x===cmpSize))cmpSize=rows[Math.floor(rows.length/2)].x;
  function choose(x){
    cmpSize=x;
    const r=rows.find(a=>a.x===x),err=names.map(n=>r.f[n]-r.t);
    const smallest=Math.min(...err.map(Math.abs)),single=err.filter(e=>Math.abs(e)===smallest).length===1;
    $('case-size').value=x;
    $('focus-row').innerHTML='<div class="measval"><small>Measured median</small><strong>'+precise(r.t)+' <span>µs</span></strong></div>'+
     '<div class="forecast-mini"><div class="minihead"><span>Model</span><span>Forecast</span><span>Error</span></div>'+
     names.map((n,i)=>'<div '+(single&&smallest===Math.abs(err[i])?'class="closest"':'')+'>'+forecastLabel(n,i)+'<span>'+precise(r.f[n])+'</span><span>'+signed(err[i])+'</span></div>').join('')+'</div>'+
     '<small class="unit-note">All times in µs. Positive errors mean the forecast was too high.</small>';
    document.querySelectorAll('[data-sizeindex]').forEach((el,i)=>{
      el.setAttribute('aria-pressed',String(rows[i].x===x));
      el.closest('tr').classList.toggle('focusedrow',rows[i].x===x);
    });
    if($('rank-note'))$('rank-note').innerHTML=cap2?'<b>How the rank estimate works</b><p>The first 216 blocks can fill the GPU. For a grid of '+r.x+' blocks, another '+(r.x-216)+' must start. The model estimates when the last one can start by checking when '+(r.x-216)+' of the initial blocks finished in calibration. This changes the linear latency estimate by '+signed(r.f["Completion rank"]-r.f.Linear)+' µs.</p>':
      '<b>Why the predictions match</b><p>At three blocks per SM, the test used the same linear forecast for all three models. This is a control condition, so it cannot distinguish the methods.</p>';
  }
  function ranking(){
    const pct=cmpMetric==='mape',top=Math.max(...scores.map(r=>r[cmpMetric])),low=Math.min(...scores.map(r=>r[cmpMetric]));
    const winners=scores.filter(s=>s[cmpMetric]===low);
    const heading=pct?'Mean absolute percentage error':'Mean absolute error';
    let message='Scored '+rows.length+' of '+list.length+' sizes with predictions from every model. Each size gets equal weight.';
    if(study&&cap2){
      const q=scores.find(a=>a.name==='Quadratic')[cmpMetric],r=scores.find(a=>a.name==='Completion rank')[cmpMetric];
      const wins=rows.filter(a=>Math.abs(a.f['Completion rank']-a.t)<Math.abs(a.f.Quadratic-a.t)).length;
      message='<strong>'+((1-r/q)*100).toFixed(1)+'% lower '+cmpMetric.toUpperCase()+'</strong> for completion rank vs quadratic. Rank was closer at '+(wins===rows.length?'all five':wins+' of '+rows.length)+' grid sizes.';
    }else if(study)message='<strong>All three forecasts match.</strong> The three-block control uses the same linear prediction throughout.';
    else if(winners.length===1&&scores.length>1)message='<strong>'+esc(winners[0].name)+' has the lowest '+cmpMetric.toUpperCase()+'.</strong> '+message;
    $('ranking').innerHTML='<div class="cardtop"><h2>Model comparison</h2>'+toggles('Score',[['mae','MAE'],['mape','MAPE']],cmpMetric,'metric')+'</div>'+
      '<p class="cmp-caption">'+heading+(pct?' (%)':' (µs)')+' · Lower is better</p>'+
      '<div class="scorebars">'+scores.map((r,i)=>'<div class="bar"><div>'+forecastLabel(r.name,i)+'<strong>'+precise(r[cmpMetric],5)+(pct?'%':' µs')+'</strong></div><div class="track"><div style="background:'+cmpColor(i)+';width:'+(top===0?0:r[cmpMetric]/top*100)+'%"></div></div></div>').join('')+'</div>'+
      '<div class="takeaway">'+message+'</div>';
    document.querySelectorAll('[data-metric]').forEach(b=>b.onclick=()=>{cmpMetric=b.dataset.metric;ranking();document.querySelector('[data-metric][aria-pressed=true]').focus({preventScroll:true});});
  }
  function matrix(){
    const errors=cmpView==='errors';
    $('case-table').innerHTML='<div class="cardtop"><h2>'+(study?'Held-out grids':'Results by size')+'</h2>'+toggles('Table values',[['errors','Signed errors'],['forecasts','Predictions']],cmpView,'values')+'</div>'+
      '<div class="scroll score"><table><thead><tr><th>'+(study?'Grid (blocks)':'Input size')+'</th><th>Measured</th>'+names.map((n,i)=>'<th>'+forecastLabel(n,i)+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map((r,j)=>{
        const aes=names.map(n=>Math.abs(r.f[n]-r.t)),min=Math.min(...aes),highlight=names.length>1&&aes.filter(v=>v===min).length===1;
        return '<tr><td><button class="picksize" aria-label="Inspect '+label.toLowerCase()+' '+esc(r.x)+'" data-sizeindex="'+j+'">'+num(r.x)+'</button></td><td class="strong">'+precise(r.t)+'</td>'+
         names.map((n,i)=>'<td><span class="'+(highlight&&aes[i]===min?'lowerr':'')+'">'+(errors?signed(r.f[n]-r.t):precise(r.f[n]))+'</span></td>').join('')+'</tr>';
      }).join('')+'</tbody></table></div>'+
      '<div class="pager"><span>Select a '+label.toLowerCase()+' to inspect it. '+(errors?'Error = forecast − measured median.':'Predictions and measurements use the same units.')+'</span><span>Times in µs</span></div>';
    document.querySelectorAll('[data-sizeindex]').forEach((b,i)=>b.closest('tr').onclick=()=>choose(rows[i].x));
    document.querySelectorAll('[data-values]').forEach(b=>b.onclick=()=>{cmpView=b.dataset.values;matrix();choose(cmpSize);document.querySelector('[data-values][aria-pressed=true]').focus({preventScroll:true});});
  }
  $('forecast').innerHTML='<div class="split forecast-split"><section class="card pad" id="ranking" aria-live="polite"></section>'+
    '<section class="card pad focuscard"><div class="cardtop"><h2>'+label+' detail</h2>'+select('case-size',rows.map(r=>[r.x,label+' '+num(r.x)]),cmpSize,'Inspect '+label.toLowerCase())+'</div><div id="focus-row" aria-live="polite"></div></section></div>'+
    (study?'<div class="caveat">'+ico('info',17)+'<span>'+(cap2?'Rank uses extra timing traces from calibration. These errors describe one A100 kernel and five grid sizes.':'All three methods use one shared baseline here. Select two blocks per SM to compare the models.')+'</span></div>':'')+
    '<section class="card tablecard" id="case-table"></section>'+
    (study?'<div class="readout"><div id="rank-note"></div><div><b>Where the numbers come from</b><p>Predictions were fixed before testing. Each measured value is the median of 32 uninstrumented rounds. Four sizes were chosen near the upper calibration point of 432 blocks.</p>'+btn('methodnote','Experiment details','info','plain')+'</div></div>':'');
  on('case-size',e=>choose(Number(e.target.value)),'change');
  on('methodnote',studyMethods);
  ranking();matrix();choose(cmpSize);
}
function studyGuide(){
  modal('Explore the A100 replay','<p class="first">This is a recorded experiment on an NVIDIA A100. You can explore it without a GPU.</p>'+
    '<h3>Start with two blocks per SM</h3><p>Compare the three bars. MAE gives the average distance between the forecast and the measured latency in microseconds. MAPE expresses that distance as a percentage of the measured latency.</p>'+
    '<h3>Show grid 424</h3><p>Choose 424 under Grid detail. Switch the table between Predictions and Signed errors. Check which forecast came closest to the measured median. Select another grid to see whether the result holds.</p>'+
    '<h3>Try the control</h3><p>Switch to three blocks per streaming multiprocessor (SM). The forecasts match because the experiment uses the same baseline for all three methods in this condition.</p>'+
    '<h3>Bring your own measurements</h3><p>Use Import data to load a CSV or paste a table. Include a size, a measured latency and forecast columns such as <code>pred_linear_us</code> and <code>pred_rank_us</code>. Visit Model lab to compare them. Your imports stay in your browser.</p>',
    btn('studydata','Data guide','guide')+btn('example424','Show grid 424','target','primary'),true);
  on('studydata',guide);
  on('example424',()=>{variant=A100Study.rows[0].v;cmpMetric='mae';cmpView='errors';cmpSize=424;closeModal();if(tab!=='models'){simState.grid=424;simState.cap=2;go('models')}else visitStudy();$('case-size').focus({preventScroll:true});});
}
function studyMethods(){
  modal('Experiment details','<h3>What ran</h3><p>A fixed-stride read loop ran for 192 iterations with 256 threads per block on one A100 PCIe 40 GB GPU with 108 streaming multiprocessors. Reserving 64 or 48 KiB of shared memory per block limited residency to two or three blocks per SM, respectively.</p>'+
    '<h3>What each forecast knew</h3><p>Sixteen calibration rounds used grids of 332 and 432 blocks. Linear interpolates the median times at those two endpoints. Quadratic adjusts that line using the change in the latency gap between residency limits.</p>'+
    '<p>At two blocks per SM, completion rank also uses instrumented calibration launches at 432 blocks. It uses the order of initial block finishes as a proxy for when a slot becomes free. The model adds the deviation from a straight line through the endpoint completion times to the linear prediction.</p>'+
    '<h3>How the simulator fills gaps</h3><p>At the five test grids, all three predictions come directly from the experiment. Between grids, Linear follows the same line. At two blocks per SM, Quadratic adds K × (x² − x), where x = (grid − 332) / 100 and K ≈ 18.432 µs. Completion rank interpolates between adjacent rank forecasts because the calibration traces are omitted. The animation uses a separate slot illustration with evenly spaced initial finishes and equal refill durations. Its time axis is relative.</p><h3>What the test establishes</h3><p>All forecasts were fixed before the test. Each uninstrumented event averaged five kernel launches. Each grid contributes one median over 32 rounds, with all five grids weighted equally. The separate diagnostic grid of 382 blocks is excluded.</p>'+
    '<p>Four of the five test sizes were intentionally close to 432. This comparison measures interpolation accuracy in that range. It cannot establish a scheduling rule or predict performance on a different GPU.</p>',
    btn('walk2','How to use','guide')+btn('cancel','Done','','primary'),true);
  on('walk2',studyGuide);
}
function studyExport(){
  modal('Export A100 replay','<p class="first">The CSV has 10 rows covering five grid sizes at each of two residency limits. Each row contains a measured median and three predictions in µs.</p>'+
    '<p>Use Import data to reopen it as your own project. The replay includes only aggregate results. Individual launches and device identifiers are omitted.</p>'+figureOption(),
    btn('cancel','Cancel')+btn('study-csv','Download CSV','file','primary'));
  on('save-figure',saveFigure);
  on('study-csv',()=>{
    const csv=KS.csv(A100Study.rows,false,true);
    download('KernelScope-A100-models.csv',csv);closeModal();
  });
}

