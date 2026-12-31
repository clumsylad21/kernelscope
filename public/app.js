'use strict';
const $=id=>document.getElementById(id), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 simulate:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9 M6 6a2 2 0 1 1 4 0a2 2 0 1 1-4 0M14 12a2 2 0 1 1 4 0a2 2 0 1 1-4 0M8 18a2 2 0 1 1 4 0a2 2 0 1 1-4 0',
 link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1',
 play:'M6 4l13 8-13 8Z',pause:'M8 5v14m8-14v14',
 restart:'M3 11a9 9 0 1 1 2.4 7.2M3 5v6h6',
 next:'M4 12h16m-6-6 6 6-6 6',
 overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 runs:'M3 5h18v14H3z M3 10h18 M3 14.5h18 M10 10v9',
 model:'M3 4v16h18 M6 15l4-5 4 3 7-9 M6 7h.01 M12 16h.01 M18 12h.01',
 guide:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 folder:'M3 5h7l2 2h9v12H3z',
 plus:'M5 12h14 M12 5v14',close:'M6 6l12 12M18 6 6 18',menu:'M3 5h18 M3 12h18 M3 19h18',
 chip:'M5 5h14v14H5z M9 9h6v6H9z M9 2v3 M15 2v3 M9 19v3 M15 19v3 M2 9h3 M2 15h3 M19 9h3 M19 15h3',
 code:'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
 database:'M4 6a8 3 0 1 0 16 0a8 3 0 1 0-16 0 M4 6v12a8 3 0 0 0 16 0V6 M4 12a8 3 0 0 0 16 0',
 layers:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
 file:'M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8 M8 17h5',
 save:'M4 3h13l4 4v14H3V3z M7 3v6h9V3 M7 21v-8h10v8',
 more:'M5 12a.7.7 0 1 0 1.4 0a.7.7 0 1 0-1.4 0M11.3 12a.7.7 0 1 0 1.4 0a.7.7 0 1 0-1.4 0M17.6 12a.7.7 0 1 0 1.4 0a.7.7 0 1 0-1.4 0',
 flask:'M9 3h6 M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3 M8 14h8',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 target:'M12 3a9 9 0 1 0 .001 0M12 7a5 5 0 1 0 .001 0M12 11v2',
 filter:'M4 8h6m4 0h6M4 16h10m4 0h2 M10 6h4v4h-4zM14 14h4v4h-4z',
 search:'M10 3a7 7 0 1 0 .01 0 M15 15l6 6',
 tick:'M4 12l5 5L20 6',
 settings:'M4 21h16M5 16l1-4L16 2l4 4-10 10-5 1z M14 4l4 4',
 info:'M12 3a9 9 0 1 0 .001 0 M12 11v5 M12 7.5v.5',
 box:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10',
 speed:'M4 18a10 10 0 1 1 16 0H4z M12 15l5-6 M12 6v1 M5 12h1',
};
const ico=(i,n=18)=>'<svg class="ic" aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>';
const btn=(id,label,icon='',cls='')=>'<button type="button" id="'+id+'" class="'+cls+'">'+(icon?ico(icon,17):'')+esc(label)+'</button>';
const opt=(v,s,on)=>'<option value="'+esc(v)+'"'+(on?' selected':'')+'>'+esc(s)+'</option>';
function select(id,list,current,title,cls=''){
  return '<select id="'+id+'" class="'+cls+'" aria-label="'+esc(title)+'">'+list.map(x=>Array.isArray(x)?opt(x[0],x[1],x[0]===current):opt(x,x,x===current)).join('')+'</select>';
}
function on(id,fn,evt='click'){let node=$(id);if(node)node.addEventListener(evt,fn);}
const display=(x,digits=2)=>x==null?'—':Math.abs(x)>=1e9||x!==0&&Math.abs(x)<10**(-digits)?x.toExponential(2):x.toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits});
const num=x=>Number(x).toLocaleString('en-US',{maximumSignificantDigits:12});
const ratio=x=>x==null?'—':display(x)+'×';
const time=x=>x==null?'—':display(x)+' µs';
const palette=['#5944e5','#088a83','#e07531','#3476dc','#c34484','#76684a','#88a21f','#057196','#9c52b0','#394552'];
const demos=[A100Study,...KS.examples()], storageKey='kernelscope-local-workspace-1';
let custom=[],saveOK=true,active='a100',tab='overview',device,kernel,baseline,at,series,curve='latency',page=0,term='',sort='size',model,variant,probe,hidden=new Set(),toastTime;
try{
  let s=JSON.parse(localStorage.getItem(storageKey)||'{}');
  if(Array.isArray(s.custom))custom=s.custom.filter(p=>p?.rows?.length>0&&typeof p.name==='string');
  if(custom.some(x=>x.id===s.active)||['gemm','attention','a100'].includes(s.active))active=s.active;
}catch{saveOK=false;}
function persist(){
  try{localStorage.setItem(storageKey,JSON.stringify({custom,active}));saveOK=true;}
  catch{saveOK=false;}
}
function toast(message){clearTimeout(toastTime);$('toast').textContent=message;$('toast').hidden=false;toastTime=setTimeout(()=>$('toast').hidden=true,4800);}
function project(){return [...demos,...custom].find(p=>p.id===active)||demos[1];}
function reset(){simState={...Scenario.defaults};cmpSize=undefined;cmpMetric='mae';cmpView='errors';device=kernel=baseline=at=model=variant=probe=undefined;term='';sort='size';page=0;hidden.clear();curve='latency';}
function context(){
  const p=project(),devices=KS.uniq(p.rows.map(r=>r.d));
  if(!devices.includes(device))device=devices[0];
  const dr=p.rows.filter(r=>r.d===device),kernels=KS.uniq(dr.map(r=>r.k));
  if(!kernels.includes(kernel))kernel=kernels[0];
  const source=dr.filter(r=>r.k===kernel),flat=KS.runs(source),vs=KS.uniq(flat.map(r=>r.v)),xs=KS.uniq(flat.map(r=>r.x)).sort((a,b)=>a-b);
  if(!vs.includes(baseline))baseline=vs.find(v=>/^baseline$/i.test(v))||vs[0];
  if(!vs.includes(variant))variant=vs[0];
  if(!xs.includes(at))at=xs.at(-1);
  if(p.measured)flat.forEach(r=>{r.n=p.rounds;r.min=r.max=null;});
  if(!model)model=flat.some(r=>Object.keys(r.f).length)?'multi':flat.some(r=>r.p!=null)?'supplied':'holdout';
  series={p,devices,kernels,source,vs,xs,flat:KS.match(flat,baseline),colors:new Map(vs.map((v,i)=>[v,palette[i%palette.length]]))};
}
function color(v){return series.colors.get(v);}
const dot=(v,extra='')=>'<span class="dot '+extra+'" style="--dot:'+color(v)+'"></span>';
const tag=(v)=>'<span class="variant" title="'+esc(v)+'">'+dot(v)+'<span>'+esc(v)+'</span></span>';
const tabs={simulator:['Simulator','simulate'],overview:['Overview','overview'],runs:['Runs','runs'],models:['Model lab','model']};
function nav(){
  const projectList=items=>items.map(p=>'<button class="nav project '+(active===p.id?'current':'')+'" data-proj="'+esc(p.id)+'" title="'+esc(p.name)+'">'+ico(p.measured?'chip':p.demo?'flask':'folder',17)+'<span>'+esc(p.name)+'</span></button>').join('');
  $('sidebar').innerHTML='<div class="brand"><img src="logo.svg" alt="">KernelScope<button class="icononly narrow" id="closemenu" aria-label="Close menu">'+ico('close')+'</button></div>'+
    '<nav><div class="navlabel">Workspace</div>'+Object.entries(tabs).filter(([id])=>id!=='simulator'||active==='a100').map(([k,[t,i]])=>'<button class="nav '+(k===tab?'chosen':'')+'" data-tab="'+k+'" '+(k===tab?'aria-current="page"':'')+'>'+ico(i)+t+'</button>').join('')+
    '<div class="divider"></div><div class="navlabel">My projects'+(custom.length?'<button id="new" class="icononly" title="New project" aria-label="New project">'+ico('plus',16)+'</button>':'')+'</div>'+projectList(custom)+
    (!custom.length?'<button class="nav add" id="navnew">'+ico('plus',16)+'New project</button>':'')+
    '<div class="navlabel samples">Measured study</div>'+projectList([A100Study])+'<div class="navlabel samples">Synthetic demos</div>'+projectList(demos.slice(1))+'</nav>'+
    '<div class="sideend"><button id="guide" class="nav">'+ico('guide')+'Data guide</button><div class="local">'+ico(saveOK?'lock':'info',16)+'<div><strong>'+(saveOK?'Browser storage':'Session only')+'</strong><span>'+(saveOK?'Data stays on this device':'Export before closing')+'</span></div></div></div>';
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
  document.querySelectorAll('[data-proj]').forEach(b=>b.onclick=()=>switchProject(b.dataset.proj));
  on('new',()=>importDialog(false));on('navnew',()=>importDialog(false));on('guide',guide);on('closemenu',closeNav);
  $('header').innerHTML='<div class="crumb"><button id="menu" class="icononly narrow" aria-label="Open navigation">'+ico('menu',21)+'</button>'+'<img src="logo.svg" class="mobilelogo" alt=""><span class="mobname">KernelScope</span>'+ico('folder',17)+'<span class="ellipsis">'+esc(project().name)+'</span><span class="slash">/</span><strong>'+tabs[tab][0]+'</strong></div><div class="row tools">'+btn('export','Export','save')+btn('import','Import data','plus','primary')+'</div>';
  on('menu',()=>{document.body.classList.add('open');$('veil').hidden=false;$('closemenu').focus()});
  on('export',project().measured?studyExport:exportDialog);on('import',()=>importDialog(!project().demo));
}
function closeNav(){document.body.classList.remove('open');$('veil').hidden=true;}
on('veil',closeNav);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav()});
function go(id){closeNav();
  if(tab==='simulator'&&active==='a100'&&id!=='simulator'){
    variant=simState.cap+' blocks / SM';
    at=cmpSize=Scenario.grids.includes(simState.grid)?simState.grid:Scenario.nearest(simState.grid);
  }
  if(id==='simulator' && tab==='models' && active==='a100' && Scenario.isGrid(cmpSize)){
    simState.grid=cmpSize;simState.cap=parseInt(variant,10);
  }
  tab=id;
  const nextHash=active==='a100'?(tab==='simulator'?Scenario.hash(simState):'#a100/'+tab):'';
  if(location.hash!==nextHash)history.replaceState(null,'',location.pathname+location.search+nextHash);
  page=0;term='';render();window.scrollTo(0,0);}
