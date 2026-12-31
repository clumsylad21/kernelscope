'use strict';

// Work offline. Use the same forecast values and selected series as the UI.
function figureOption() {
  if(tab==='simulator')return '<h3>Current scenario</h3><p>Save all three predictions, your budget and the measured median when available.</p>'+btn('save-figure','Save figure (.png)','save');
  if(tab==='overview'&&document.querySelector('#plot svg'))return '<h3>Current plot</h3><p>Save the visible series with their labels and units.</p>'+btn('save-figure','Save plot (.svg)','save');
  return '';
}

function saveFigure(){
  if(tab==='overview')return savePlot();
  const {grid,cap,model,budget} = simState;
  const {observed,forecasts} = Scenario.evaluate(simState);
  const measured = observed !== null;
  const rows = Object.entries(Scenario.models).map(([key,name],i)=>({name,value:forecasts[name],color:cmpColor(i),selected:key===model}));
  if(measured) rows.push({name:'Measured median',value:observed,color:'#17223b'});

  const canvas=document.createElement('canvas');
  canvas.width=1920;
  canvas.height=1080;
  const ctx=canvas.getContext('2d');
  if(!ctx)return toast('Your browser could not create a figure. Try the CSV export.');
  ctx.scale(2,2);
  const ink='#19233a',muted='#54627b',purple='#5342c4';
  function text(s,x,y,size=16,color=ink,weight=400,align='left'){
    ctx.font=`${weight} ${size}px Arial, sans-serif`;
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.fillText(s,x,y);
  }
  function line(x1,y1,x2,y2,color,width=1){
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  ctx.fillStyle='white';ctx.fillRect(0,0,960,540);
  text('KernelScope',42,44,19,purple,700);
  text(measured?'A100   /   Measured grid':'A100   /   Unmeasured grid',918,44,16,muted,600,'right');
  text(`${grid} blocks at a limit of ${cap} blocks per SM`,42,92,33,ink,700);
  text(`Fixed-stride read   ·   192 iterations   ·   108 SMs   ·   Median latency budget ${num(budget)} µs`,42,124,18,muted);
  const times=rows.map(r=>r.value);
  const pad=Math.max(0.5,(Math.max(...times)-Math.min(...times))*0.1);
  const lo=Math.floor((Math.min(...times)-pad)*10)/10,hi=Math.ceil((Math.max(...times)+pad)*10)/10;
  const x=v=>240+(v-lo)/(hi-lo)*396;
  text('MODEL',43,176,13,muted,700);
  text('LATENCY',790,176,13,muted,700,'right');
  text('BUDGET',916,176,13,muted,700,'right');
  rows.forEach(({name,value,color,selected},i)=>{
    const y=214+54*i;
    if(selected){ctx.fillStyle='#f3f1ff';ctx.fillRect(30,y-26,900,50);}
    text(name,43,y+6,18,selected?purple:ink,selected?700:500);
    line(240,y,636,y,'#dbe1ee',3);
    if(measured)line(x(observed),y-12,x(observed),y+12,ink,1.5);
    if(budget>=lo&&budget<=hi){
      ctx.setLineDash([4,3]);line(x(budget),y-15,x(budget),y+15,'#cc6e19',2);ctx.setLineDash([]);
    }
    ctx.beginPath();ctx.arc(x(value),y,7,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
    text(precise(value)+' µs',790,y+6,18,ink,600,'right');
    text(value<=budget?'Fits':'Over',916,y+6,17,value<=budget?'#007768':'#a34015',700,'right');
  });
  const axis=214+54*(rows.length-1)+39;
  text(num(lo)+' µs',240,axis,14,muted);text(num(hi)+' µs',636,axis,14,muted,400,'right');
  line(42,443,918,443,'#dbe1ee');
  text(measured?'Measured median of 32 uninstrumented rounds. Predictions were fixed before the test.':
    cap===2?'No measurement. Completion rank is interpolated between the nearest tested grids.':'No measurement. All three models use the same linear estimate at this limit.',42,476,16,muted);
  text(`Selected model · ${Scenario.models[model]}`,42,506,15,purple,600);
  text(budget<lo?'Budget below plotted range':budget>hi?'Budget above plotted range':'Dashed line · Budget',918,506,15,muted,400,'right');
  canvas.toBlob(blob=>{
    if(!blob)return toast('The figure could not be saved. Try the CSV export.');
    download(`KernelScope-A100-${grid}-${cap}perSM.png`,blob,'image/png');
    closeModal();
  },'image/png');
}

function savePlot(){
  const svg=document.querySelector('#plot svg')?.cloneNode(true);
  if(!svg)return;
  svg.querySelector('#cursor')?.remove();
  svg.querySelectorAll('circle').forEach(node=>node.setAttribute('r','4'));
  const axis=svg.querySelector('.ax');
  axis.setAttribute('fill','#54627b');
  axis.setAttribute('font-size','12');
  const {width,height}=svg.viewBox.baseVal;
  const w=Math.max(780,width+76),left=(w-width)/2;
  const names=series.vs.slice(0,10).filter(v=>!hidden.has(v)&&series.flat.some(r=>r.v===v&&(curve==='latency'||r.ratio!=null)));
  const label=curve==='latency'?'Median latency (µs)':'Speedup (×)';
  const origin=series.p.measured?'A100 · measured medians':series.p.demo?'Synthetic example':'Imported measurements';
  const clean=s=>esc(s.replace(/[\u0000-\u001f]/g,' '));
  const shorten=s=>clean(s.length>68?s.slice(0,65)+'…':s);
  const h=height+202+names.length*23;
  const content=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, sans-serif" fill="#19233a">
    <rect width="100%" height="100%" fill="white"/>
    <text x="38" y="36" font-weight="bold" fill="#5342c4">KernelScope</text>
    <text x="${w-38}" y="36" text-anchor="end" fill="#54627b">${origin}</text>
    <text x="38" y="70" font-size="24" font-weight="bold">${label}</text>
    <text x="38" y="97" font-size="15">${shorten(device+' · '+kernel)}</text>
    ${curve==='latency'?'':`<text x="38" y="118" font-size="14">Baseline · ${shorten(baseline)}</text>`}
    <g transform="translate(${left} 125)">${svg.innerHTML}</g>
    <text x="${w/2}" y="${height+145}" text-anchor="middle">${series.p.measured?'Grid size (blocks)':'Input size'}</text>
    ${names.map((v,i)=>`<g transform="translate(44 ${height+176+i*23})"><circle r="5" fill="${color(v)}"/><text x="14" y="5" font-size="15"><title>${clean(v)}</title>${shorten(v)}</text></g>`).join('')}
  </svg>`;
  download(`KernelScope-${curve}.svg`,content,'image/svg+xml;charset=utf-8');
  closeModal();
}
