'use strict';
// Each sample is a single observation in microseconds. A run is a set of
// repeats at a matched (device, kernel, variant, workload) key.
const KS = (() => {
  const maxRows=20000;
  const median=values=>{
    if(!values.length)return null;
    let a=values.slice().sort((x,y)=>x-y),n=a.length;
    return (a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2;
  };
  const mean=a=>a.length?a.reduce((p,c)=>p+c,0)/a.length:null;
  const uniq=xs=>[...new Set(xs)];
  function examples(){
    // All numbers are fabricated to demonstrate the interface.
    function demo(id,name,kernels,variants,xs,times) {
      const rows=[];
      ['GPU A','GPU B'].forEach((d,g)=>kernels.forEach((k,b)=>variants.forEach((v,z)=>xs.forEach((x,i)=>{
        let t=times[z][i]*(g?1.15+z*.14:1)*(b?1.35+i*.08:1);
        let p=t*(1+Math.cos(i*4+z*7+g*3)*.065+.012);
        for(let r=-2;r<=2;r++){
          rows.push({d,k,v,x,t:+(t*(1+r*(.009+.007*Math.sin(i+z+r*2)))).toFixed(3),p:+p.toFixed(3)});
        }
      }))));
      return {id,name,rows,demo:true};
    }
    return [demo('gemm','GEMM tile sweep',['BF16 GEMM','FP32 GEMM'],['Untiled','Tile 64×64','Tile 128×128'],
     [128,256,384,512,640,768,896,1024],
     [[20.4,31.8,47.2,76.3,99.1,128.6,169.3,195.8],
      [16.4,24.2,36.8,52.2,67.3,89.4,115.6,137.1],
      [21.3,27.9,35.7,44.8,54.6,71.4,87.2,105.4]]),
     demo('attention','Attention sweep',['Decode','Prefill'],['1 split','4 splits','8 splits'],
      [512,1024,1536,2048,2560,3072,3584,4096],
      [[24,37,59,86,97,114,138,162],[19,26,41,65,72,84,103,119],[34,43,53,62,70,81,87,104]])];
  }
  const key=r=>JSON.stringify([r.d,r.k,r.v,r.x]);
  function runs(rows){
    const bins=new Map();
    for(const row of rows){
      const q=key(row);
      if(!bins.has(q))bins.set(q,{d:row.d,k:row.k,v:row.v,x:row.x,ts:[],ps:new Set(),fs:new Map()});
      const b=bins.get(q); b.ts.push(row.t);if(row.p!=null)b.ps.add(row.p);
      for(const [name,y] of Object.entries(row.f||{})){
        if(y==null){if(!b.fs.has(name))b.fs.set(name,null); continue;}
        if(b.fs.get(name)!=null&&b.fs.get(name)!==y)throw Error('Different '+name+' predictions for '+b.v+' at size '+b.x+'. Use one prediction per model and run.');
        b.fs.set(name,y);
      }
    }
    return Array.from(bins.values(),b=>{
      if(b.ps.size>1)throw Error('Different predictions for '+b.v+' at size '+b.x+'. Use one prediction per run, or give each model a distinct variant.');
      const t=median(b.ts),avg=mean(b.ts),n=b.ts.length;
      const cv=n===1?null:Math.sqrt(b.ts.reduce((s,x)=>s+(x-avg)**2,0)/(n-1))/avg*100;
      return {d:b.d,k:b.k,v:b.v,x:b.x,t,p:b.ps.size?[...b.ps][0]:null,f:Object.fromEntries(b.fs),n,cv,min:Math.min(...b.ts),max:Math.max(...b.ts)};
    });
  }
  function match(data,baseline){
    const ref=new Map(data.filter(r=>r.v===baseline).map(r=>[JSON.stringify([r.d,r.k,r.x]),r.t]));
    return data.map(r=>{let x=ref.get(JSON.stringify([r.d,r.k,r.x]));return {...r,ratio:x===undefined?null:x/r.t}});
  }
  function estimate(list,x){
    let left=null,right=null;
    for(let r of list){
      if(r.x<x&&(!left||r.x>left.x))left=r;
      if(r.x>x&&(!right||r.x<right.x))right=r;
    }
    if(!left||!right)return null;
    return {value:left.t+(right.t-left.t)*((x-left.x)/(right.x-left.x)),left,right};
  }
  function scores(data,kind){
    let by=new Map();
    for(const r of data){if(!by.has(r.v))by.set(r.v,[]);by.get(r.v).push(r);}
    let out=[];
    for(const list of by.values()){
      list.sort((a,b)=>a.x-b.x);
      list.forEach((r,i)=>{
        let y=r.p;
        if(kind==='holdout'){
          if(!i||i===list.length-1)return;
          y=estimate([list[i-1],list[i+1]],r.x).value;
        }
        if(y!=null)out.push({...r,y,err:y-r.t,ae:Math.abs(y-r.t),ape:100*Math.abs(y-r.t)/r.t});
      });
    }
    return out;
  }
  // Score every candidate on the same set of complete sizes. Call on one
  // device, kernel and variant at a time. Larger repeat sets get no extra weight.
  function comparison(list){
    const names=uniq(list.flatMap(r=>Object.keys(r.f||{})));
    const rows=list.filter(r=>names.every(n=>Number.isFinite(r.f?.[n]))).sort((a,b)=>a.x-b.x);
    const scores=names.map(name=>({
      name,
      mae:mean(rows.map(r=>Math.abs(r.f[name]-r.t))),
      mape:mean(rows.map(r=>100*Math.abs(r.f[name]-r.t)/r.t))
    }));
    return {names,rows,scores};
  }
  function parse(text){
    text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    if(text.length>3000000)throw Error('This file exceeds 3 MB. Split the sweep into smaller projects.');
    const first=text.split('\n',1)[0],sep=first.includes('\t')?'\t':first.includes(';')&&!first.includes(',')?';':',';
    const out=[];let row=[],cell='',quoted=false,done=false;
    for(let i=0;i<=text.length;i++){
      let c=i===text.length?'\n':text[i];
      if(quoted){
        if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;done=true;}}
        else cell+=c;
      }else if(c===sep||c==='\n'){
        row.push(cell.trim());cell='';done=false;
        if(row.length>100)throw Error('Files can contain up to 100 columns.');
        if(c==='\n'){
          if(row.some(v=>v!==''))out.push(row);
          if(out.length>maxRows+1)throw Error('Use up to 20,000 samples per project.');
          row=[];
        }
      }else if(c==='"'&&!cell.trim()&&!done){quoted=true;cell='';}
      else if(done&&!/\s/.test(c))throw Error('Unexpected text after a closing quote near row '+(out.length+1)+'.');
      else cell+=c;
      if(cell.length>8192)throw Error('One field is longer than 8,192 characters.');
    }
    if(quoted)throw Error('Check for an unclosed quote in your file.');
    const h=out.shift();
    if(!h||!out.length)throw Error('Add column names and at least one measurement.');
    if(h.some(v=>!v||v.length>120)||new Set(h.map(v=>v.toLowerCase())).size!==h.length)throw Error('Use unique column names up to 120 characters.');
    const bad=out.findIndex(r=>r.length!==h.length);
    if(bad!==-1)throw Error('Row '+(bad+2)+' has '+out[bad].length+' fields. Expected '+h.length+'.');
    return {h,rows:out};
  }
  function mapping(h){
    const names=h.map(x=>x.toLowerCase().trim().replace(/[µμ]/g,'u').replace(/[^a-z0-9]+/g,'_').replace(/_+$/,''));
    const find=list=>list.map(n=>names.indexOf(n)).find(i=>i>=0)??-1;
    const t=find(['latency_us','time_us','plain_us','duration_us','median_us','measured_us','event_us','runtime_us','elapsed_us','median_plain_us','latency_ms','time_ms','duration_ms','latency_ns','time_ns','duration_ns','latency','time','duration','us','ms','ns','latency_s','time_s']);
    const p=find(['predicted_us','prediction_us','pred_us','predicted','prediction','predicted_latency_us','predicted_ms','predicted_ns','predicted_s']);
    const unit=i=>((names[i]||'').match(/(?:^|_)(ns|ms|us|s)$/)||[])[1]||'us';
    const forecasts=h.map((v,i)=>{
      const m=v.match(/^pred_(.{1,56})_(us|µs|μs|ms|ns|s)$/i);
      return m&&{i,name:m[1].replace(/_/g,' ').trim(),unit:unit(i)};
    }).filter(Boolean);
    return {t,p,forecasts,d:find(['gpu','device','gpu_name','architecture','hardware']),k:find(['kernel','kernel_name','op','operation','operator']),
      v:find(['variant','implementation','config','configuration','method','algorithm','run','run_id','cap','mode']),
      x:find(['size','input_size','workload','grid','grid_size','blocks','batch_size','n','m','length','tokens','seq_len','block_count']),u:unit(t),pu:p<0?unit(t):unit(p),extra:[]};
  }
  function normalize(table,m) {
    if(m.t<0)throw Error('Select the column containing measured latency.');
    const forecasts=m.forecasts||[];
    if(forecasts.length>12)throw Error('Compare up to 12 model columns at once.');
    if(forecasts.some(f=>!f.name)||uniq(forecasts.map(f=>f.name.toLowerCase())).length!==forecasts.length)throw Error('Give each forecast a unique model name in its header.');
    const ids=[m.t,m.p,m.v,m.x,m.k,m.d,...m.extra,...forecasts.map(f=>f.i)].filter(k=>k>=0);
    if(uniq(ids).length!==ids.length)throw Error('Assign each column only once.');
    const units={ns:.001,us:1,ms:1e3,s:1e6};
    const rows=table.rows.map((raw,i)=>{
      const val=(j,fallback)=>{if(j<0)return fallback;const s=raw[j];if(!s||s.length>160||/[\u0000-\u001f]/.test(s))throw Error('Check '+table.h[j]+' in row '+(i+2)+'. Expected a short label.');return s;};
      const num=(j,mul,zero)=>{
        const s=raw[j],a=Number(s)*mul;
        if(!/^\+?(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?$/.test(s)||!Number.isFinite(a)||a>1e18||a<(zero?0:1e-12))throw Error('Check '+table.h[j]+' in row '+(i+2)+'. Enter a '+(zero?'non-negative':'positive')+' number without units.');
        return a;
      };
      let v=val(m.v,m.extra.length?'':'Run 1');
      if(m.extra.length)v=[v,...m.extra.map(j=>table.h[j]+'='+val(j))].filter(Boolean).join(' / ');
      if(v.length>160)throw Error('Use shorter variant labels or fewer group columns.');
      const f=Object.fromEntries(forecasts.map(z=>[z.name,raw[z.i]===''?null:num(z.i,units[z.unit],false)]));
      return {...(forecasts.length?{f}:{}),d:val(m.d,'Device 1'),k:val(m.k,'Kernel 1'),v,x:m.x<0?1:num(m.x,1,true),t:num(m.t,units[m.u],false),p:m.p<0||raw[m.p]===''?null:num(m.p,units[m.pu],false)};
    });
    return rows;
  }
  function csv(rows,summary=false,medians=false){
    const safe=x=>{let s=String(x??'');if(typeof x==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    const labels=uniq(rows.flatMap(r=>Object.keys(r.f||{})));
    let fields=medians?'gpu,kernel,variant,size,median_us':summary?'gpu,kernel,variant,size,median_us,predicted_us,samples,min_us,max_us,cv_percent,speedup':'gpu,kernel,variant,size,latency_us,predicted_us';
    if(labels.length)fields+=','+labels.map(n=>safe('pred_'+n.replace(/ /g,'_')+'_us')).join(',');
    return [fields,...rows.map(r=>[r.d,r.k,r.v,r.x,r.t,...(medians?[]:[r.p]),...(summary?[r.n,r.min,r.max,r.cv,r.ratio]:[]),...labels.map(n=>Object.hasOwn(r.f||{},n)?r.f[n]:null)].map(safe).join(','))].join('\r\n')+'\r\n';
  }
  return {maxRows,median,mean,uniq,examples,runs,match,estimate,scores,comparison,parse,mapping,normalize,csv};
})();
if(typeof module!=='undefined')module.exports=KS;