function switchProject(id){
  active=id;persist();reset();go(id==='a100'?'simulator':'overview');
}
function restoreView(){
  const link=location.hash.match(/^#a100(?:\/(overview|models|runs|simulator))?(?:\?.*)?$/);
  if(link||active==='a100'){
    if($('modal').open)closeModal();
    reset();active='a100';tab=link?.[1]||'simulator';
    simState=Scenario.parse(location.hash);
    variant=simState.cap+' blocks / SM';
    if(Scenario.grids.includes(simState.grid))cmpSize=simState.grid;
  }
  render();
}
window.addEventListener('hashchange',restoreView);
function render(){
  stopSimulation();context();nav();
  if(tab==='simulator'){visitSimulator();return;}
  const {p,devices,kernels,source,flat,vs}=series;
  if(p.measured&&tab==='models'){visitStudy();return;}
  const filter=(id,icon,t,opts,v)=>'<label class="control">'+ico(icon,16)+'<span>'+t+'</span>'+select(id,opts,v,t)+'</label>';
  $('main').innerHTML='<div class="heading"><div class="title"><h1>'+esc(tab==='overview'?p.name:tab==='models'?'Model lab':'Runs')+'</h1>'+(p.measured?realBadge():p.demo?'<span class="badge">'+ico('flask',14)+'Synthetic demo</span>':'<button class="icononly" aria-label="Project settings" title="Project settings" id="settings">'+ico('settings')+'</button>')+'</div>'+
     '<p>'+(p.measured?'NVIDIA A100 · Fixed-stride reads · 32 rounds per grid and residency limit':tab==='models'?'Test a latency estimate against measurements from the same GPU and kernel.':tab==='runs'?'Inspect repeated timings and compare variants at matching input sizes.':num(flat.length)+' runs <i>·</i> '+num(vs.length)+' variant'+(vs.length===1?'':'s')+' <i>·</i> '+num(source.length)+' timing sample'+(source.length===1?'':'s'))+'</p></div>'+
     (!saveOK?'<p class="warning">Browser storage is unavailable or full. Export this project before closing the tab.</p>':'')+
     '<section class="controls">'+(p.measured?btn('see-models','Compare predictions','model','primary'):filter('gpu','chip','Device',devices,device)+filter('kernel','code','Kernel',kernels,kernel))+
     (tab!=='models'?filter('baseline','target','Baseline',vs,baseline):filter('series','layers','Variant',vs,variant))+'</section><div id="view"></div>';
  on('settings',settings);on('see-models',()=>go('models'));
  for(const id of ['gpu','kernel','baseline','series'])on(id,e=>{
    if(id==='gpu'||id==='kernel'){
      if(id==='gpu'){device=e.target.value;kernel=undefined;}else kernel=e.target.value;
      baseline=at=model=variant=probe=undefined;hidden.clear();term='';
    }else if(id==='baseline')baseline=e.target.value;
    else{variant=e.target.value;probe=cmpSize=model=undefined;}
    page=0;render();
  },'change');
  if(tab==='overview')overview();else if(tab==='runs')tableView(false);else models();
}
function overview(){
  const {vs}=series;
  $('view').innerHTML='<div class="split"><section class="card plot"><div class="cardtop"><h2>Performance by size</h2><div class="switch" aria-label="Chart metric">'+['latency','speedup'].map(c=>'<button data-curve="'+c+'" aria-pressed="'+(c===curve)+'">'+(c==='latency'?'Latency':'Speedup')+'</button>').join('')+'</div></div>'+
  '<div class="legend">'+vs.slice(0,10).map((v,i)=>'<button data-line="'+i+'" aria-pressed="'+!hidden.has(v)+'" title="Toggle '+esc(v)+'">'+dot(v,'swatch')+'<span>'+esc(v)+'</span></button>').join('')+(vs.length>10?'<small>Showing the first 10 variants. All variants appear in Runs.</small>':'')+'</div>'+
  '<div class="chart" id="plot" role="group" aria-label="Choose an input size to compare variants"></div><div class="axislabel">'+(series.p.measured?'Grid size (blocks)':'Input size')+'</div></section><section id="comparison" class="card comparison"></section></div><div id="table"></div>';
  for(const b of document.querySelectorAll('[data-curve]'))b.onclick=()=>{curve=b.dataset.curve;overview()};
  for(const b of document.querySelectorAll('[data-line]'))b.onclick=()=>{
    let v=vs[Number(b.dataset.line)];
    if(hidden.has(v))hidden.delete(v);else if(vs.slice(0,10).filter(k=>!hidden.has(k)).length>1)hidden.add(v);else return toast('Keep at least one variant visible.');
    b.setAttribute('aria-pressed',String(!hidden.has(v)));chart();
  };
  compare();tableView(true);chart();
  if(series.p.demo)mountInsights(series.p.id,$('view'));
}
function compare(){
  const {flat,xs}=series,rows=flat.filter(r=>r.x===at).sort((a,b)=>a.t-b.t),best=rows[0],ref=rows.find(r=>r.v===baseline),max=Math.max(...rows.map(r=>r.t));
  const headline=ref&&rows.length>1&&best.t<ref.t?ratio(best.ratio):time(best.t);
  const desc=!ref?'No matching baseline':rows.length===1?'Single variant':best.t===ref.t?'Baseline is fastest':'speedup vs '+esc(baseline);
  $('comparison').innerHTML='<div class="cardtop"><h2>At a glance</h2>'+select('size',xs.map(x=>[x,'Size '+num(x)]),at,'Compare at input size')+'</div>'+
   '<div class="highlight"><div class="result">'+headline+'</div><div class="resulttext">'+desc+'</div></div><div class="bars">'+
   rows.map(r=>'<div class="bar"><div>'+tag(r.v)+'<strong>'+time(r.t)+'</strong></div><div class="track"><div style="background:'+color(r.v)+';width:'+r.t/max*100+'%"></div></div></div>').join('')+'</div>'+
   '<div class="conclusion">'+ico('speed',16)+'<span>'+(rows.length===1?'Median of '+num(best.n)+' sample'+(best.n===1?'':'s'):rows[1].t===best.t?'Multiple variants tied for fastest.':'Fastest <b>'+esc(best.v)+'</b>')+'</span></div>';
  on('size',e=>{at=+e.target.value;compare();chart();$('size').focus()},'change');
}
function chart(){
  const el=$('plot');if(!el||!el.clientWidth)return;
  const {vs,xs,flat}=series,lines=vs.slice(0,10).filter(v=>!hidden.has(v));
  let points=flat.filter(r=>lines.includes(r.v)&&(curve==='latency'||r.ratio!=null));
  if(!points.length){el.onpointermove=el.onpointerleave=el.onclick=null;el.innerHTML='<p class="empty">No matching baseline for these variants. Choose a different baseline or switch to latency.</p>';return;}
  const val=r=>curve==='latency'?r.t:r.ratio;
  const w=el.clientWidth,h=el.clientHeight,top=17,bottom=h-35,right=w-23;
  const peak=Math.max(...points.map(val)),pow=10**Math.floor(Math.log10(peak/4)),step=[1,1.5,2,2.5,3,4,5,6,8,10].map(i=>i*pow).find(k=>k>=peak/4)??10*pow;
  const format=v=>v===0?'0':v>=1e5||v<.01?v.toExponential(1):num(+v.toPrecision(4));
  const left=Math.min(80,Math.max(38,Math.max(...[0,1,2,3,4].map(n=>format(n*step).length))*7.3+15));
  const X=x=>xs.length===1?(left+right)/2:left+(x-xs[0])/(xs.at(-1)-xs[0])*(right-left);
  const Y=t=>bottom-t/(step*4)*(bottom-top);
  let s='<svg width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" aria-hidden="true"><g class="ax">';
  for(let j=0;j<5;j++){
    let y=Y(j*step);
    s+='<line x1="'+left+'" y1="'+y+'" x2="'+right+'" y2="'+y+'" stroke="#e2e5ed" '+(j?'stroke-dasharray="4 4"':'')+'/><text x="'+(left-12)+'" y="'+(y+4)+'" text-anchor="end">'+format(j*step)+'</text>';
  }
  let prev=-Infinity;
  xs.forEach((x,i)=>{
    const px=X(x),label=format(x),gap=label.length*3.7;
    if((px-prev-gap>12&&(i===xs.length-1||px+gap<right-30))||i===xs.length-1){
      s+='<text x="'+Math.min(w-gap-2,px)+'" y="'+(bottom+24)+'" text-anchor="middle">'+label+'</text>';prev=px+gap;
    }
  });
  s+='</g><line id="cursor" x1="'+X(at)+'" x2="'+X(at)+'" y1="'+top+'" y2="'+bottom+'" stroke="#9392ae" stroke-dasharray="4 4"/>';
  for(let v of lines){
    const a=points.filter(r=>r.v===v).sort((a,b)=>a.x-b.x),c=color(v);
    const d=a.map((r,i)=>(i?'L':'M')+X(r.x)+' '+Y(val(r))).join(' ');
    if(a.length>1)s+='<path d="'+d+'" stroke="'+c+'" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.7"/>';
    for(let r of a)if(a.length<90||r.x===at)s+='<circle cx="'+X(r.x)+'" cy="'+Y(val(r))+'" r="'+(r.x===at?5.7:4)+'" fill="'+c+'" stroke="white" stroke-width="1.8"/>';
  }
  el.innerHTML='<div class="ytitle">'+(curve==='latency'?'Median latency (µs)':'Speedup (×)')+'</div>'+s+'</svg><div id="tooltip" class="tooltip" hidden></div>';
  const nearest=ev=>{let px=ev.clientX-el.getBoundingClientRect().left;return xs.reduce((a,b)=>Math.abs(X(b)-px)<Math.abs(X(a)-px)?b:a)};
  el.onpointermove=ev=>{
    if(ev.pointerType==='touch')return;
    const x=nearest(ev),tip=$('tooltip'),a=points.filter(r=>r.x===x);
    tip.innerHTML='<b>Size '+num(x)+'</b>'+a.map(r=>'<div>'+tag(r.v)+'<b>'+(curve==='latency'?time(r.t):ratio(r.ratio))+'</b></div>').join('');
    tip.hidden=false;tip.style.left=Math.min(w-tip.offsetWidth,Math.max(0,X(x)+(X(x)>w*.55?-tip.offsetWidth-12:12)))+'px';
    for(let k of ['x1','x2'])$('cursor').setAttribute(k,X(x));
  };
  el.onpointerleave=()=>{if(!$('tooltip'))return;$('tooltip').hidden=true;for(let k of ['x1','x2'])$('cursor').setAttribute(k,X(at));};
  el.onclick=e=>{at=nearest(e);compare();chart();};
}
let resizing;window.addEventListener('resize',()=>{clearTimeout(resizing);resizing=setTimeout(chart,70)});

function tableView(short){
  const box=short?$('table'):$('view');
  box.innerHTML='<section class="card tablecard"><div class="cardtop"><div class="row"><h2>'+(short?'Run summary':'All runs')+'</h2><span class="count" id="runcount"></span></div><div class="row">'+
    (short?btn('allruns','View all runs','','plain'):'<label class="search">'+ico('search',16)+'<input type="search" id="search" placeholder="Find size or variant" aria-label="Search sizes and variants"></label>'+select('sort',[['size','Largest size'],['latency','Lowest latency'],['speed','Highest speedup'],['cv','Highest variability']],sort,'Sort runs'))+'</div></div><div id="grid"></div></section>';
  on('allruns',()=>go('runs'));
  if(!short){$('search').value=term;on('search',e=>{term=e.target.value;page=0;grid(false)},'input');on('sort',e=>{sort=e.target.value;page=0;grid(false)},'change');}
  grid(short);
}
function grid(short){
  const {flat}=series,filter=short?'':term.toLowerCase().trim();
  const rows=flat.filter(r=>(r.v+' '+r.x).toLowerCase().includes(filter)).sort((a,b)=>{
    if(!short&&sort==='latency')return a.t-b.t;
    if(!short&&sort==='speed')return (b.ratio??-1)-(a.ratio??-1);
    if(!short&&sort==='cv')return (b.cv??-1)-(a.cv??-1);
    return b.x-a.x||a.t-b.t;
  });
  const limit=short?6:15,off=short?0:page*limit;
  $('runcount').textContent=num(rows.length);
  const cells=rows.slice(off,off+limit).map((r,i)=>'<tr><td><button class="detail" data-index="'+i+'">'+tag(r.v)+'</button></td><td>'+num(r.x)+'</td><td>'+num(r.n)+'</td><td class="strong">'+time(r.t)+'</td><td>'+(r.cv==null?'—':display(r.cv)+'%')+'</td><td>'+(r.v===baseline?'<span class="base">Baseline</span>':'<span class="'+(r.ratio==null?'':r.ratio>1?'gain':r.ratio<1?'loss':'')+'">'+ratio(r.ratio)+'</span>')+'</td></tr>').join('');
  $('grid').innerHTML='<div class="scroll"><table><thead><tr><th>Variant</th><th>'+(series.p.measured?'Grid (blocks)':'Input size')+'</th><th>'+(series.p.measured?'Rounds':'Samples')+'</th><th>Median latency</th><th title="Sample standard deviation divided by mean latency">CV</th><th>Speedup</th></tr></thead><tbody>'+cells+'</tbody></table></div>'+
    (!rows.length?'<p class="empty">No matching runs. Try a different input size or variant.</p>':'')+
    (rows.length>limit?'<div class="pager"><span>Showing '+(off+1)+'–'+Math.min(off+limit,rows.length)+' of '+num(rows.length)+'</span><div class="row">'+(short?'<span>Click a variant for details</span>':btn('prev','Previous')+btn('next','Next'))+'</div></div>':'');
  if($('prev')){$('prev').disabled=page===0;$('next').disabled=off+limit>=rows.length;}
  on('prev',()=>{page--;grid(false)});on('next',()=>{page++;grid(false)});on('showall',()=>go('runs'));
  document.querySelectorAll('[data-index]').forEach(el=>el.onclick=()=>details(rows[off+Number(el.dataset.index)]));
}
function details(r){
  if(series.p.measured){
    modal('Grid '+num(r.x)+' · '+esc(r.v),'<p class="first">Fixed-stride read kernel · 32 uninstrumented rounds</p><dl>'+
      [['Measured median',r.t],...Object.entries(r.f)].map(([label,val])=>'<div><dt>'+esc(label)+'</dt><dd>'+precise(val)+' µs</dd></div>').join('')+'</dl><p>Only aggregate times are included in this replay. Raw samples and their variability are omitted.</p>',
      btn('focusgrid','Compare forecasts','model','primary'));
    on('focusgrid',()=>{cmpSize=r.x;variant=r.v;closeModal();go('models')});return;
  }
  const samples=series.source.filter(x=>x.v===r.v&&x.x===r.x).map(x=>x.t);
  modal('Run details','<h3>'+tag(r.v)+'</h3><p>'+[device,kernel,'Size '+num(r.x)].map(esc).join(' · ')+'</p><dl>'+
    [['Median latency',time(r.t)],['Sample range',time(r.min)+' – '+time(r.max)],['Coefficient of variation',r.cv==null?'Need two samples':display(r.cv)+'%'],['Speedup vs '+baseline,ratio(r.ratio)],...(r.p!=null?[['Imported prediction',time(r.p)]]:[]),...Object.entries(r.f).map(([n,v])=>[n+' prediction',time(v)])].map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><h3>Timing samples (µs)</h3><pre>'+samples.map(num).join('   ')+'</pre>',
    btn('inspect','Compare this size','overview','primary'));
  on('inspect',()=>{at=r.x;closeModal();go('overview')});
}
function models(){
  let list=series.flat.filter(r=>r.v===variant).sort((a,b)=>a.x-b.x);
  const multi=list.some(r=>Object.keys(r.f||{}).length);
  if(multi&&model==='multi'){showForecasts(list);return;}
  if(model==='multi')model=list.some(r=>r.p!=null)?'supplied':'holdout';
  const rows=KS.scores(list,model);
  const metric=(label,value)=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>';
  const description=model==='supplied'?'Each supplied prediction is compared with the measured median at the same input size. Rows without predictions are excluded.':'Each interior size is hidden in turn. A line between the two neighboring measurements predicts its latency. Endpoints are excluded.';
  if(probe===undefined)probe=list.length>=3?list[Math.floor(list.length/2)].x:list.length===2?(list[0].x+list[1].x)/2:list[0].x;
  $('view').innerHTML='<section class="card pad"><div class="cardtop"><h2>Prediction check</h2>'+select('method',[...(multi?[['multi','Compare forecasts']]:[]),['supplied','Imported predictions'],['holdout','Leave one size out']],model,'Evaluation method')+'</div><p>'+description+'</p>'+
    (rows.length?'<div class="metrics">'+metric('Scored sizes',num(rows.length))+metric('Mean absolute error',time(KS.mean(rows.map(r=>r.ae))))+metric('Mean absolute % error',display(KS.mean(rows.map(r=>r.ape)))+'%')+'</div>':
    '<p class="empty">'+(model==='supplied'?'No predictions for this variant. Import a predicted_us column or switch to “Leave one size out”.':'Include at least three distinct sizes for this variant to run this check.')+'</p>')+'</section>'+
    '<section class="card pad"><div class="cardtop"><h2>Estimate latency</h2><span class="badge quiet">Linear interpolation</span></div>'+
    (list.length<2?'<p>Import a second size to estimate a point between measurements.</p>':'<p>Try a size between '+num(list[0].x)+' and '+num(list.at(-1).x)+'. The estimate uses the closest measurement on each side, skipping the target itself.</p><div class="row probe"><label>Input size <input type="number" step="any" id="probe" value="'+probe+'" min="0"></label><div id="estimate" aria-live="polite"></div></div>')+'</section>'+
    (rows.length?'<section class="card tablecard"><div class="cardtop"><h2>Errors by size</h2></div><div class="scroll score"><table><thead><tr><th>Size</th><th>Measured</th><th>Predicted</th><th>Signed error</th><th>Absolute error %</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+num(r.x)+'</td><td>'+time(r.t)+'</td><td>'+time(r.y)+'</td><td>'+(r.err>0?'+':'')+time(r.err)+'</td><td>'+display(r.ape)+'%</td></tr>').join('')+'</tbody></table></div></section>':'')+
    '<p class="footnote">Estimates apply to this series only. A close fit alone cannot establish the cause of a performance change.</p>';
  function compute(){
    probe=$('probe').valueAsNumber;
    let e=KS.estimate(list,probe),actual=list.find(r=>r.x===probe);
    $('estimate').innerHTML=e?'<strong>'+time(e.value)+'</strong><span>Neighbors '+num(e.left.x)+' and '+num(e.right.x)+(actual?' · Measured '+time(actual.t):'')+'</span>':'Choose an interior size. Extrapolation is disabled.';
  }
  if($('probe')){compute();on('probe',compute,'input');}
  on('method',e=>{model=e.target.value;models()},'change');
}
function modal(title,body,actions='',wide=false){
  closeNav();let m=$('modal');m.className=wide?'wide':'';
  m.innerHTML='<header><h2 id="dialogtitle">'+esc(title)+'</h2><button class="icononly" aria-label="Close" id="dismiss">'+ico('close',20)+'</button></header><div class="body">'+body+'</div>'+(actions?'<footer>'+actions+'</footer>':'');
  if(!m.open)m.showModal();on('dismiss',closeModal);on('cancel',closeModal);m.scrollTop=0;
}
function closeModal(){$('modal').close();}
const template='gpu,kernel,variant,size,latency_us,predicted_us\nGPU A,GEMM,Baseline,128,21.6,21.9\nGPU A,GEMM,Baseline,128,21.2,21.9\nGPU A,GEMM,Tiled,128,19.8,19.7\nGPU A,GEMM,Baseline,256,38.2,39.0\nGPU A,GEMM,Tiled,256,30.4,30.2\nGPU A,GEMM,Baseline,384,62.4,63.1\nGPU A,GEMM,Tiled,384,48.1,47.7\n';
function download(filename,text,type='text/csv;charset=utf-8'){
  const href=URL.createObjectURL(text instanceof Blob?text:new Blob([text],{type}));
  const a=document.createElement('a');a.href=href;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),2000);
}
function guide(){
  modal('Data guide','<h3>Start with one row per timing</h3><p>Measure a kernel outside KernelScope. Import a CSV or paste a spreadsheet with column names. You can map your own headers and choose ns, µs, ms or seconds.</p><pre>'+esc(template.trim())+'</pre>'+
    '<details class="recipe"><summary>Log timings from Python</summary><p>Call this helper after each timed launch. Pass the measured latency in microseconds. The file is ready to import.</p><pre>import csv\nfrom pathlib import Path\n\ndef log_run(gpu, kernel, variant, size, latency_us, predicted_us=None):\n    path = Path("runs.csv")\n    with path.open("a", newline="", encoding="utf-8") as f:\n        writer = csv.writer(f)\n        if f.tell() == 0:\n            writer.writerow(["gpu", "kernel", "variant", "size",\n                             "latency_us", "predicted_us"])\n        writer.writerow([gpu, kernel, variant, size,\n                         latency_us, predicted_us])</pre>'+btn('copy-python','Copy Python helper','code')+'</details><h3>Choose what changes</h3><p>Only latency is required. Use a numeric size for the horizontal axis and a variant for each implementation. Keep other dimensions fixed or add them to the variant. Unmapped fields are left out.</p>'+
    '<p>Samples with the same GPU, kernel, variant and size form one run. If size is missing it defaults to 1. For trial history, include the trial or date in the variant. Use one optional prediction per run.</p>'+
    '<h3>Compare several models</h3><p>Add a column per model with a name and unit, such as <code>pred_linear_us</code> and <code>pred_rank_us</code>. The import preview detects these columns automatically. Model lab scores only the sizes where every selected model has a forecast.</p><p>For a worked example, choose A100 model replay in the sidebar. Select grid 424, then open Model scores to compare signed errors and predictions. The replay uses real measurements. GEMM and attention use illustrative data.</p>'+
    '<h3>Read the results</h3><p>Speedup is the baseline median divided by the variant median for a matching GPU, kernel and size. A dash indicates a missing comparison. CV measures variability as the sample standard deviation divided by the mean.</p>'+
    '<p>Click a size on the chart to select it. In Runs, select a variant to see its individual samples. Use Model lab to evaluate predictions or estimate latency between measured sizes.</p>'+
    '<h3>Keep or share a project</h3><p>Projects stay in this browser and can be lost if site data is cleared. Export project samples and send the CSV to a teammate to reopen the same data. Review the CSV before sharing. Spreadsheet formula prefixes in labels are escaped for safety.</p>',
    btn('tmpl','CSV template','file')+btn('trydata','Import data','plus','primary'),true);
  on('copy-python',async()=>{
    const pre=document.querySelector('.recipe pre');
    try{
      await navigator.clipboard.writeText(pre.textContent);
      if($('copy-python'))$('copy-python').textContent='Copied';
    }catch{
      const range=document.createRange();
      range.selectNodeContents(pre);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      $('copy-python').textContent='Selected · use Copy';
    }
  });
  on('tmpl',()=>download('kernelscope-template.csv',template));on('trydata',()=>importDialog(false));
}
function exportDialog(){
  const p=project(),slug=p.name.replace(/[^a-zA-Z0-9]+/g,'-').slice(0,70)||'project';
  modal('Export data','<h3>'+esc(p.name)+'</h3><p>Project samples include all '+num(p.rows.length)+' mapped rows across GPUs and kernels. A teammate can import this CSV into a new project.</p>'+btn('exportall','Project samples (.csv)','file')+
    '<h3>Current comparison</h3><p>Export '+num(series.flat.length)+' runs for '+esc(device)+' · '+esc(kernel)+' with speedups relative to '+esc(baseline)+'. This summary uses all sizes and variants in the selection.</p>'+btn('exportsummary','Run summary (.csv)','runs')+
    figureOption()+'<p class="muted">'+(p.demo?'This project contains synthetic example data.':'Review device and run labels before sharing.')+'</p>');
  on('save-figure',saveFigure);
  on('exportall',()=>{download(slug+'-samples.csv',KS.csv(p.rows));closeModal()});
  on('exportsummary',()=>{download(slug+'-summary.csv',KS.csv(series.flat,true));closeModal()});
}
function settings(){
  const p=project();if(p.demo)return;
  modal('Project settings','<label class="field">Project name<input id="rename" maxlength="64" value="'+esc(p.name)+'"></label><p id="err" role="alert"></p>',btn('remove','Delete project','','danger')+btn('renamego','Save changes','','primary'));
  on('renamego',()=>{const n=$('rename').value.trim();if(!n||[...demos,...custom].some(q=>q!==p&&q.name.toLowerCase()===n.toLowerCase())){$('err').textContent='Enter a unique project name.';return;}p.name=n;persist();closeModal();render()});
  on('remove',()=>{modal('Delete project?','<p>Remove '+esc(p.name)+' and its '+num(p.rows.length)+' measurements from this browser? This cannot be undone.</p>',btn('cancel','Cancel')+btn('confirm','Delete project','','danger'));on('confirm',()=>{custom=custom.filter(q=>q!==p);closeModal();switchProject(custom[0]?.id||'gemm')});});
}

