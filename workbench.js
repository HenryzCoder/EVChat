(function(){
'use strict';
const $ = id => document.getElementById(id);
const eng=window.EVEngine;
const paths={
  arrow:'M4 12h15m-6-6 6 6-6 6',
  sliders:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm5 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  filter:'M3 4h18v2l-7 8v5l-4 2v-7L3 6z',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 2.85q-1 .4-1 1.65M12 17v.2',
  upload:'M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  download:'M12 3v13m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  book:'M12 5Q6 2 2 4v15q4-2 10 1 6-3 10-1V4q-4-2-10 1v15',
  next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',
  bar:'M3 3v17h18M7 6h12M7 11h8M7 16h4',
  table:'M3 4h18v16H3zM3 9h18M3 14h18M9 9v11',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  close:'M6 6l12 12M6 18 18 6',
  info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 11v5m0-9v.5',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 .8 6',
  layers:'m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
  pulse:'M2 13h4l4-10 4 18 4-12 2 4h2',
  link:'m9 15 6-6m-4-2 3-3a4.9 4.9 0 0 1 7 7l-3 3M6 10l-3 3a4.9 4.9 0 0 0 7 7l3-3',
  network:'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 18h8M6 15l5-7m2 0 5 7'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const option=(key,text)=>'<option value="'+esc(key)+'">'+esc(text)+'</option>';
const count=x=>x.toLocaleString('en-US');
const lineages={'Neural and glial cells':'神经与胶质细胞','Epithelial cells':'上皮细胞','Fibroblast, stromal and muscle':'成纤维、基质与肌细胞','Endothelial cells':'内皮细胞','Myeloid cells':'髓系细胞','T and NK cells':'T 与 NK 细胞','B and plasma cells':'B 细胞与浆细胞','Other':'其他细胞'};
const tissues={lung:'肺',heart:'心脏',brain:'脑',liver:'肝脏',kidney:'肾脏',blood:'血液','bone marrow':'骨髓','lymph node':'淋巴结',spleen:'脾脏','adipose tissue':'脂肪组织','adrenal gland':'肾上腺',breast:'乳腺','central nervous system':'中枢神经系统',colon:'结肠',esophagus:'食管','large intestine':'大肠',nose:'鼻',omentum:'网膜',ovary:'卵巢',pancreas:'胰腺',pleura:'胸膜','prostate gland':'前列腺','respiratory system':'呼吸系统','skin of body':'皮肤','small intestine':'小肠','spinal cord':'脊髓',stomach:'胃','urinary bladder':'膀胱',uterus:'子宫',vasculature:'脉管系统'};
function modal(title,body,foot='',wide=false){
  const dlg=$('dialog');
  $('dialogTitle').textContent=title;
  $('body').innerHTML=body;
  $('actions').innerHTML=foot;
  dlg.classList.toggle('wide',wide);
  if (!dlg.open) dlg.showModal();
  $('body').scrollTop=0;
}
function close(){ $('dialog').close(); }
function download(name,content,type){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

const demo=['APP','HSPG2','COL4A2','LAMA5','GDF15','LAMC1'];
const pageSize=7;
const state={model:'EVChat',items:new Map(),demo:false,batch:null,result:null,shown:[],page:0,
    tissue:'',lineage:'',keyword:'',label:''};
const isV3=()=>state.model==='targeting_V3';
let ref,v3;
const isMissing=s=>/^(?:|NA|N\/A|NaN|#N\/A|ND|N\.D\.|null|-)$/i.test(s);
const num=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i;
const show=v=>Number.isFinite(v)?v.toFixed(isV3()?4:3):'—';
const normalize=s=>s.normalize('NFKC').replaceAll('−','-').replace(/\s/g,'').toLowerCase();
const human=gene=>gene.trim().normalize('NFKC').toUpperCase();
const ok=(condition,message)=>{if(!condition)throw Error(message);};
const quoted=x=>'「'+String(x).slice(0,42)+'」';
function warn(message=''){
  $('inputError').hidden=!message;
  $('inputError').textContent=message;
}
function status(message) {
  $('context').replaceChildren();
  $('list').innerHTML='<div class="empty">'+icon('bar')+esc(message)+'</div>';
  $('footer').hidden=$('activeFilter').hidden=true;
  $('save').disabled=$('filter').disabled=true;
}
function clearResult(){
  state.result=null;state.shown=[];state.page=0;warn();
  status('输入候选蛋白后，点击“生成排名”。');
}
function clearFilters(){state.tissue=state.lineage=state.keyword='';state.page=0;}
function manual(){
  state.demo=false;state.label='自填样本';state.batch=null;$('samples').hidden=true;
}
function put(items,rawGene,rawValue,allowMissing=false){
  const gene=human(rawGene);
  ok(gene.length<=64 && /^[A-Z0-9][A-Z0-9._/-]*$/.test(gene) && /[A-Z]/.test(gene),'请检查基因符号'+quoted(gene)+'，例如 APP 或 HSPG2。');
  const s=rawValue===undefined?null:String(rawValue).trim();
  let v=null;
  if(s!==null) {
    if (allowMissing && isMissing(s)) v='';
    else {
      ok(num.test(s) && Number.isFinite(+s) && +s>=0, gene+' 的丰度需为非负数。');
      v=+s;
    }
  }
  // A missing measurement is kept distinct from an unweighted list entry.
  if(!items.has(gene)) items.set(gene,v);
  else {
    const old=items.get(gene);
    if(typeof v==='number')items.set(gene,typeof old==='number'?Math.max(v,old):v);
    else if(old===null && v==='')items.set(gene,v);
  }
}
function parseDraft(text,items=new Map()){
  const lines=text.normalize('NFKC').replace(/、/g,',').trim().split(/[\r\n;]+/);
  for(const raw of lines){
    const line=raw.trim().replace(/[,\s]+$/,'');
    if(!line)continue;
    if (/^(?:gene[_ ]?symbol|gene|基因符号)(?:[,\t ]+(?:abundance|丰度|intensity|value))?$/i.test(line))continue;
    const fields=line.replace(/\s*[:=]\s*/g,':').split(/[\s,]+/).filter(Boolean);
    for(let i=0;i<fields.length;i++){
      const pair=fields[i].split(':');
      ok(pair.length<=2,'请按“蛋白名称 丰度”的格式输入。');
      if(pair.length===1 && i+1<fields.length && (num.test(fields[i+1])||fields[i+1].toUpperCase()==='NA'))pair.push(fields[++i]);
      put(items,pair[0],pair[1],true);
    }
  }
  ok(items.size<=60000,'一次最多输入 60,000 个不同的基因符号。');
  return items;
}
function current(){
  return parseDraft($('proteins').value,new Map(state.items));
}
function chips(){
  const entries=[...state.items],limit=30;
  const covered=state.result?.covered;
  $('chips').innerHTML=entries.slice(0,limit).map(([gene,v],i)=>{
    const muted=covered&&!covered.has(gene);
    const title=v===''?'丰度缺失':v===0?'丰度为零':muted?'未匹配到该模型的配体':gene;
    return '<span title="'+esc(title)+'" class="chip'+(muted?' unmatched':'')+'">'+esc(gene)+(v===null?'':'<span>'+(v===''?'NA':esc(v))+'</span>')+
      '<button aria-label="删除 '+esc(gene)+'" data-remove="'+i+'">'+icon('close')+'</button></span>';
  }).join('')+(entries.length>limit?'<button class="more" id="more">查看全部 '+count(entries.length)+' 项</button>':'');
  $('proteins').placeholder=entries.length?(state.demo?'输入新名单会替换示例':'继续输入，用逗号或换行分隔'):'输入人类基因符号，如 APP, HSPG2';
  $('example').textContent=state.demo?'示例名单':'填入示例';
  $('example').disabled=state.demo;
  $('clear').disabled=!entries.length&&!$('proteins').value;
  $('weights').innerHTML=icon('sliders')+(entries.some(([,v])=>v!==null)?'编辑丰度':'填写丰度');
}
function synced(items){
  state.items=items;
  $('proteins').value='';$('proteins').style.height='';
  chips();
}
function ingest(items){
  const isEqual=[...items.values()].every(v=>v===null);
  ok(items.size,'请先输入 EV 的候选蛋白。');
  ok(isEqual || ![...items.values()].includes(null),'只给部分蛋白填写了丰度。请在“编辑丰度”中补齐，或改用全部等权。');
  const detected=[...items].filter(([,v])=>v===null||v>0).map(([k])=>k);
  ok(detected.length,'没有正丰度蛋白，请检查表格或输入值。');
  if(isV3()){
    const sample=V3Engine.score(detected,v3);
    return {rows:sample.rows,covered:new Set(sample.matched),isEqual,detected,hash:v3.d.hash};
  }
  const table={headers:['gene_symbol',state.label],rows:[...items].map(([g,v])=>[g,v===null?'1':String(v)])};
  const sample=eng.score(table,0,1,ref);
  const covered=new Set(ref.ligands.filter((g,i)=>sample.coverage[i]>0).flatMap(g=>g.split('+')));
  return {sample,covered,isEqual,detected,hash:ref.hash};
}
function example(){
  manual();state.label='示例名单';state.demo=true;state.result=null;
  clearFilters();synced(new Map(demo.map(g=>[g,null])));run();
}
function run(scroll=false){
  const draft=$('proteins').value.trim();
  try{
    const items=current();
    if(draft)manual();
    state.result=null;
    synced(items);
    warn();
    state.result=ingest(items);
    if(!state.result.covered.size)throw Error('未找到可用于评分的蛋白。');
    chips();update();
    if(scroll&&window.matchMedia('(max-width:760px)').matches)$('panel').scrollIntoView({block:'start'});
  }catch(error){
    clearResult();chips();warn(error.message);
    status('请检查输入或更换模型后重试。');
  }
}
function update(){
  const s=state.result;
  s.full=isV3()?s.rows:eng.ranked(s.sample,ref,state.tissue,0);
  const q=state.keyword.split(/[,，、;；]/).map(normalize).filter(Boolean);
  state.shown=s.full.filter(r=>(!q.length||q.some(k=>normalize(r.cn).includes(k)||normalize(r.name).includes(k)))&&
    (!state.lineage||state.lineage===r.lineage));
  state.page=0;
  render();
}
function render(){
  const {full,covered,isEqual,detected}=state.result;
  const start=pageSize*state.page,n=state.shown.length;
  const rows=state.shown.slice(start,start+pageSize);
  const filterLabels=[tissues[state.tissue],lineages[state.lineage],state.keyword].filter(Boolean);
  const scope=state.tissue?tissues[state.tissue]:'全图谱';
  const method=isEqual?'探索性排序 · 等权':isV3()?'按检出排序':'按丰度排序';
  const cls=state.demo?'示例 · ':'';
  $('context').innerHTML='<span>'+cls+method+'</span>'+esc(state.model)+' · '+full.length+' 类'+
    '<button id="match" title="查看蛋白匹配情况">匹配 '+covered.size+'/'+detected.length+icon('info')+'</button>';
  $('match').onclick=matches;
  $('activeFilter').hidden=!filterLabels.length;
  $('activeFilter').innerHTML=esc(filterLabels.join(' · '))+' · 清除'+icon('close');
  $('filter').disabled=false;$('save').disabled=!n;
  $('footer').hidden=!n;
  if(!n){
    $('list').innerHTML='<div class="empty">没有符合筛选条件的细胞。<button id="noFilter">清除筛选</button></div>';
    $('noFilter').onclick=()=>{clearFilters();update();};
    return;
  }
  // Shared axis for all pages of the current reference panel.
  const scores=full.map(x=>x.score).filter(Number.isFinite);
  const min=Math.min(...scores,0),max=isV3()?1:Math.max(...scores,0),range=max-min||1;
  // For a positive-only or negative-only page, keep zero on its near edge.
  const allPos=rows.every(x=>x.score>=0),allNeg=rows.every(x=>x.score<=0);
  const total=allPos?max||1:allNeg?-min||1:range;
  const zero=allPos?0:allNeg?1:-min/total;
  $('list').innerHTML='<div class="row heading"><span>排名</span><span>细胞类型</span><span class="metric">'+(isV3()?'组内相对胜分':'相容性 Z 分数')+'</span></div>'+
    rows.map((r,i)=>{
      const z=Number.isFinite(r.score)?r.score:0;
      const w=Math.abs(z)/total,left=z<0?zero-w:zero;
      return '<button class="row" data-cell="'+(start+i)+'" title="'+esc(r.cn+' · '+r.name)+'">'+
        '<span class="ordinal">'+(r.rank&&r.rank<=3?'<b>'+r.rank+'</b>':(r.rank??'—'))+'</span>'+
        '<span class="cell"><strong>'+esc(r.cn)+'</strong><small lang="en">'+esc(r.name)+'</small></span>'+
        '<span class="track">'+(zero>0?'<i class="zero" style="left:'+zero*100+'%"></i>':'')+
        '<i class="'+(z<0?'neg':'pos')+'" style="left:'+left*100+'%;width:'+w*100+'%"></i></span>'+
        '<span class="score">'+show(r.score)+'</span></button>';
    }).join('');
  $('position').textContent=(start+1)+'–'+(start+rows.length)+' / '+n+' 类'+(n!==full.length?' · 保留'+scope+'名次':'');
  $('prev').disabled=!state.page;$('next').disabled=start+pageSize>=n;
}

function matches(){
  const {covered,detected}=state.result;
  const missed=detected.filter(g=>!covered.has(g));
  modal('蛋白匹配情况',
    '<h3>匹配 '+covered.size+' / '+detected.length+' 个输入蛋白</h3>'+
    '<p class="match-list">'+esc([...covered].join(' · '))+'</p>'+
    (missed.length?'<h3>未匹配（'+missed.length+'）</h3><p class="match-list">'+esc(missed.join(' · '))+'</p>':'')+
    '<p class="note">'+(isV3()?'只使用与模型配体库匹配且已检出的蛋白。':'分母为输入的正丰度蛋白数。模型先在完整样本内计算丰度百分位，再排除牛血清同源基因。需要多个亚基的配体须同时满足各亚基条件。')+
    ' 未匹配不等于没有生物学作用。覆盖较少时，请谨慎解读名次。</p>');
}
function cellInfo(row){
  const s=state.result;
  const note=isV3()?
    '基于 HPA 单细胞表达参考，与其余 '+(s.full.length-1)+' 类细胞两两比较后取平均胜分。':
    (state.tissue?'使用'+tissues[state.tissue]+'组织中的参考表达。':'全图谱中按 '+row.groups.length+' 个组织来源等权汇总。');
  const gaps=isV3()?v3.d.provenance.unreportedReceptors[row.name]:null;
  modal(row.cn,'<p>'+esc(row.name)+'</p><p class="big">第 '+row.rank+' 名 / '+s.full.length+' 类</p>'+
    '<p>'+esc(state.model)+' · '+(isV3()?'组内相对胜分':'相容性 Z 分数')+' '+show(row.score)+'</p>'+
    '<p>'+note+'</p>'+(gaps?'<p>该细胞缺少 '+gaps.length+' 个受体的表达记录，计算时已跳过。</p>':'')+
    (isV3()?'':'<p>参考组织包括'+esc(row.groups.map(i=>tissues[ref.tissues[i]]).join('、'))+'。</p>')+
    '<p class="note">只适合在同一模型和参考范围内比较相对名次。实际结合与摄取仍需实测验证。</p>');
}
function filters(){
  const selections=(map)=>Object.entries(map).map(([k,v])=>option(k,v)).join('');
  modal('筛选受体细胞',
    '<div class="field"><label for="keyword">细胞名称</label><input id="keyword" type="search" placeholder="中英文均可，多个关键词用逗号分隔" maxlength="200" autocomplete="off"></div>'+
    (!isV3()?'<div class="field"><label for="tissue">参考组织</label><select id="tissue">'+option('','全部组织')+selections(tissues)+'</select></div>'+
    '<div class="field"><label for="lineage">细胞谱系</label><select id="lineage">'+option('','全部谱系')+selections(lineages)+'</select></div>':'')+
    '<p class="note">'+(isV3()?'输入关键词筛选 HPA 参考细胞，保留 154 类细胞中的原名次。':'切换组织会在该组织内重新排名。名称和谱系只筛选显示内容，保留所选范围中的名次。')+'</p>',
    '<button class="push" id="reset">重置</button><button class="primary" id="apply">应用筛选</button>');
  $('keyword').value=state.keyword;
  if(!isV3()){$('tissue').value=state.tissue;$('lineage').value=state.lineage;}
  $('reset').onclick=()=>{clearFilters();update();close();};
  $('apply').onclick=()=>{
    state.keyword=$('keyword').value.trim();
    state.tissue=$('tissue')?.value||'';state.lineage=$('lineage')?.value||'';
    update();close();
  };
  $('keyword').onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')$('apply').click();};
}
function edit(){
  let lines;
  try{lines=[...current()].map(([g,v])=>g+(v===null?'':'\t'+(v===''?'NA':v))).join('\n');}
  catch(e){lines=[...state.items].map(([g,v])=>g+(v===null?'':'\t'+(v===''?'NA':v))).concat($('proteins').value).join('\n');}
  modal('编辑蛋白与丰度',
    '<p>每行填写一个蛋白，后面可用空格或制表符隔开丰度。例如 APP 120。也可粘贴 Excel 中的两列数据。</p>'+
    '<div class="field"><label for="edit">蛋白名称和丰度</label><textarea id="edit" rows="8" spellcheck="false" placeholder="APP 120&#10;HSPG2 80"></textarea></div>'+
    '<p>丰度请使用同一量纲下的非负值，缺失可填 NA。仅有蛋白名单时可选“全部等权”。</p>'+
    '<p id="bad" class="error" hidden></p>',
    '<button class="push" id="same">全部等权</button><button id="confirmEdit" class="primary">应用并排序</button>');
  $('edit').value=lines;
  function save(equal){
    try{
      const map=parseDraft($('edit').value);
      ok(map.size,'请至少填写一个蛋白。');
      if(equal)map.forEach((_,g)=>map.set(g,null));
      const nulls=[...map.values()].filter(v=>v===null).length;
      ok(!nulls||nulls===map.size,'请补齐每个蛋白的丰度，或选择“全部等权”。');
      manual();synced(map);close();run();
    }catch(e){alertDialog(e.message);}
  }
  $('same').onclick=()=>save(true);$('confirmEdit').onclick=()=>save(false);
}
function alertDialog(text){$('bad').textContent=text;$('bad').hidden=false;}
function readColumn(t,gi,j){
  const map=new Map();
  for(const row of t.rows){
    const gene=row[gi].split(';')[0].trim();
    if(!gene || /^(?:nan|na|n\/a)$/i.test(gene))continue;
    put(map,gene,row[j],true);
  }
  ok(map.size,'表格中没有可读的基因符号。');
  return map;
}
function upload(){
  modal('导入蛋白表格',
    '<p>选择 CSV 或 TSV，包含一列人类基因符号和一列或多列蛋白丰度。只有蛋白名时，直接粘贴到首页即可。</p>'+
    '<div class="field"><input type="file" id="file" aria-label="选择表格文件" accept=".csv,.tsv,.txt"></div>'+
    '<div id="columns" hidden><div class="field"><label for="gene">基因符号列</label><select id="gene"></select></div>'+
    '<div class="field"><label for="column">样本丰度列</label><select id="column"></select></div></div>'+
    '<p id="bad" class="error" hidden></p>'+
    '<p class="note">同名基因取最大值。空白和 NA 视为缺失。文件仅在本机读取。</p>',
    '<a class="push" href="data/example_single_ev_proteome.tsv" download>下载官方示例</a><button class="primary" id="useFile" disabled>导入并排序</button>');
  const input=$('file');
  let t,columns=[];
  function preview(){
    columns=eng.candidateColumns(t,+$('gene').value).filter(c=>c.count&&!c.invalid);
    $('bad').hidden=true;
    $('column').innerHTML=columns.map(c=>option(c.index,c.name)).join('');
    $('useFile').disabled=!columns.length;
    if(!columns.length)alertDialog('没有可用的数值列，请检查单位、分隔符和基因列。');
  }
  $('gene').onchange=preview;
  input.onchange=async()=>{
    const f=input.files[0];if(!f)return;
    $('useFile').disabled=true;$('columns').hidden=$('bad').hidden=true;
    try{
      ok(/\.(?:csv|tsv|txt)$/i.test(f.name),'请选择 CSV、TSV 或 TXT 表格。');
      ok(f.size<=eng.maxBytes,'文件上限为 32 MB，请减少表格列数。');
      const raw=await f.arrayBuffer();
      if(!input.isConnected||!$('dialog').open||input.files[0]!==f)return;
      let text;
      try{text=new TextDecoder('utf-8',{fatal:true}).decode(raw);}
      catch{text=new TextDecoder('gb18030',{fatal:true}).decode(raw);}
      t=eng.parse(text);
      $('gene').innerHTML=t.headers.map((h,i)=>option(i,h)).join('');
      $('gene').value=String(t.geneIndex);
      $('columns').hidden=false;preview();
    }catch(e){alertDialog(e.message);input.value='';}
  };
  $('useFile').onclick=()=>{
    try{
      const gi=+$('gene').value,j=+$('column').value;
      const map=readColumn(t,gi,j);
      manual();state.batch={t,gi};state.label=t.headers[j];
      $('sample').innerHTML=columns.map(c=>option(c.index,c.name)).join('');
      $('sample').value=String(j);$('samples').hidden=columns.length<2;
      clearFilters();synced(map);close();run();
    }catch(e){alertDialog(e.message);}
  };
}
function changeSample(){
  const {t,gi}=state.batch,j=+$('sample').value;
  state.label=t.headers[j];
  try{synced(readColumn(t,gi,j));run();}
  catch(e){synced(new Map());clearResult();warn(e.message);}
}
function save(){
  const s=state.result;
  const input=isV3()?'detected_proteins':s.isEqual?'equal_weight_exploratory':'abundance';
  const rows=[['rank','recipient_zh','recipient_category','score','metric','model','reference','scope','panel_size','sample','input_mode','matched_genes','positive_genes','artifact_sha256']];
  for(const r of state.shown){
    rows.push([r.rank,r.cn,r.name,r.score,isV3()?'within_panel_relative_win_score':'Z_frozen',state.model,
      isV3()?'HPA_v25.1_single_cell_type':'hoshino108_x_census_healthy_signal',state.tissue||'all',
      s.full.length,state.label,input+(isV3()&&s.isEqual?'_equal_weight_exploratory':''),s.covered.size,s.detected.length,s.hash]);
  }
  const filename=state.label.replace(/[^\p{L}\p{N}_.-]/gu,'_').slice(0,58);
  download(state.model+'_'+filename+'_'+(state.tissue||'all')+'_排名.csv',eng.csv(rows),'text/csv;charset=utf-8');
}
function guide(){
  modal('使用说明',
    '<h3>输入蛋白名单</h3><p>输入或粘贴人源基因符号，如 APP, HSPG2, COL4A2。可用空格、逗号或换行分隔。输入新名单会替换首页示例，点击蛋白旁的 × 可单独删除。重复名称取最大丰度。</p>'+
    '<p>“填写丰度”支持每行一个名称和数值。“导入表格”支持 CSV、TSV 和多样本切换。没有丰度时，所有输入蛋白均按等权检出处理，只能做探索性排序。</p>'+
    '<h3>两种模型如何使用输入</h3><p><b>EVChat</b> 根据蛋白丰度百分位与健康人参考表达计算相容性 Z 分数，汇总为 656 类细胞。建议导入完整蛋白组。只填短名单会改变丰度参照。</p>'+
    '<p><b>targeting_V3</b> 使用项目冻结的 hybrid_v1 排序器、GNN 配对分数和已知配体受体关系。它对 154 类 HPA 参考细胞进行两两比较，输出组内相对胜分。只看蛋白是否检出，零值和缺失均不作检出，缺少的机制先验不参与方向比较。</p>'+
    '<p class="note">两个模型使用不同的细胞范围和分数尺度。只比较同一模型、同一参考范围内的名次。首页示例从官方样本中选取六个蛋白并等权计算，和原始完整样本的结果不同。</p>'+
    '<h3>查看与保存结果</h3><p>切换模型会自动重算。点击细胞可查看参考信息。“导出”保存筛选后的全部名次。关闭或刷新页面会清除自填数据。</p>'+
    '<p>参考来源为本地 targeting_v3、HPA v25.1 和 <a href="https://github.com/AsiaeeLab/ev-chat" target="_blank" rel="noopener noreferrer">EVChat 原项目</a>。所有评分均在本机完成。</p>',
    '<a class="push" href="evchat-details.html" target="_blank" rel="noopener">EVChat 详细版与完整示例 ↗</a><button id="ok" class="ghost">知道了</button>');
  $('ok').onclick=close;
}

function hint(){
  $('modelHint').textContent=isV3()?'154 类参考细胞 · 丰度只用于判断是否检出':'656 类参考细胞 · 未填丰度时等权计算';
}
function init(){
  document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
  $('guide').onclick=guide;
  $('close').onclick=close;
  $('dialog').onclick=e=>{
    if(e.target!==$('dialog'))return;
    const d=e.target.getBoundingClientRect();
    if(e.clientX<d.left||e.clientX>d.right||e.clientY<d.top||e.clientY>d.bottom)close();
  };
  $('dialog').addEventListener('close',()=>{if(!$('dialog').open){$('body').replaceChildren();$('actions').replaceChildren();}});
  ok(eng&&window.EV_REFERENCE&&window.EV_LABELS&&window.V3Engine&&window.V3_DATA&&window.V3_NAMES,
    '未能载入模型。请先解压整个文件夹，再双击 index.html。');
  ref=eng.prepare(window.EV_REFERENCE,window.EV_LABELS);window.EV_REFERENCE=null;
  v3=V3Engine.prepare(window.V3_DATA,window.V3_NAMES);
  $('proteins').oninput=()=>{
    if(state.demo){state.items.clear();clearFilters();}
    manual();clearResult();chips();
    const el=$('proteins');
    el.style.height='auto';
    el.style.height=Math.min(134,el.scrollHeight)+'px';
  };
  $('proteins').onkeydown=e=>{
    if(!e.isComposing&&e.key==='Enter'&&!e.shiftKey){
      e.preventDefault();run();
    }
  };
  $('entry').onclick=e=>{
    const del=e.target.closest('[data-remove]');
    if(del){
      manual();state.items.delete([...state.items.keys()][+del.dataset.remove]);
      if(state.items.size||$('proteins').value.trim())run();
      else{clearResult();chips();$('proteins').focus();}
    }else if(e.target.closest('#more')) edit();
    else $('proteins').focus();
  };
  $('clear').onclick=()=>{manual();clearFilters();clearResult();synced(new Map());$('proteins').focus();};
  $('example').onclick=example;
  $('weights').onclick=edit;
  $('upload').onclick=upload;
  $('sample').onchange=changeSample;
  $('rank').disabled=false;
  $('rank').onclick=()=>run(true);
  document.querySelectorAll('input[name="model"]').forEach(el=>el.onchange=()=>{
    state.model=el.value;clearFilters();hint();
    if(state.items.size||$('proteins').value.trim())run();
    else clearResult();
  });
  $('save').onclick=save;$('filter').onclick=filters;
  $('activeFilter').onclick=()=>{clearFilters();update();};
  $('list').onclick=e=>{
    const row=e.target.closest('[data-cell]');
    if(row)cellInfo(state.shown[+row.dataset.cell]);
  };
  $('prev').onclick=()=>{if(state.page>0){state.page--;render();}};
  $('next').onclick=()=>{if((state.page+1)*pageSize<state.shown.length){state.page++;render();}};
  document.querySelector('input[name="model"][value="EVChat"]').checked=true;
  hint();example();
}
try{init();}catch(e){status('加载失败。'+e.message);console.error(e);}
})();