function importDialog(append=false,state={}){
  const p=project(),own=!p.demo;
  modal('Import data','<p class="first">Drop in your benchmark timings or paste a table. Your data stays in this browser.</p>'+
    (own?'<label class="field">Destination'+select('destination',[['own','Add samples to '+p.name],['new','New project']],append?'own':'new','Destination')+'</label>':'')+
    '<label class="field" id="namefield">Project name<input id="projectname" value="'+esc(state.name||'')+'" maxlength="64" placeholder="e.g. Flash attention sweep"></label>'+
    '<div class="zone" id="zone">'+ico('file',25)+'<div><strong id="picked">Drop a CSV or TSV file here</strong><small>Up to 3 MB or 20,000 samples</small></div>'+btn('browse','Choose file')+'<input id="file" hidden type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"></div>'+
    '<label class="field">Or paste rows with headers<textarea id="paste" spellcheck="false" rows="4" placeholder="gpu,kernel,variant,size,latency_us&#10;GPU A,GEMM,Baseline,128,21.6">'+esc(state.text||'')+'</textarea></label>'+
    '<div class="row importlinks">'+btn('sample','Use sample rows','','plain')+btn('template','Download template','','plain')+'</div><div id="err" role="alert"></div>',
    btn('cancel','Cancel')+btn('review','Preview columns','','primary'),true);
  function mode(){$('namefield').hidden=append;}
  mode();on('destination',e=>{append=e.target.value==='own';mode()},'change');
  let reading=false;
  async function load(file){
    if(!file||reading)return;
    if(file.size>3000000){$('err').textContent='File is larger than 3 MB.';return;}
    reading=true;$('review').disabled=true;
    try{
      const text=await file.text();if(!$('paste'))return;
      $('paste').value=text;$('picked').textContent=file.name;$('err').textContent='';
      if(!$('projectname').value)$('projectname').value=file.name.replace(/\.(csv|tsv|txt)$/i,'').slice(0,64);
    }catch{if($('err'))$('err').textContent='Could not read that file. Try pasting the text instead.';}
    finally{reading=false;if($('review'))$('review').disabled=false;}
  }
  on('browse',()=>$('file').click());on('file',e=>load(e.target.files[0]),'change');
  on('zone',e=>{e.preventDefault();$('zone').classList.add('over')},'dragover');on('zone',()=>$('zone').classList.remove('over'),'dragleave');
  on('zone',e=>{e.preventDefault();$('zone').classList.remove('over');load(e.dataTransfer.files[0])},'drop');
  on('template',()=>download('kernelscope-template.csv',template));
  on('sample',()=>{$('paste').value=template;$('picked').textContent='Using sample rows';if(!$('projectname').value)$('projectname').value='Example sweep';$('err').textContent='';});
  on('review',()=>{
    try{
      let text=$('paste').value,name=append?p.name:$('projectname').value.trim();
      const table=KS.parse(text);
      if(!name){let i=1;while(custom.some(q=>q.name==='Project '+i))i++;name='Project '+i;}
      if(!append&&[...demos,...custom].some(q=>q.name.toLowerCase()===name.toLowerCase()))throw Error('This name is in use. Pick another project name.');
      mapDialog(table,{name,text},append);
    }catch(e){$('err').textContent=e.message;}
  });
}
function mapDialog(table,state,append){
  const m=KS.mapping(table.h),names={t:'Latency *',p:'Prediction',d:'GPU',k:'Kernel',v:'Variant',x:'Input size'};
  const detected=m.forecasts.slice();
  const units=[['ns','ns'],['us','µs'],['ms','ms'],['s','s']];
  const sel=(k,i)=>'<label class="field">'+names[k]+'<div class="row">'+select('col'+k,[[-1,i===0?'Choose a column':'None'],...table.h.map((x,j)=>[j,x])],m[k],names[k])+(k==='t'||k==='p'?select('unit'+k,units,k==='t'?m.u:m.pu,names[k]+' unit','unit'):'')+'</div></label>';
  modal('Preview columns','<p class="first">'+(append?'Add to ':'Create ' )+'<b>'+esc(state.name)+'</b>. Match the columns and verify the time units. Only mapped columns are kept.</p>'+
    '<div class="mapping">'+Object.keys(names).map(sel).join('')+'</div>'+
    (detected.length?'<div class="autofields"><strong>Model forecasts</strong><div>'+detected.map((f,i)=>'<label><input type="checkbox" checked value="'+i+'">'+esc(f.name)+' ('+esc(f.unit==='us'?'µs':f.unit)+')</label>').join('')+'</div></div>':'')+
    '<details><summary>Group variants by additional columns</summary><div class="checks">'+table.h.map((v,i)=>'<label><input type="checkbox" value="'+i+'">'+esc(v)+'</label>').join('')+'</div></details>'+
    '<div id="preview"></div><div id="err" role="alert"></div>',
    btn('edit','Back')+btn('commit',append?'Add samples':'Create project','','primary'),true);
  let incoming,merged;
  function update(){
    $('commit').disabled=true;$('preview').innerHTML='';$('err').textContent='';
    try{
      Object.keys(names).forEach(k=>m[k]=+$('col'+k).value);
      m.u=$('unitt').value;m.pu=$('unitp').value;
      m.extra=Array.from(document.querySelectorAll('.checks input:checked'),e=>+e.value);
      m.forecasts=Array.from(document.querySelectorAll('.autofields input:checked'),e=>detected[+e.value]);
      incoming=KS.normalize(table,m);
      merged=append?[...project().rows,...incoming]:incoming;
      if(merged.length>KS.maxRows)throw Error('This would exceed 20,000 samples. Create a separate project.');
      const total=KS.runs(merged),added=KS.runs(incoming),n=added.length;
      const cols=m.x<0||m.v<0&&!m.extra.length;
      $('preview').innerHTML='<div class="note">'+ico('tick',16)+'<span>'+num(incoming.length)+' incoming samples · '+num(n)+' grouped run'+(n===1?'':'s')+(append?' · '+num(total.length)+' runs after merge':'')+'</span></div>'+
       (cols||n<incoming.length?'<small>Rows with the same GPU, kernel, variant and size are pooled as repeats. '+(m.x<0?'All sizes default to 1. ':'')+'Check that each setup has a distinct variant.</small>':'')+
       '<div class="scroll"><table><thead><tr><th>GPU</th><th>Kernel</th><th>Variant</th><th>Size</th><th>Latency (µs)</th></tr></thead><tbody>'+incoming.slice(0,3).map(r=>'<tr>'+[r.d,r.k,r.v,num(r.x),num(r.t)].map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
      $('commit').disabled=false;
    }catch(e){$('err').textContent=e.message;}
  }
  document.querySelectorAll('.mapping select,.checks input,.autofields input').forEach(el=>el.onchange=update);update();
  on('edit',()=>importDialog(append,state));
  on('commit',()=>{
    if(append)project().rows=merged;
    else{active='local-'+Date.now()+'-'+Math.floor(Math.random()*1000000);custom.unshift({id:active,name:state.name,rows:merged});}
    persist();reset();device=incoming[0].d;kernel=incoming[0].k;closeModal();go(m.forecasts.length?'models':'overview');
    toast(num(incoming.length)+' samples imported'+(saveOK?'':' for this session only'));
  });
}
document.querySelector('.skip').onclick=event=>{event.preventDefault();$('main').focus();};
restoreView();
