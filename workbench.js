(function(){
'use strict';
const $ = id => document.getElementById(id);
const eng=window.EVEngine;
const V3=V3Engine;
const Cmp=window.EVCompare;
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
  network:'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 18h8M6 15l5-7m2 0 5 7',
  check:'m5 12 4 4L19 6'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const option=(key,text)=>'<option value="'+esc(key)+'">'+esc(text)+'</option>';
const count=x=>Number(x).toLocaleString('en-US');
const lineages={'Neural and glial cells':'神经与胶质细胞','Epithelial cells':'上皮细胞','Fibroblast, stromal and muscle':'成纤维、基质与肌细胞','Endothelial cells':'内皮细胞','Myeloid cells':'髓系细胞','T and NK cells':'T 与 NK 细胞','B and plasma cells':'B 细胞与浆细胞','Other':'其他细胞'};
const tissues={lung:'肺',heart:'心脏',brain:'脑',liver:'肝脏',kidney:'肾脏',blood:'血液','bone marrow':'骨髓','lymph node':'淋巴结',spleen:'脾脏','adipose tissue':'脂肪组织','adrenal gland':'肾上腺',breast:'乳腺','central nervous system':'中枢神经系统',colon:'结肠',esophagus:'食管','large intestine':'大肠',nose:'鼻',omentum:'网膜',ovary:'卵巢',pancreas:'胰腺',pleura:'胸膜','prostate gland':'前列腺','respiratory system':'呼吸系统','skin of body':'皮肤','small intestine':'小肠','spinal cord':'脊髓',stomach:'胃','urinary bladder':'膀胱',uterus:'子宫',vasculature:'脉管系统'};
const demo=['APP','HSPG2','COL4A2','LAMA5','GDF15','LAMC1'];
const pageSize=7;
const v3FeatureMeta={
  known_lr_expression_sum:{cn:'已知 LR 表达总和',desc:'匹配配体在已知配体-受体边上，细胞受体 log2(1+表达量) 之和'},
  gnn_weighted_mean:{cn:'GNN 加权均值',desc:'Σ( GNN 配对分数 × 受体表达权重 ) / (匹配配体数 × 细胞受体表达总量)'},
  gnn_top_k:{cn:'GNN Top-K 均值',desc:'所有配体-受体对的 GNN×表达权重取前 k 个（k=max(5, 3×配体数)）的加权平均'},
  gnn_max_per_ligand:{cn:'每配体 GNN 最大值',desc:'每个配体取 GNN×表达权重最高的受体，再对各配体加权平均'},
  expressed_model_receptors:{cn:'已表达模型受体数',desc:'该细胞中有非零表达的模型受体数量'},
  receptor_expression_load:{cn:'受体表达总量',desc:'该细胞全部已表达受体的 log2(1+表达量) 之和'},
  mechanism_prior:{cn:'机制先验',desc:'基因列表输入下缺失；成对比较的方向项记为 0（中性），不参与贡献'}
};

const state={
  inputMode:'preset',
  model:'dual',
  view:'compare',
  presetMap:new Map(),
  activePreset:'default',
  items:new Map(),
  demo:false,
  exampleKind:null,
  label:'示例名单',
  batch:null,
  results:{EVChat:null,targeting_V3:null},
  errors:{EVChat:'',targeting_V3:''},
  lastRun:null,
  stale:false,
  compare:null,
  shown:[],
  page:0,
  tissue:'',
  lineage:'',
  keyword:'',
  topK:10,
  drawer:null,
  fallbackView:false
};
let ref,v3,catalog,presetsConfig,crosswalk,exampleTable=null,evNameSet;
const evExplainCache=new WeakMap();
const v3ExplainCache=new WeakMap();

const ok=(condition,message)=>{if(!condition)throw Error(message);};
const isMissing=s=>/^(?:|NA|N\/A|NaN|#N\/A|ND|N\.D\.|null|-)$/i.test(s);
const num=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i;
const normalize=s=>s.normalize('NFKC').replaceAll('−','-').replace(/\s/g,'').toLowerCase();
const human=gene=>gene.trim().normalize('NFKC').toUpperCase();
const cleanZero=s=>s.replace(/^-0\.0+$/,'0.'+'0'.repeat(s.length-3));
const fmt=(v,d=3)=>Number.isFinite(v)?cleanZero(v.toFixed(d)):'—';
const fmtSigned=(v,d=3)=>Number.isFinite(v)?(v>0?'+':'')+cleanZero(v.toFixed(d)):'—';
const fmtPct=v=>v==null||!Number.isFinite(v)?'—':v.toFixed(1);
const quoted=x=>'「'+String(x).slice(0,42)+'」';
let toastTimer;
function toast(msg){
  let el=$('toast');
  if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');document.body.append(el);}
  el.textContent=msg;el.hidden=false;el.className='toast';
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.hidden=true;},3200);
}
function modal(title,body,foot='',wide=false){
  const dlg=$('dialog');
  $('dialogTitle').textContent=title;
  $('body').innerHTML=body;
  $('actions').innerHTML=foot;
  dlg.classList.toggle('wide',wide);
  if(!dlg.open)dlg.showModal();
  $('body').scrollTop=0;
}
function close(){ $('dialog').close(); }
function download(name,content,type){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function warn(message=''){
  $('inputError').hidden=!message;
  $('inputError').textContent=message;
}
function status(message){
  $('context').replaceChildren();
  $('list').innerHTML='<div class="empty">'+icon('bar')+esc(message)+'</div>';
  $('footer').hidden=true;
  $('viewTabs').hidden=true;
  $('compareControls').hidden=true;
  $('activeFilter').hidden=true;
  $('save').disabled=true;$('report').disabled=true;$('filter').disabled=true;
}
function updateReportButton(){ $('report').disabled=!(state.results.EVChat||state.results.targeting_V3); }

/* ---------------- input state helpers ---------------- */
function itemsSignature(items){
  return [...items].map(([g,v])=>g+':'+(v===null?'eq':v===''?'na':String(v))).sort().join(',');
}
function currentSignature(){
  if(state.inputMode==='example')return 'example:'+(state.exampleKind||'none');
  if(state.inputMode==='preset')return 'preset|'+[...state.presetMap.keys()].sort().join(',');
  const draft=$('proteins').value.trim();
  return 'advanced|'+itemsSignature(state.items)+(draft?'|draft:'+draft:'');
}
function updateStale(){
  const lr=state.lastRun;
  const stale=!!lr&&lr.signature!==currentSignature();
  state.stale=stale;
  $('staleHint').hidden=!stale;
}
function clearFilters(){state.tissue=state.lineage=state.keyword='';state.page=0;}
function filterLabelsFor(model){
  const labels=[];
  if(state.tissue&&model==='EVChat')labels.push(tissues[state.tissue]||state.tissue);
  if(state.lineage)labels.push(lineages[state.lineage]||state.lineage);
  if(state.keyword)labels.push(state.keyword);
  return labels;
}
function filterRows(rows){
  const q=state.keyword.split(/[,，、;；]/).map(normalize).filter(Boolean);
  return rows.filter(r=>(!state.lineage||state.lineage===r.lineage)&&
    (!q.length||q.some(k=>normalize(r.cn).includes(k)||normalize(r.name).includes(k))));
}
function activeView(){
  if(state.model!=='dual')return state.model;
  if(state.view==='compare'&&state.results.EVChat&&state.results.targeting_V3)return 'compare';
  if(state.view==='EVChat'&&state.results.EVChat)return 'EVChat';
  if(state.view==='targeting_V3'&&state.results.targeting_V3)return 'targeting_V3';
  if(state.results.EVChat&&state.results.targeting_V3)return 'compare';
  return state.results.EVChat?'EVChat':'targeting_V3';
}
function coveredUnion(){
  const set=new Set();
  for(const m of ['EVChat','targeting_V3']){
    const r=state.results[m];
    if(r)for(const g of r.covered)set.add(g);
  }
  return set;
}

/* ---------------- preset / catalog UI ---------------- */
function catalogQuery(){
  return $('proteinSearch').value.trim().toLowerCase().split(/[\s,，、;；]+/).filter(Boolean);
}
function filteredCatalogItems(){
  const q=catalogQuery();
  if(!q.length)return catalog.items;
  return catalog.items.filter(item=>q.some(t=>item.g.toLowerCase().includes(t)||(item.complex&&item.complex.toLowerCase().includes(t))));
}
function scopeBadge(item){
  const text=item.scope==='both'?'双模型':item.scope==='EVChat'?'仅 EVChat':'仅 V3';
  return '<span class="badge '+esc(item.scope)+'">'+text+'</span>';
}
function catalogMeta(item){
  if(item.complex)return '复合物 '+item.complex;
  if(item.ev==='complex')return '需同时输入其他亚基';
  if(item.scope==='v3')return 'EVChat 无直接匹配';
  if(item.scope==='EVChat')return 'V3 无直接匹配';
  return '两模型均可匹配';
}
function catalogTitle(item){
  const ev=item.ev==='direct'?'可单独匹配':item.ev==='complex'?'需同时输入其他亚基':'无直接匹配';
  const v3t=item.v3==='direct'?'可单独匹配':'无直接匹配';
  return item.g+' · '+item.scope+' · EVChat：'+ev+' · targeting_V3：'+v3t+(item.complex?' · 复合物 '+item.complex:'');
}
function renderPresetList(){
  $('presetList').innerHTML=presetsConfig.presets.map(p=>
    '<button type="button" class="presetCard'+(state.activePreset===p.id?' active':'')+'" data-preset="'+esc(p.id)+'" title="'+esc(p.desc)+'">'+
    '<span class="presetTop"><strong>'+esc(p.name)+'</strong><em>'+esc(p.tag||'预设组合')+'</em><b>'+p.genes.length+'</b></span>'+
    '<small>'+esc(p.desc)+'</small></button>').join('');
}
function renderCatalogResults(){
  const list=filteredCatalogItems();
  $('selectorResults').innerHTML=list.map(item=>{
    const sel=state.presetMap.has(item.g);
    return '<button type="button" class="catalogItem'+(sel?' selected':'')+'" role="option" aria-selected="'+sel+'" data-gene="'+esc(item.g)+'" title="'+esc(catalogTitle(item))+'">'+
      '<span class="check">'+(sel?icon('check'):'')+'</span>'+
      '<span class="catalogGene">'+esc(item.g)+'</span>'+
      scopeBadge(item)+
      '<span class="catMeta">'+esc(catalogMeta(item))+'</span></button>';
  }).join('');
  $('filteredCount').textContent=list.length+' / '+catalog.items.length+' 个匹配';
  $('selectFiltered').disabled=!list.length;
}
function refreshCatalogItem(gene){
  document.querySelectorAll('#selectorResults [data-gene]').forEach(el=>{
    if(el.dataset.gene!==gene)return;
    const sel=state.presetMap.has(gene);
    el.classList.toggle('selected',sel);
    el.setAttribute('aria-selected',String(sel));
    const box=el.querySelector('.check');
    if(box)box.innerHTML=sel?icon('check'):'';
  });
}
function renderPresetChips(){
  const entries=[...state.presetMap.keys()];
  const lr=state.lastRun;
  const mark=!!lr&&(lr.payloadSummary.source==='preset'||lr.payloadSummary.source==='example');
  const covered=mark?coveredUnion():null;
  $('presetChips').innerHTML=entries.map(g=>{
    const muted=covered&&!covered.has(g);
    return '<span class="chip'+(muted?' unmatched':'')+'" title="'+esc(muted?'未匹配到任一模型配体':g)+'">'+esc(g)+
      '<button type="button" aria-label="移除 '+esc(g)+'" data-remove-preset="'+esc(g)+'">'+icon('close')+'</button></span>';
  }).join('');
  $('selectedCount').textContent=entries.length?('· '+entries.length+' 个'):'';
}
function loadPreset(id){
  const p=presetsConfig.presets.find(x=>x.id===id);
  if(!p)return;
  state.presetMap=new Map(p.genes.map(g=>[g,null]));
  state.activePreset=id;
  renderPresetList();renderCatalogResults();renderPresetChips();updateStale();
}
function togglePresetGene(gene,add){
  if(add)state.presetMap.set(gene,null);else state.presetMap.delete(gene);
  state.activePreset=null;
  renderPresetList();renderPresetChips();refreshCatalogItem(gene);updateStale();
}
function selectFilteredCatalog(){
  const list=filteredCatalogItems();
  for(const item of list)state.presetMap.set(item.g,null);
  state.activePreset=null;
  renderPresetList();renderCatalogResults();renderPresetChips();updateStale();
}
function clearPresetSelection(){
  state.presetMap.clear();state.activePreset=null;
  renderPresetList();renderCatalogResults();renderPresetChips();updateStale();
}
function renderAdvancedChips(){
  const entries=[...state.items],limit=30;
  const lr=state.lastRun;
  const covered=lr&&lr.payloadSummary.source==='advanced'?coveredUnion():null;
  $('chips').innerHTML=entries.slice(0,limit).map(([gene,v],i)=>{
    const muted=covered&&!covered.has(gene);
    const title=v===''?'丰度缺失':v===0?'丰度为零':muted?'未匹配到该模型的配体':gene;
    return '<span title="'+esc(title)+'" class="chip'+(muted?' unmatched':'')+'">'+esc(gene)+(v===null?'':'<span>'+(v===''?'NA':esc(v))+'</span>')+
      '<button type="button" aria-label="删除 '+esc(gene)+'" data-remove-adv="'+esc(gene)+'">'+icon('close')+'</button></span>';
  }).join('')+(entries.length>limit?'<button type="button" class="more" id="more">查看全部 '+count(entries.length)+' 项</button>':'');
  const hasDraft=$('proteins').value.trim().length>0;
  $('proteins').placeholder=entries.length?(state.demo?'输入新名单会替换示例':'继续输入，用逗号或换行分隔'):'输入人类基因符号，如 APP, HSPG2';
  $('example').textContent=state.demo?'示例名单':'填入示例';
  $('example').disabled=state.demo;
  $('clear').disabled=!entries.length&&!hasDraft;
  $('weights').innerHTML=icon('sliders')+(entries.some(([,v])=>v!==null)?'编辑丰度':'填写丰度');
}
function setInputMode(mode){
  state.inputMode=mode;
  document.querySelectorAll('.modeTab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.inputMode===mode)));
  $('presetPane').hidden=mode!=='preset';
  $('examplePane').hidden=mode!=='example';
  $('advancedPane').hidden=mode!=='advanced';
  if(mode==='advanced'){
    if(!state.items.size&&state.presetMap.size){
      state.items=new Map(state.presetMap);state.demo=false;state.label='预设选择';
    }
    renderAdvancedChips();
  }else if(mode==='preset'){
    renderPresetList();renderCatalogResults();renderPresetChips();
  }
  updateStale();
}
function hint(){
  $('modelHint').textContent=state.model==='dual'
    ?'并行运行 EVChat（656 类）与 targeting_V3（154 类），在结果中并排对比'
    :state.model==='targeting_V3'?'154 类参考细胞 · 丰度只用于判断是否检出'
    :'656 类参考细胞 · 未填丰度时等权计算';
}

/* ---------------- advanced parsing (preserved from v1) ---------------- */
function manual(){state.demo=false;state.label='自填样本';state.batch=null;$('samples').hidden=true;}
function put(items,rawGene,rawValue,allowMissing=false){
  const gene=human(rawGene);
  ok(gene.length<=64&&/^[A-Z0-9][A-Z0-9._/-]*$/.test(gene)&&/[A-Z]/.test(gene),'请检查基因符号'+quoted(gene)+'，例如 APP 或 HSPG2。');
  const s=rawValue===undefined?null:String(rawValue).trim();
  let v=null;
  if(s!==null){
    if(allowMissing&&isMissing(s))v='';
    else{
      ok(num.test(s)&&Number.isFinite(+s)&&+s>=0,gene+' 的丰度需为非负数。');
      v=+s;
    }
  }
  if(!items.has(gene))items.set(gene,v);
  else{
    const old=items.get(gene);
    if(typeof v==='number')items.set(gene,typeof old==='number'?Math.max(v,old):v);
    else if(old===null&&v==='')items.set(gene,v);
  }
}
function parseDraft(text,items=new Map()){
  const lines=text.normalize('NFKC').replace(/、/g,',').trim().split(/[\r\n;]+/);
  for(const raw of lines){
    const line=raw.trim().replace(/[,\s]+$/,'');
    if(!line)continue;
    if(/^(?:gene[_ ]?symbol|gene|基因符号)(?:[,\t ]+(?:abundance|丰度|intensity|value))?$/i.test(line))continue;
    const fields=line.replace(/\s*[:=]\s*/g,':').split(/[\s,]+/).filter(Boolean);
    for(let i=0;i<fields.length;i++){
      const pair=fields[i].split(':');
      ok(pair.length<=2,'请按“蛋白名称 丰度”的格式输入。');
      if(pair.length===1&&i+1<fields.length&&(num.test(fields[i+1])||fields[i+1].toUpperCase()==='NA'))pair.push(fields[++i]);
      put(items,pair[0],pair[1],true);
    }
  }
  ok(items.size<=60000,'一次最多输入 60,000 个不同的基因符号。');
  return items;
}
function current(){return parseDraft($('proteins').value,new Map(state.items));}
function synced(items){
  state.items=items;
  $('proteins').value='';$('proteins').style.height='';
  renderAdvancedChips();
}

/* ---------------- run pipeline ---------------- */
function buildInputPayload(){
  const mode=state.inputMode;
  const detectedFromItems=items=>[...items].filter(([,v])=>v===null||v>0).map(([k])=>k);
  if(mode==='example'&&state.exampleKind==='full'){
    if(!exampleTable)exampleTable=eng.parse(window.EV_EXAMPLE);
    const evSample=eng.score(exampleTable,0,1,ref);
    const positive=new Set();
    for(const row of exampleTable.rows){
      const g=String(row[0]||'').trim(),s=row[1];
      if(g&&s!==undefined&&s!==''&&Number.isFinite(+s)&&+s>0)positive.add(g);
    }
    const detected=[...positive];
    const allGenes=[...new Set(exampleTable.rows.map(r=>String(r[0]||'').trim()).filter(Boolean))];
    return {source:'example-full',inputMode:mode,inputModeLabel:'选择示例',label:'完整官方示例（253J_EV_0）',
      description:'完整官方示例 253J_EV_0（6,177 行蛋白组）',genes:allGenes,items:null,isEqual:false,
      detected,v3genes:detected,evTable:exampleTable,evSample,signature:'example:full',presetId:null};
  }
  let items,label,isEqual=true,source,description,presetId=null,signature;
  if(mode==='example'){
    items=new Map(demo.map(g=>[g,null]));
    label='示例名单';source='example';description='默认示例（6 蛋白等权）';signature='example:default';
  }else if(mode==='preset'){
    items=new Map(state.presetMap);
    ok(items.size,'请至少选择一个蛋白，或从预设组合中选择。');
    const preset=presetsConfig.presets.find(p=>p.id===state.activePreset);
    label=preset?preset.name:'预设特征选择';
    source='preset';presetId=state.activePreset||null;
    description=(preset?'预设组合「'+preset.name+'」':'自定义预设特征选择')+'（'+items.size+' 个蛋白，等权）';
    signature='preset|'+[...items.keys()].sort().join(',');
  }else{
    const draft=$('proteins').value;
    const parsed=current();
    if(draft)manual();
    state.items=parsed;
    synced(parsed);
    items=parsed;label=state.label||'自填样本';
    const allNull=[...items.values()].every(v=>v===null);
    ok(items.size,'请先选择或输入 EV 的候选蛋白。');
    ok(allNull||![...items.values()].includes(null),'只给部分蛋白填写了丰度。请在“编辑丰度”中补齐，或改用全部等权。');
    const detected=detectedFromItems(items);
    ok(detected.length,'没有正丰度蛋白，请检查表格或输入值。');
    isEqual=allNull;source='advanced';description='高级输入（'+label+'，'+items.size+' 个蛋白）';
    signature='advanced|'+itemsSignature(items);
    const table={headers:['gene_symbol',label],rows:[...items].map(([g,v])=>[g,v===null?'1':String(v)])};
    return {source,inputMode:mode,inputModeLabel:'高级：粘贴或上传',label,description,genes:[...items.keys()],items,isEqual,
      detected,v3genes:detected,evTable:table,evSample:null,signature,presetId};
  }
  const detected=detectedFromItems(items);
  ok(detected.length,'没有正丰度蛋白。');
  const table={headers:['gene_symbol',label],rows:[...items].map(([g,v])=>[g,v===null?'1':String(v)])};
  return {source,inputMode:mode,inputModeLabel:mode==='example'?'选择示例':'选择预设特征',label,description,
    genes:[...items.keys()],items,isEqual,detected,v3genes:detected,evTable:table,evSample:null,signature,presetId};
}
function computeEV(payload){
  const sample=payload.evSample||eng.score(payload.evTable,0,1,ref);
  const covered=new Set(ref.ligands.filter((g,i)=>sample.coverage[i]>0).flatMap(g=>g.split('+')));
  if(!covered.size)throw Error('未找到可用于评分的蛋白。');
  const allRows=eng.ranked(sample,ref,'',0);
  return {model:'EVChat',sample,allRows,currentRows:allRows,covered,isEqual:payload.isEqual,
    detected:payload.detected,label:payload.label,stats:sample.stats,hash:ref.hash};
}
function computeV3(payload){
  const raw=V3.score(payload.v3genes,v3);
  const rows=raw.rows.map(r=>{
    const mapped=crosswalk.maps[r.name];
    const evMatch=mapped&&evNameSet.has(mapped)?mapped:null;
    return {...r,evMatch,lineage:crosswalk.lineages[r.name]||'Other'};
  });
  return {model:'targeting_V3',rows,covered:new Set(raw.matched),matched:raw.matched,
    isEqual:payload.isEqual,detected:payload.detected,label:payload.label,hash:v3.d.hash};
}
function clearResult(){
  state.results={EVChat:null,targeting_V3:null};
  state.errors={EVChat:'',targeting_V3:''};
  state.lastRun=null;state.compare=null;state.drawer=null;state.shown=[];
  closeDrawer();
  updateStale();
  renderPresetChips();renderAdvancedChips();
  status('输入候选蛋白后，点击“生成排名”。');
}
function run(scroll=false){
  try{
    warn();
    const payload=buildInputPayload();
    const activeModels=state.model==='dual'?['EVChat','targeting_V3']:[state.model];
    const results={EVChat:null,targeting_V3:null},errors={EVChat:'',targeting_V3:''};
    for(const model of activeModels){
      try{results[model]=model==='EVChat'?computeEV(payload):computeV3(payload);}
      catch(e){errors[model]=e.message||String(e);}
    }
    if(!results.EVChat&&!results.targeting_V3){
      throw Error(activeModels.length>1?activeModels.map(m=>m+'：'+errors[m]).join('；'):(errors[activeModels[0]]||'计算失败。'));
    }
    state.results=results;state.errors=errors;
    state.lastRun={
      signature:payload.signature,model:state.model,
      payloadSummary:{source:payload.source,inputMode:payload.inputMode,inputModeLabel:payload.inputModeLabel,
        label:payload.label,description:payload.description,genes:payload.genes.slice(),isEqual:payload.isEqual,
        detected:payload.detected?payload.detected.length:0,presetId:payload.presetId}
    };
    if(state.model!=='dual'){state.view=state.model;state.fallbackView=false;}
    else if(!(results.EVChat&&results.targeting_V3)){state.view=results.EVChat?'EVChat':'targeting_V3';state.fallbackView=true;}
    else if(state.fallbackView){state.view='compare';state.fallbackView=false;}
    state.drawer=null;closeDrawer();
    clearFilters();syncCompareControls();
    state.page=0;
    if(state.model==='dual'&&errors.EVChat)warn('EVChat 未能计算：'+errors.EVChat+'（已保留另一模型结果）');
    else if(state.model==='dual'&&errors.targeting_V3)warn('targeting_V3 未能计算：'+errors.targeting_V3+'（已保留另一模型结果）');
    else warn('');
    renderPresetChips();renderAdvancedChips();updateStale();update();
    if(scroll&&window.matchMedia('(max-width:760px)').matches)$('panel').scrollIntoView({block:'start'});
  }catch(error){
    state.results={EVChat:null,targeting_V3:null};state.errors={EVChat:'',targeting_V3:''};
    state.lastRun=null;state.compare=null;state.drawer=null;state.shown=[];
    closeDrawer();
    renderPresetChips();renderAdvancedChips();updateStale();
    status('请检查输入或更换模型后重试。');
    warn(error.message);
  }
}
function hasRunnableInput(){
  if(state.inputMode==='preset')return state.presetMap.size>0;
  if(state.inputMode==='example')return state.exampleKind==='default'||state.exampleKind==='full';
  return state.items.size>0||$('proteins').value.trim().length>0;
}

/* ---------------- view scheduling ---------------- */
function updateViewTabs(){
  const both=state.model==='dual'&&state.results.EVChat&&state.results.targeting_V3;
  $('viewTabs').hidden=!both;
  if(both){
    const view=activeView();
    document.querySelectorAll('#viewTabs [data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  }
}
function syncCompareControls(){
  $('cmpSearch').value=state.keyword||'';
  $('cmpLineage').value=state.lineage||'';
  $('cmpTissue').value=state.tissue||'';
  $('cmpTopK').value=String(state.topK);
}
function update(){
  const ev=state.results.EVChat,vv=state.results.targeting_V3;
  if(ev)ev.currentRows=state.tissue?eng.ranked(ev.sample,ref,state.tissue,0):ev.allRows;
  if(!ev&&!vv){status('输入候选蛋白后，点击“生成排名”。');return;}
  state.compare=(ev&&vv)?Cmp.build({evRows:ev.currentRows,v3Rows:vv.rows,crosswalk,topK:state.topK}):null;
  updateViewTabs();
  const view=activeView();
  if(view==='compare'){
    $('compareControls').hidden=false;
    $('filter').hidden=true;
    $('footer').hidden=true;
    renderCompare();
  }else{
    $('compareControls').hidden=true;
    $('filter').hidden=false;
    renderSingle(view);
  }
  updateReportButton();
}

/* ---------------- single model view ---------------- */
function contextBadge(){
  const lr=state.lastRun;
  if(!lr)return '';
  const p=lr.payloadSummary;
  if(p.source==='example-full')return '完整官方示例';
  if(p.source==='example')return '默认示例 · 等权';
  if(p.source==='preset')return (p.presetId?'预设组合 · 等权':'自定义选择 · 等权');
  return p.isEqual?'高级输入 · 等权':'高级输入 · 按丰度';
}
function renderSingle(model){
  const result=state.results[model];
  if(!result){status('暂无结果。');return;}
  const isV3=model==='targeting_V3';
  const full=isV3?result.rows:result.currentRows;
  const filtered=filterRows(full);
  state.shown=filtered;
  const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
  if(state.page>=totalPages)state.page=totalPages-1;
  if(state.page<0)state.page=0;
  const method=result.isEqual?'探索性排序 · 等权':isV3?'按检出排序':'按丰度排序';
  const badge=contextBadge();
  $('context').innerHTML='<span>'+esc(badge)+'</span>'+esc(model)+' · '+full.length+' 类'+
    '<button id="match" title="查看蛋白匹配情况">匹配 '+result.covered.size+'/'+result.detected.length+icon('info')+'</button>';
  $('match').onclick=matches;
  const labels=filterLabelsFor(model);
  $('activeFilter').hidden=!labels.length;
  $('activeFilter').innerHTML=esc(labels.join(' · '))+' · 清除'+icon('close');
  $('filter').hidden=false;
  $('filter').disabled=false;
  $('save').disabled=!filtered.length;
  $('report').disabled=false;
  $('compareControls').hidden=true;
  if(!filtered.length){
    $('footer').hidden=true;
    $('list').innerHTML='<div class="empty">没有符合筛选条件的细胞。<button id="noFilter">清除筛选</button></div>';
    $('noFilter').onclick=()=>{clearFilters();syncCompareControls();update();};
    return;
  }
  const start=pageSize*state.page;
  const rows=filtered.slice(start,start+pageSize);
  const scores=full.map(x=>x.score).filter(Number.isFinite);
  const min=Math.min(...scores,0),max=isV3?Math.max(...scores,0):1;
  const range=isV3?1:(max-min||1);
  const allPos=rows.every(x=>x.score>=0),allNeg=rows.every(x=>x.score<=0);
  const total=allPos?max||1:allNeg?-min||1:range;
  const zero=allPos?0:allNeg?1:-min/total;
  const metricTitle=isV3?'组内相对胜分':'相容性 Z 分数';
  $('list').innerHTML='<div class="row heading"><span>排名</span><span>细胞类型</span><span class="metric">'+metricTitle+'</span><span></span><span></span></div>'+
    rows.map((r,i)=>{
      const z=Number.isFinite(r.score)?r.score:0;
      const w=Math.abs(z)/total,left=z<0?zero-w:zero;
      return '<div class="row" data-cell="'+(start+i)+'" data-row-model="'+model+'">'+
        '<span class="ordinal">'+(r.rank&&r.rank<=3?'<b>'+r.rank+'</b>':(r.rank??'—'))+'</span>'+
        '<button type="button" class="cellBtn" data-cell="'+(start+i)+'" title="'+esc(r.cn+' · '+r.name)+'"><span class="cell"><strong>'+esc(r.cn)+'</strong><small lang="en">'+esc(r.name)+'</small></span></button>'+
        '<span class="track">'+(zero>0?'<i class="zero" style="left:'+zero*100+'%"></i>':'')+
        '<i class="'+(z<0?'neg':'pos')+'" style="left:'+left*100+'%;width:'+w*100+'%"></i></span>'+
        '<span class="score">'+fmt(r.score,isV3?4:3)+'</span>'+
        '<button type="button" class="deriveLink" data-derive-model="'+model+'" data-derive-name="'+esc(r.name)+'">查看推导</button></div>';
    }).join('');
  $('position').textContent=(start+1)+'–'+(start+rows.length)+' / '+filtered.length+' 类'+(filtered.length!==full.length?' · 保留'+scopeLabel(model)+'名次':'');
  $('prev').disabled=!state.page;$('next').disabled=start+pageSize>=filtered.length;
  $('footer').hidden=false;
  const scope=state.tissue&&!isV3?tissues[state.tissue]:'';
  const posText=(start+1)+'–'+(start+rows.length)+' / '+filtered.length+' 类'+(filtered.length!==full.length?' · 保留'+(isV3?'全图谱':(scope||'全图谱'))+'名次':'');
  $('position').textContent=posText;
}
function scopeLabel(model){return model==='EVChat'?(state.tissue?tissues[state.tissue]:'全图谱'):'全图谱';}

/* ---------------- comparison view ---------------- */
function otherRankHTML(info,otherModel){
  if(!info.mapped||!info.otherRow)return '<span class="muted">未映射</span>';
  const delta=info.deltaPct;
  const cls=delta>0.05?'up':delta<-0.05?'down':'';
  const arrow=delta>0.05?'↑':delta<-0.05?'↓':'';
  return '<b>#'+info.otherRow.rank+'</b><br><span class="'+cls+'">'+(delta>0?'+':'')+fmt(delta,1)+' '+arrow+'</span>';
}
function compareTableHTML(model,rows,filteredTotal){
  const isV3=model==='targeting_V3';
  const cmp=state.compare;
  const title=isV3?'targeting_V3':'EVChat';
  const sub=isV3?'154 类 · 组内相对胜分':'656 类 · 相容性 Z 分数';
  const otherHead=isV3?'EVChat # · ΔP':'V3 # · ΔP';
  const body=rows.length?rows.map(r=>{
    let info;
    if(isV3){
      const base=cmp.v3Info.get(r.name)||{mapped:false};
      info={mapped:base.mapped,otherRow:base.evRow,deltaPct:base.deltaPct};
    }else{
      const base=cmp.evInfo.get(r.name)||{mapped:false};
      info={mapped:base.mapped,otherRow:base.v3Row,deltaPct:base.deltaPct};
    }
    const pct=isV3?cmp.v3Info.get(r.name)?.pctV3:cmp.evInfo.get(r.name)?.pctEv;
    return '<tr>'+
      '<td class="rankCell">'+(r.rank&&r.rank<=3?'<b>'+r.rank+'</b>':(r.rank??'—'))+'</td>'+
      '<td><div class="cmpCell" title="'+esc(r.cn+' · '+r.name+' · '+(lineages[r.lineage]||r.lineage))+'"><strong>'+esc(r.cn)+'</strong><small lang="en">'+esc(r.name)+'</small><small class="zoneTag">'+esc(lineages[r.lineage]||r.lineage||'—')+'</small></div></td>'+
      '<td class="scoreCell"><b>'+fmt(r.score,isV3?4:3)+'</b><small>百分位 '+fmtPct(pct)+'</small></td>'+
      '<td class="otherRank">'+otherRankHTML(info)+'</td>'+
      '<td class="deriveCell"><button type="button" class="deriveLink" data-derive-model="'+model+'" data-derive-name="'+esc(r.name)+'">查看推导</button></td></tr>';
  }).join(''):'<tr><td colspan="5" class="cmpEmpty">没有符合筛选条件的细胞</td></tr>';
  return '<section class="cmpTableCard">'+
    '<div class="cmpTableHead"><h3>'+title+'<small>'+sub+'</small></h3><span>Top '+state.topK+(filteredTotal>state.topK?' · 筛选后 '+filteredTotal+' 类':'')+'</span></div>'+
    '<div class="cmpTableScroll"><table class="cmpTable"><thead><tr><th></th><th>细胞类型 / 谱系</th><th class="num">分数 / 百分位</th><th>'+otherHead+'</th><th></th></tr></thead><tbody>'+body+'</tbody></table></div></section>';
}
function renderCompare(){
  const ev=state.results.EVChat,vv=state.results.targeting_V3,cmp=state.compare;
  if(!ev||!vv||!cmp){status('双模型结果不完整。');return;}
  const evFiltered=filterRows(ev.currentRows),v3Filtered=filterRows(vv.rows);
  const evSlice=evFiltered.slice(0,state.topK),v3Slice=v3Filtered.slice(0,state.topK);
  const badge=contextBadge();
  const items=state.lastRun?state.lastRun.payloadSummary.genes.length:0;
  $('context').innerHTML='<span>双模型对比</span><span>'+esc(badge)+'</span>'+ev.currentRows.length+' 类 vs '+vv.rows.length+' 类 · 输入 '+items+' 个蛋白'+
    '<button id="match" title="查看两模型蛋白匹配情况">EVChat 匹配 '+ev.covered.size+'/'+ev.detected.length+' · V3 匹配 '+vv.matched.length+'/'+vv.detected.length+icon('info')+'</button>';
  $('match').onclick=matches;
  $('activeFilter').hidden=true;
  $('filter').disabled=true;
  $('save').disabled=false;
  $('report').disabled=false;
  $('footer').hidden=true;

  const c=cmp.counts;
  const matchedPct=c.v3?100*c.matched/c.v3:0;
  const rho=cmp.spearman.rho;
  const dirPct=cmp.direction.n?100*cmp.direction.ratio:null;
  const roleNote=state.tissue?'当前 EVChat 已按组织「'+esc(tissues[state.tissue]||state.tissue)+'」重新排名；targeting_V3 无组织分层，保持不变。':'当前为全图谱范围。';
  const tiles=[
    ['参考细胞', c.ev+' <small>vs</small> '+c.v3, 'EVChat 656 类 / targeting_V3 154 类'+(state.tissue?'（当前范围 '+c.ev+' / '+c.v3+'）':'')],
    ['可匹配共有细胞', String(c.matched), '跨图谱对照表覆盖 '+c.mappedTable+' 类 · 占当前 V3 '+(c.v3?matchedPct.toFixed(1):'0.0')+'%'],
    ['Top-'+cmp.topK+' 重叠', cmp.topKOverlap.count+' / '+cmp.topK, '全量 Top-'+cmp.topK+' 重合 '+(100*cmp.topKOverlap.ratio).toFixed(1)+'% · 匹配集内 '+cmp.matchedTopK.count+'/'+cmp.matchedTopK.size+' ('+(100*cmp.matchedTopK.ratio).toFixed(1)+'%)'],
    ['Spearman 秩相关', rho==null?'—':'ρ = '+rho.toFixed(3), '仅在可匹配共有细胞中计算（n = '+cmp.spearman.n+'）'],
    ['方向一致性', dirPct==null?'—':dirPct.toFixed(1)+'%', cmp.direction.agreement+' / '+cmp.direction.n+' 相对各自中位数同向'],
    ['跨图谱对照覆盖', c.mappedTable+' / 154', '探索性人工名称对照，仅用于匹配统计']
  ];
  const lineageRows=cmp.lineageDist.map(x=>
    '<div class="ldRow"><span>'+esc(x.cn)+'</span>'+
    '<div class="ldBars"><span class="ev" title="EVChat '+x.ev+' 类 ('+x.evPct.toFixed(1)+'%)"><i style="width:'+x.evPct.toFixed(1)+'%"></i></span>'+
    '<span class="v3" title="targeting_V3 '+x.v3+' 类 ('+x.v3Pct.toFixed(1)+'%)"><i style="width:'+x.v3Pct.toFixed(1)+'%"></i></span></div>'+
    '<span class="ldNums">'+x.ev+' / '+x.v3+'</span></div>').join('');

  const notes=[];
  if(state.tissue)notes.push(roleNote);
  notes.push('ΔP = 另一模型百分位 − 本模型百分位（正数表示该细胞在另一模型相对更靠前）；百分位 100 为最佳。');
  if(state.keyword||state.lineage)notes.push('搜索与谱系筛选只影响下方表格显示，不改变名次与上方摘要（摘要按当前全量结果计算）；Top-K 重叠按两模型各自全量 Top-'+cmp.topK+' 统计。');
  notes.push('跨图谱细胞名称对照为基于名称与注释语义的探索性人工映射，仅用于共有细胞与秩相关统计；未映射细胞在表格中显示“未映射”，不计入相关性与重叠统计。');

  $('list').innerHTML='<div class="cmpWrap">'+
    '<div class="cmpWarn" role="note"><strong>不可直接比较原始分数绝对值</strong>两模型参考细胞范围（EVChat 656 类 vs targeting_V3 154 类）与分数含义不同，只能比较排名 / 百分位 / 方向。</div>'+
    '<section class="summaryCard" aria-label="双模型对比摘要">'+
      '<div class="summaryHead"><h3>双模型摘要</h3><small>基于当前模型全量结果 · Top-K = '+cmp.topK+'</small></div>'+
      '<div class="statGrid">'+tiles.map(t=>'<div class="statTile"><span class="k">'+esc(t[0])+'</span><span class="v">'+t[1]+'</span><span class="s">'+esc(t[2])+'</span></div>').join('')+'</div>'+
      '<div class="lineageBlock"><div class="lineageHead"><span>谱系分布 <small style="font-weight:400;color:#7e929d">（EVChat / targeting_V3 细胞数）</small></span>'+
        '<span class="legend"><span><i style="background:#0b9a8b"></i>EVChat</span><span><i style="background:#d68a4f"></i>targeting_V3</span></span></div>'+
        lineageRows+'</div>'+
    '</section>'+
    '<div class="cmpTables">'+compareTableHTML('EVChat',evSlice,evFiltered.length)+compareTableHTML('targeting_V3',v3Slice,v3Filtered.length)+'</div>'+
    '<div class="cmpNote">'+notes.map(esc).join('<br>')+'</div>'+
  '</div>';
}

/* ---------------- dialogs: matches / filters / cell info ---------------- */
function matches(){
  const ev=state.results.EVChat,vv=state.results.targeting_V3;
  let html='';
  if(ev){
    const missed=ev.detected.filter(g=>!ev.covered.has(g));
    html+='<h3>EVChat 匹配 '+ev.covered.size+' / '+ev.detected.length+' 个输入蛋白</h3>'+
      '<p class="match-list">'+esc([...ev.covered].join(' · ')||'（无）')+'</p>'+
      (missed.length?'<h3>EVChat 未匹配（'+missed.length+'）</h3><p class="match-list">'+esc(missed.join(' · '))+'</p>':'')+
      '<p class="note">分母为输入的正丰度/等权蛋白数。模型先在完整样本内计算丰度百分位，再排除牛血清同源基因。需要多个亚基的配体须同时满足各亚基条件。未匹配不等于没有生物学作用。</p>';
  }
  if(vv){
    const missed=vv.detected.filter(g=>!vv.covered.has(g));
    html+='<h3>targeting_V3 匹配 '+vv.matched.length+' / '+vv.detected.length+' 个输入蛋白</h3>'+
      '<p class="match-list">'+esc(vv.matched.join(' · ')||'（无）')+'</p>'+
      (missed.length?'<h3>targeting_V3 未匹配（'+missed.length+'）</h3><p class="match-list">'+esc(missed.join(' · '))+'</p>':'')+
      '<p class="note">只使用与模型配体库匹配且检出的蛋白；丰度大小只用于判断是否检出。未匹配不等于没有生物学作用，覆盖较少时请谨慎解读名次。</p>';
  }
  modal('蛋白匹配情况',html||'<p class="note">暂无结果。</p>');
}
function cellInfo(row,model){
  const s=state.results[model];
  if(!s)return;
  const isV3=model==='targeting_V3';
  const fullLen=isV3?s.rows.length:s.currentRows.length;
  const note=isV3?
    '基于 HPA 单细胞表达参考，与其余 '+(s.rows.length-1)+' 类细胞两两比较后取平均胜分。':
    (state.tissue?'使用'+tissues[state.tissue]+'组织中的参考表达。':'全图谱中按 '+row.groups.length+' 个组织来源等权汇总。');
  const gaps=isV3?v3.d.provenance.unreportedReceptors[row.name]:null;
  const vals=!isV3&&row.values?
    '<div class="drStats" style="margin:8px 0 4px"><div class="drStat"><span>相容性 Z</span><b>'+fmt(row.values[0],3)+'</b></div><div class="drStat"><span>可用性 A</span><b>'+fmt(row.values[1],5)+'</b></div><div class="drStat"><span>配体平衡 B</span><b>'+fmt(row.values[2],5)+'</b></div><div class="drStat"><span>平衡 Z</span><b>'+fmt(row.values[3],3)+'</b></div></div>':'';
  modal(row.cn,'<p lang="en">'+esc(row.name)+'</p><p class="big">第 '+row.rank+' 名 / '+fullLen+' 类</p>'+
    '<p>'+esc(model)+' · '+(isV3?'组内相对胜分':'相容性 Z 分数')+' '+fmt(row.score,isV3?4:3)+'</p>'+vals+
    '<p>'+esc(note)+'</p>'+(gaps?'<p>该细胞缺少 '+gaps.length+' 个受体的表达记录，计算时已跳过。</p>':'')+
    (!isV3?'<p>参考组织包括'+esc(row.groups.map(i=>tissues[ref.tissues[i]]).join('、'))+'。</p>':'')+
    '<p class="note">只适合在同一模型和参考范围内比较相对名次。实际结合与摄取仍需实测验证。</p>',
    '<button class="ghost push" id="deriveFromCell">查看推导</button><button id="done" class="primary">完成</button>');
  $('done').onclick=close;
  $('deriveFromCell').onclick=()=>{close();openDrawer(model,row.name);};
}
function filters(){
  const model=activeView()==='targeting_V3'?'targeting_V3':'EVChat';
  const selections=map=>Object.entries(map).map(([k,v])=>option(k,v)).join('');
  modal('筛选受体细胞',
    '<div class="field"><label for="keyword">细胞名称</label><input id="keyword" type="search" placeholder="中英文均可，多个关键词用逗号分隔" maxlength="200" autocomplete="off"></div>'+
    (model==='EVChat'?'<div class="field"><label for="tissue">参考组织</label><select id="tissue">'+option('','全部组织')+selections(tissues)+'</select></div>'+
    '<div class="field"><label for="lineage">细胞谱系</label><select id="lineage">'+option('','全部谱系')+selections(lineages)+'</select></div>':'')+
    '<p class="note">'+(model==='targeting_V3'?'输入关键词筛选 HPA 参考细胞，保留 154 类细胞中的原名次。':'切换组织会在该组织内重新排名。名称和谱系只筛选显示内容，保留所选范围中的名次。')+'</p>',
    '<button class="push" id="reset">重置</button><button class="primary" id="apply">应用筛选</button>');
  $('keyword').value=state.keyword;
  if(model==='EVChat'){$('tissue').value=state.tissue;$('lineage').value=state.lineage;}
  $('reset').onclick=()=>{clearFilters();syncCompareControls();update();close();};
  $('apply').onclick=()=>{
    state.keyword=$('keyword').value.trim();
    state.tissue=$('tissue')?.value||'';state.lineage=$('lineage')?.value||'';
    syncCompareControls();state.page=0;update();close();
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
    if(!gene||/^(?:nan|na|n\/a)$/i.test(gene))continue;
    put(map,gene,row[j],true);
  }
  ok(map.size,'表格中没有可读的基因符号。');
  return map;
}
function upload(){
  modal('导入蛋白表格',
    '<p>选择 CSV 或 TSV，包含一列人类基因符号和一列或多列蛋白丰度。只有蛋白名时，可直接切换到“选择预设特征”或在首页粘贴。</p>'+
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
      clearFilters();syncCompareControls();synced(map);close();run();
    }catch(e){alertDialog(e.message);}
  };
}
function changeSample(){
  const {t,gi}=state.batch,j=+$('sample').value;
  state.label=t.headers[j];
  try{synced(readColumn(t,gi,j));run();}
  catch(e){synced(new Map());warn(e.message);clearResult();}
}

/* ---------------- derivation drawer ---------------- */
function getEvExplain(evResult,cellRow,tissue){
  let cache=evExplainCache.get(evResult.sample);
  if(!cache){cache=new Map();evExplainCache.set(evResult.sample,cache);}
  const key=cellRow.name+'|'+(tissue||'');
  if(!cache.has(key))cache.set(key,eng.explainCell(evResult.sample,ref,cellRow,tissue||''));
  return cache.get(key);
}
function getV3Explain(v3Result,cellName){
  let cache=v3ExplainCache.get(v3Result);
  if(!cache){cache=new Map();v3ExplainCache.set(v3Result,cache);}
  if(!cache.has(cellName))cache.set(cellName,V3.explain(v3Result,v3,cellName));
  return cache.get(cellName);
}
function openDrawer(model,cellName){
  const ev=state.results.EVChat,vv=state.results.targeting_V3;
  let evName=null,v3Name=null,cn='',lineage='';
  if(model==='EVChat'){
    if(!ev)return;
    const row=ev.allRows.find(r=>r.name===cellName)||ev.currentRows.find(r=>r.name===cellName);
    if(!row)return;
    evName=row.name;cn=row.cn;lineage=row.lineage;
    const mapped=crosswalk.maps&&Object.keys(crosswalk.maps).find(k=>crosswalk.maps[k]===evName);
    v3Name=mapped||null;
    if(v3Name&&vv&&!vv.rows.some(r=>r.name===v3Name))v3Name=null;
  }else{
    if(!vv)return;
    const row=vv.rows.find(r=>r.name===cellName);
    if(!row)return;
    v3Name=row.name;cn=row.cn;lineage=row.lineage||'Other';
    evName=row.evMatch||null;
    if(evName&&ev&&!ev.allRows.some(r=>r.name===evName))evName=null;
  }
  state.drawer={evName,v3Name,cn,lineage,tab:model};
  renderDrawer();
  $('drawer').hidden=false;$('drawerBackdrop').hidden=false;
  document.body.classList.add('drawerOpen');
  $('drawerBody').scrollTop=0;
  $('drawerClose').focus();
}
function closeDrawer(){
  if($('drawer').hidden)return;
  $('drawer').hidden=true;$('drawerBackdrop').hidden=true;
  document.body.classList.remove('drawerOpen');
}
function renderDrawer(){
  const d=state.drawer;if(!d)return;
  const ev=state.results.EVChat,vv=state.results.targeting_V3;
  const avail=[];
  if(ev&&d.evName)avail.push('EVChat');
  if(vv&&d.v3Name)avail.push('targeting_V3');
  if(!avail.length){$('drawerTitle').textContent=d.cn||'推导过程';$('drawerSub').textContent='';$('drawerTabs').innerHTML='';$('drawerBody').innerHTML='<div class="drEmpty">当前结果中没有该细胞可用的推导数据。</div>';return;}
  if(!avail.includes(d.tab))d.tab=avail[0];
  const activeRow=d.tab==='EVChat'?ev.allRows.find(r=>r.name===d.evName):vv.rows.find(r=>r.name===d.v3Name);
  const en=d.tab==='EVChat'?d.evName:d.v3Name;
  $('drawerTitle').textContent=(activeRow&&activeRow.cn)||d.cn||en;
  const subParts=[en,'谱系：'+(lineages[d.lineage]||d.lineage||'—')];
  if(ev&&vv&&avail.length===1)subParts.push('另一模型未在跨图谱对照中收录该细胞');
  else if(avail.length>1)subParts.push('跨图谱对照：EVChat ↔ targeting_V3');
  $('drawerSub').textContent=subParts.join(' · ');
  $('drawerTabs').innerHTML=avail.map(m=>'<button type="button" role="tab" data-dtab="'+m+'" aria-selected="'+(d.tab===m)+'">'+m+' 推导</button>').join('');
  $('drawerBody').innerHTML=d.tab==='EVChat'?renderEvDerivation(d.evName):renderV3Derivation(d.v3Name);
}
function tableHTML(headers,rows,opts={}){
  return '<div class="drTableWrap"><table class="drTable"><thead><tr>'+headers.map(h=>'<th'+(h.num?' class="num"':'')+'>'+h.label+'</th>').join('')+'</tr></thead><tbody>'+
    (rows.length?rows.join(''):'<tr><td colspan="'+headers.length+'" class="num" style="color:#8799a4">（无）</td></tr>')+'</tbody></table></div>';
}
function renderEvDerivation(evName){
  const ev=state.results.EVChat;
  if(!ev)return '<div class="drEmpty">EVChat 结果不可用。</div>';
  const cellRow=ev.allRows.find(r=>r.name===evName);
  if(!cellRow)return '<div class="drEmpty">该细胞不在 EVChat 参考范围内。</div>';
  const tissueRequested=state.tissue||'';
  const tissue=tissueRequested&&cellRow.groups.some(g=>ref.tissues[g]===tissueRequested)?tissueRequested:'';
  const ex=getEvExplain(ev,cellRow,tissue);
  const sample=ev.sample,st=sample.stats;
  const values=(tissue&&ex.tissueValues)?ex.tissueValues:ex.values;
  const overall=cellRow.values;
  const tissueRow=tissue?ev.currentRows.find(r=>r.name===evName):null;
  const rankLine=tissue&&tissueRow?('当前组织第 '+tissueRow.rank+' 名 / '+ev.currentRows.length+' 类；全图谱第 '+cellRow.rank+' 名 / '+ev.allRows.length+' 类'):('全图谱第 '+cellRow.rank+' 名 / '+ev.allRows.length+' 类');
  const scopeLine=tissue?('当前按组织「'+(tissues[tissue]||tissue)+'」计算四指标与贡献；下方组织表列出各组织值及全图谱等权平均。'):(tissueRequested?'所选组织不包含该细胞，以下按全图谱等权平均显示。':'全图谱：同一细胞类型在各参考组织的分数等权平均。');
  const ligandInfo=evMatchedLigandRows(ev);
  const ligRows=ligandInfo.rows.map(r=>'<tr><td>'+esc(r.ligand)+(r.complex?' <span class="badge complex">复合物</span>':'')+'</td><td class="num">'+r.percentile.toFixed(3)+'</td><td class="num">'+fmt(r.u,3)+'</td><td class="num">'+r.coverage+'</td></tr>');
  const hitPairs=ex.allPairs.filter(p=>p.matched).sort((a,b)=>Math.abs(b.contribZ)-Math.abs(a.contribZ));
  const pairRows=hitPairs.map(p=>'<tr><td>'+esc(p.ligand)+'</td><td>'+esc(p.receptor)+'</td><td class="num">'+p.x.toFixed(3)+'</td><td class="num">'+fmt(p.u,3)+'</td><td class="num">'+fmtSigned(p.contribZ,4)+'</td><td class="num">'+fmtSigned(p.contribA,5)+'</td></tr>');
  const topLigRows=ex.balanced.topLigands.map(p=>'<tr><td>'+esc(p.ligand)+'</td><td class="num">'+p.x.toFixed(3)+'</td><td class="num">'+fmt(p.u,3)+'</td><td class="num">'+fmt(p.z,3)+'</td><td class="num '+(p.contribZ<0?'neg':'pos')+'">'+fmtSigned(p.contribZ,4)+'</td></tr>');
  const topPairRows=ex.standard.topPairs.map(p=>'<tr><td>'+esc(p.ligand)+'</td><td>'+esc(p.receptor)+'</td><td class="num">'+p.x.toFixed(3)+'</td><td class="num">'+fmt(p.u,3)+'</td><td class="num">'+fmt(p.z,3)+'</td><td class="num '+(p.contribZ<0?'neg':'pos')+'">'+fmtSigned(p.contribZ,4)+'</td><td class="num">'+fmtSigned(p.contribA,5)+'</td></tr>');
  const bgLigRows=ex.balanced.topBackground.map(p=>'<tr><td>'+esc(p.ligand)+'</td><td class="num">0.000</td><td class="num">'+fmt(p.u,3)+'</td><td class="num">'+fmt(p.z,3)+'</td><td class="num '+(p.contribZ<0?'neg':'pos')+'">'+fmtSigned(p.contribZ,4)+'</td></tr>');
  const groupRows=ex.groups.map(g=>'<tr class="'+(tissue&&g.tissue===tissue?'hot':'')+'"><td>'+esc(tissues[g.tissue]||g.tissue)+'</td>'+
    [0,1,2,3].map((m,i)=>'<td class="num">'+fmt(g.values[i],m===1||m===2?5:3)+'</td>').join('')+'</tr>').join('')+
    '<tr><td><strong>全图谱平均</strong></td>'+[0,1,2,3].map((m,i)=>'<td class="num"><strong>'+fmt(overall[i],m===1||m===2?5:3)+'</strong></td>').join('')+'</tr>';
  const skipped=st.skipped?' · 跳过 '+st.skipped:'';
  const amb=st.ambiguous?' · 含多基因 '+st.ambiguous:'';
  return ''+
  '<section class="drSec"><h3>所选细胞四指标 <small>'+esc(rankLine)+'</small></h3>'+
    '<div class="metricGrid"><div class="drStat"><span>相容性 Z</span><b>'+fmt(values[0],3)+'</b></div>'+
    '<div class="drStat"><span>可用性 A</span><b>'+fmt(values[1],5)+'</b></div>'+
    '<div class="drStat"><span>配体平衡 B</span><b>'+fmt(values[2],5)+'</b></div>'+
    '<div class="drStat"><span>平衡 Z</span><b>'+fmt(values[3],3)+'</b></div></div>'+
    '<p class="drSub">'+esc(scopeLine)+'</p></section>'+

  '<section class="drSec"><h3>输入解析统计 <small>EVChat 固定参考 · P = 799 互作对</small></h3>'+
    '<div class="drStats">'+
      '<div class="drStat"><span>输入总行</span><b>'+count(st.rows)+'</b></div>'+
      '<div class="drStat"><span>重复记录</span><b>'+count(st.duplicates)+amb+skipped+'</b></div>'+
      '<div class="drStat"><span>去重后基因</span><b>'+count(st.genes)+'</b></div>'+
      '<div class="drStat"><span>正丰度检出</span><b>'+count(st.detected)+'</b></div>'+
      '<div class="drStat"><span>未检出/零值</span><b>'+count(st.zeros)+'</b></div>'+
      '<div class="drStat"><span>缺失值</span><b>'+count(st.missing)+'</b></div>'+
      '<div class="drStat"><span>牛血清同源排除</span><b>'+count(st.excluded)+'</b></div>'+
      '<div class="drStat"><span>匹配配体</span><b>'+count(st.ligands)+' <small>/ '+ref.ligands.length+'</small></b></div>'+
      '<div class="drStat"><span>覆盖互作对</span><b>'+count(st.interactions)+' <small>/ '+ref.pairs.length+'</small></b></div>'+
    '</div></section>'+

  '<section class="drSec"><h3>匹配配体与权重 <small>共 '+ligandInfo.rows.length+' 个 · 点击按 x 降序</small></h3>'+
    '<p>丰度百分位 x 为该配体在样本正丰度蛋白中的平均秩（0–1）；复合物取各亚基 x 的最小值。覆盖互作对为该配体在 799 个参考互作对中已检出的条目数。</p>'+
    tableHTML([{label:'配体'},{label:'百分位 x',num:true},{label:'平衡 u',num:true},{label:'覆盖互作对',num:true}],ligRows)+
  '</section>'+

  '<section class="drSec"><h3>LR 互作对命中情况 <small>'+hitPairs.length+' / '+ref.pairs.length+' 对命中</small></h3>'+
    '<p>命中表示该互作对的 EV 侧配体已匹配且检出（x &gt; 0）。贡献 Z 为所选细胞中的 <code>u_c × z_ref</code>，贡献 A 为 <code>x_c × a_ref / P</code>。</p>'+
    tableHTML([{label:'配体'},{label:'受体复合物'},{label:'x',num:true},{label:'u',num:true},{label:'贡献 Z',num:true},{label:'贡献 A',num:true}],pairRows)+
  '</section>'+

  '<section class="drSec"><h3>所选细胞 top 贡献配体 / 互作对 <small>锚定 '+esc(cellRow.cn)+'</small></h3>'+
    '<p><b>配体平衡模型（P = 205，每配体等权）</b>：按 |贡献 Z| 排序的 top 配体。</p>'+
    tableHTML([{label:'配体'},{label:'x',num:true},{label:'u',num:true},{label:'参考 z',num:true},{label:'贡献 Z',num:true}],topLigRows)+
    '<p style="margin-top:8px"><b>标准模型（P = 799）</b>：已检出互作对中 |贡献 Z| 最大的条目。</p>'+
    tableHTML([{label:'配体'},{label:'受体'},{label:'x',num:true},{label:'u',num:true},{label:'参考 z',num:true},{label:'贡献 Z',num:true},{label:'贡献 A',num:true}],topPairRows)+
    '<p class="drSub">分解校验：已检出对贡献合计（标准 Z）'+fmtSigned(ex.standard.matchedZ,4)+'；背景项（x=0，共 '+(ex.counts.pStd-ex.counts.matchedPairs)+' 对）合计 '+fmtSigned(ex.standard.backgroundZ,4)+'；总计 '+fmtSigned(ex.standard.sumZ,4)+' = 相容性 Z '+fmt(values[0],3)+'。A 仅来自检出项，合计 '+fmt(ex.standard.sumA,5)+' = A '+fmt(values[1],5)+'。平衡模型：检出项合计 '+fmtSigned(ex.balanced.matchedZ,4)+'，背景项合计 '+fmtSigned(ex.balanced.backgroundZ,4)+'，总计 '+fmtSigned(ex.balanced.sumZ,4)+' = 平衡 Z '+fmt(values[3],3)+'。</p>'+
    '<details class="drDetails"><summary>背景贡献（x=0 项，前 5；来自 u 的中心化）</summary>'+
    tableHTML([{label:'配体'},{label:'x',num:true},{label:'u',num:true},{label:'参考 z',num:true},{label:'贡献 Z',num:true}],bgLigRows)+'</details>'+
  '</section>'+

  '<section class="drSec"><h3>公式与类别聚合过程</h3>'+
    '<div class="formula"><b>1. 样本内丰度百分位</b>：正丰度蛋白按丰度升序取平均秩，<code>x = rank / (2N)</code> 归一化到 0–1；互作对的配体值 <code>x_c = min(亚基 x)</code>（未匹配/未检出为 0）。<br>'+
    '<b>2. 标准化</b>：<code>u_c = center( clamp((x_c − μ_c)/σ_c, −3, 3) )</code>，在全部 P 个互作对内中心化并缩放到单位范数；μ、σ 来自 108 份 EV 参考谱。<br>'+
    '<b>3. 相容性 Z</b>：<code>Z_r = Σ_{c=1}^{P} u_c · z_{r,c} = √(P−1) · cor(u, z_r)</code>，P = 799；z_r 为参考受体向量。<br>'+
    '<b>4. 可用性 A</b>：<code>A_r = (1/P) Σ_{c=1}^{P} x_c · a_{r,c}</code>，a_r 为参考受体表达向量。<br>'+
    '<b>5. 平衡版 B / 平衡 Z</b>：按 205 种独立配体等权（P = 205）重复步骤 2–4。GDF15 等单配体不会因关联多个受体而被重复加权。<br>'+
    '<b>6. 类别聚合</b>：先对 2,113 个“组织 × 细胞类型”组合独立计分 → 同一细胞类型跨组织等权平均 → 656 类细胞按相容性 Z 降序排名。切换参考组织时仅使用该组织的分数重新排名。</div>'+
    '<p><b>该细胞的类别聚合明细</b>（组织组 → 细胞类型平均）：</p>'+
    tableHTML([{label:'参考组织'},{label:'相容性 Z',num:true},{label:'可用性 A',num:true},{label:'平衡 B',num:true},{label:'平衡 Z',num:true}],ex.groups.map((g,idx)=>'<tr class="'+(tissue&&g.tissue===tissue?'hot':'')+'"><td>'+esc(tissues[g.tissue]||g.tissue)+'</td>'+[0,1,2,3].map((m,i)=>'<td class="num">'+fmt(g.values[i],m===1||m===2?5:3)+'</td>').join('')+'</tr>').concat(['<tr><td><strong>全图谱平均</strong></td>'+[0,1,2,3].map((m,i)=>'<td class="num"><strong>'+fmt(overall[i],m===1||m===2?5:3)+'</strong></td>').join('')+'</tr>']))+
  '</section>'+

  '<section class="drSec"><h3>方法局限</h3><div class="limitNote">EVChat 使用固定的 Hoshino 108 份 EV 参考谱 × CELLxGENE Census 健康人图谱，覆盖 656 类细胞与 30 个组织来源；输入为蛋白丰度秩（等权时为检出/非检出秩），受体端是参考单细胞转录本表达而非膜蛋白丰度。Z / A / B 只表示配体–受体模式的相对相容性或可用性，不是统计学显著性，也不代表真实结合、摄取或功能递送率；蛋白组无法单独证明配体在 EV 膜表面可接触。</div></section>';
}
function fmtRawFeature(v){
  if(v==null)return '缺失（中性）';
  const a=Math.abs(v);
  if(a>=100)return (+v.toFixed(1)).toLocaleString('en-US',{maximumFractionDigits:1});
  if(a>=1)return v.toFixed(3);
  return v.toFixed(4);
}
function renderV3Derivation(v3Name){
  const vv=state.results.targeting_V3;
  if(!vv)return '<div class="drEmpty">targeting_V3 结果不可用。</div>';
  const row=vv.rows.find(r=>r.name===v3Name);
  if(!row)return '<div class="drEmpty">该细胞不在 targeting_V3 参考范围内。</div>';
  const ex=getV3Explain(vv,v3Name);
  const featureRows=ex.features.map(f=>{
    const meta=v3FeatureMeta[f.key]||{cn:f.key,desc:''};
    const isMissing=f.raw==null;
    return '<tr'+(f.key==='mechanism_prior'?' class="hot"':'')+'><td class="featCell" title="'+esc(meta.desc)+'"><strong>'+esc(f.key)+'</strong><br><span class="muted" style="font-size:10.5px">'+esc(meta.cn)+'</span></td>'+
      '<td class="num">'+esc(fmtRawFeature(f.raw))+'</td>'+
      '<td class="num">'+(isMissing?'—':fmt(f.standardized,3))+'</td>'+
      '<td class="num">'+fmt(f.coef,4)+'</td>'+
      '<td class="num">'+fmt(f.weight,4)+'</td>'+
      '<td class="num">'+f.higher+' / '+f.lower+' / '+f.equal+' / '+f.missing+'</td>'+
      '<td class="num">'+fmt(f.signMean,3)+'</td>'+
      '<td class="num '+(f.contribution<0?'neg':f.contribution>0?'pos':'')+'">'+fmtSigned(f.contribution,4)+'</td></tr>';
  }).join('');
  const matchedChips=vv.matched.map(g=>'<span class="drChip">'+esc(g)+'</span>').join('');
  const featureDefs=Object.entries(v3FeatureMeta).map(([k,m])=>'<li><code>'+k+'</code>（'+esc(m.cn)+'）：'+esc(m.desc)+'</li>').join('');
  const missingPrior=ex.features.find(f=>f.key==='mechanism_prior');
  return ''+
  '<section class="drSec"><h3>所选细胞概览 <small>第 '+row.rank+' 名 / '+vv.rows.length+' 类</small></h3>'+
    '<div class="metricGrid" style="grid-template-columns:repeat(3,minmax(0,1fr))">'+
      '<div class="drStat"><span>组内相对胜分</span><b>'+fmt(row.score,4)+'</b></div>'+
      '<div class="drStat"><span>两两胜 / 负 / 平</span><b>'+ex.wins+' / '+ex.losses+' / '+ex.ties+'</b></div>'+
      '<div class="drStat"><span>平均 logit</span><b>'+fmtSigned(ex.avgLogit,4)+'</b></div>'+
    '</div>'+
    '<p class="drSub">对另外 '+(vv.rows.length-1)+' 类细胞逐一比较：模型输出胜分 = 平均两两胜率 = '+fmt(ex.avgWinRate,4)+'（校验一致：'+fmt(ex.recomputedWinScore,4)+'）。</p></section>'+

  '<section class="drSec"><h3>命中配体列表（matched） <small>'+vv.matched.length+' / '+v3.d.ligands.length+' 个 supported 配体 · '+v3.d.receptors.length+' 个模型受体</small></h3>'+
    '<div class="drChips">'+(matchedChips||'<span class="muted">（无）</span>')+'</div>'+
    '<p class="drSub">输入只使用“是否检出”（丰度 &gt; 0 或等权名单）；丰度数值大小不进入 V3 特征。</p></section>'+

  '<section class="drSec"><h3>该细胞 7 个特征原始值、标准化与成对比较贡献</h3>'+
    '<div class="drTableWrap" style="max-height:none"><table class="drTable"><thead><tr><th>特征</th><th class="num">原始值</th><th class="num">标准化 z</th><th class="num">系数 coef</th><th class="num">coef/scale</th><th class="num">高于/低于/相等/缺失</th><th class="num">方向均值</th><th class="num">平均 logit 贡献</th></tr></thead><tbody>'+featureRows+'</tbody></table></div>'+
    '<p class="drSub">标准化：<code>z_k = (x_k − mean_k) / scale_k</code>。方向均值为该细胞相对其余 '+(vv.rows.length-1)+' 类细胞的 <code>mean(sign(x_a,k − x_b,k))</code>；“高于/低于/相等/缺失”统计对手数量。'+
    (missingPrior&&missingPrior.raw==null?' 当前为基因列表输入，<b>mechanism_prior 缺失</b>：sign 项记为 0，因此 contributes = 0（中性）。':'')+'</p></section>'+

  '<section class="drSec"><h3>配对胜率说明与公式</h3>'+
    '<div class="formula"><b>1. 成对 logistic 比较</b>：对细胞 a 与 b，<br><code>logit(a,b) = intercept + Σ_k coef_k · (sign(x_{a,k} − x_{b,k}) − mean_k) / scale_k</code><br><code>p(a ≻ b) = 1 / (1 + e^{−logit(a,b)})</code>；某一特征缺失时（如基因列表的 mechanism_prior）该特征方向项为 0。<br>'+
    '<b>2. 组内相对胜分</b>：<code>S_a = (1/(N−1)) Σ_{b≠a} p(a ≻ b)</code>，N = '+vv.rows.length+'；只在本模型 154 类参考细胞内部比较，不是绝对结合概率。<br>'+
    '<b>3. 平均 logit 分解</b>：<code>meanLogit_a = intercept + Σ_k coef_k · (mean_b sign(x_{a,k} − x_{b,k}) − mean_k) / scale_k</code>。'+
    '本细胞：intercept '+fmtSigned(ex.intercept,4)+' + 特征贡献合计 '+fmtSigned(ex.sumContribution,4)+' = '+fmtSigned(ex.avgLogit,4)+'（与平均 logit 一致）。注意平均胜率是 sigmoid 的平均，不等于 sigmoid(平均 logit)。</div>'+
    '<details class="drDetails"><summary>7 个特征定义</summary><ul style="margin:6px 0 0;padding-left:18px;color:#48616d;font-size:12px;line-height:1.75">'+featureDefs+'</ul></details>'+
  '</section>'+

  '<section class="drSec"><h3>方法局限</h3><div class="limitNote">targeting_V3 使用项目冻结的 hybrid_v1（7 特征 + GNN 配体-受体配对分数 + 已知 LR 边），参考为 HPA v25.1 单细胞 154 类；输入为基因列表时只看检出，mechanism_prior 缺失按中性处理。组内相对胜分仅适合与同模型、同参考范围的结果比较，不能解读为真实结合率、摄取率或功能递送率；GNN 配对分数来自模型预测，并非实测亲和力。</div></section>';
}
function evMatchedLigandRows(evResult){
  const sample=evResult.sample,std=sample.parts.standard,bal=sample.parts.balanced;
  const pairCounts=new Map();
  for(let c=0;c<ref.pairs.length;c++){
    if(!(std.x[c]>0))continue;
    const lig=ref.pairs[c];
    pairCounts.set(lig,(pairCounts.get(lig)||0)+1);
  }
  const rows=[];
  for(let i=0;i<ref.ligands.length;i++){
    const g=ref.ligands[i];
    if(!(bal.x[i]>0))continue;
    rows.push({ligand:g,percentile:bal.x[i],u:bal.u[i],coverage:pairCounts.get(g)||0,complex:g.includes('+')});
  }
  rows.sort((a,b)=>b.percentile-a.percentile||b.coverage-a.coverage||a.ligand.localeCompare(b.ligand));
  return {rows};
}

/* ---------------- export: CSV, report ---------------- */
function downloadCsvModel(model){
  const result=state.results[model];
  if(!result)return;
  const isV3=model==='targeting_V3';
  const full=isV3?result.rows:result.currentRows;
  const list=filterRows(full);
  const input=isV3?'detected_proteins':result.isEqual?'equal_weight_exploratory':'abundance';
  const label=(state.lastRun&&state.lastRun.payloadSummary.label)||result.label||state.label;
  const rows=[['rank','recipient_zh','recipient_category','score','metric','model','reference','scope','panel_size','sample','input_mode','matched_genes','positive_genes','artifact_sha256']];
  for(const r of list){
    rows.push([r.rank,r.cn,r.name,r.score,isV3?'within_panel_relative_win_score':'Z_frozen',model,
      isV3?'HPA_v25.1_single_cell_type':'hoshino108_x_census_healthy_signal',isV3?'all':(state.tissue||'all'),
      full.length,label,input+(isV3&&result.isEqual?'_equal_weight_exploratory':''),
      result.covered.size,result.detected.length,result.hash]);
  }
  const filename=String(label).replace(/[^\p{L}\p{N}_.-]/gu,'_').slice(0,58);
  download(model+'_'+filename+'_'+(isV3?'all':(state.tissue||'all'))+'_排名.csv',eng.csv(rows),'text/csv;charset=utf-8');
  toast('已导出 CSV。提示：刷新或关闭页面会清空当前输入与结果。');
}
function save(){
  const view=activeView();
  if(state.model==='dual'&&view==='compare'){
    const ev=state.results.EVChat,vv=state.results.targeting_V3;
    modal('导出单模型 CSV 排名',
      '<p>当前为双模型对比视图。请选择要导出的模型；导出内容为当前筛选后的全部行（不受 Top-K 限制）。</p>'+
      '<p class="note">提示：当前输入仅保存在本页内存，刷新或关闭页面会清空，请先导出所需结果。</p>',
      '<button class="push" id="cancel">取消</button>'+
      (ev?'<button id="csvEV" class="primary">EVChat CSV（'+filterRows(ev.currentRows).length+' 行）</button>':'')+
      (vv?'<button id="csvV3" class="primary">targeting_V3 CSV（'+filterRows(vv.rows).length+' 行）</button>':''));
    $('cancel').onclick=close;
    if($('csvEV'))$('csvEV').onclick=()=>{downloadCsvModel('EVChat');close();};
    if($('csvV3'))$('csvV3').onclick=()=>{downloadCsvModel('targeting_V3');close();};
    return;
  }
  downloadCsvModel(view);
}
function collectReport(){
  const ev=state.results.EVChat,vv=state.results.targeting_V3,cmp=state.compare,lr=state.lastRun;
  const input=lr?{mode:lr.payloadSummary.inputModeLabel,source:lr.payloadSummary.source,label:lr.payloadSummary.label,
    description:lr.payloadSummary.description,genes:lr.payloadSummary.genes.slice(),isEqual:lr.payloadSummary.isEqual,
    proteinCount:lr.payloadSummary.genes.length,detectedCount:lr.payloadSummary.detected}:null;
  const settings={modelMode:state.model==='dual'?'双模型对比':state.model,topK:state.topK,
    keyword:state.keyword,lineage:state.lineage?lineages[state.lineage]:'',lineageKey:state.lineage,
    tissue:state.tissue?tissues[state.tissue]:'',tissueKey:state.tissue};
  let tables=null;
  if(cmp&&ev&&vv){
    const evFiltered=filterRows(ev.currentRows),v3Filtered=filterRows(vv.rows);
    tables={
      evFilteredCount:evFiltered.length,v3FilteredCount:v3Filtered.length,
      EVChat:evFiltered.slice(0,state.topK).map(r=>{const i=cmp.evInfo.get(r.name)||{};return {rank:r.rank,cn:r.cn,name:r.name,lineage:lineages[r.lineage]||r.lineage,score:r.score,percentile:i.pctEv??null,otherRank:i.mapped&&i.v3Row?i.v3Row.rank:null,otherDeltaPct:i.mapped?i.deltaPct:null};}),
      targeting_V3:v3Filtered.slice(0,state.topK).map(r=>{const i=cmp.v3Info.get(r.name)||{};return {rank:r.rank,cn:r.cn,name:r.name,lineage:lineages[r.lineage]||r.lineage,score:r.score,percentile:i.pctV3??null,otherRank:i.mapped&&i.evRow?i.evRow.rank:null,otherDeltaPct:i.mapped?i.deltaPct:null};})
    };
  }
  const summary=cmp?{counts:cmp.counts,topK:cmp.topK,topKOverlap:{count:cmp.topKOverlap.count,ratio:cmp.topKOverlap.ratio},
    matchedTopK:cmp.matchedTopK,spearman:cmp.spearman,direction:cmp.direction,
    lineageDist:cmp.lineageDist.map(x=>({lineage:x.cn,ev:x.ev,v3:x.v3,evPct:x.evPct,v3Pct:x.v3Pct}))}:null;
  const derivations={};
  if(ev){
    const cells=[ev.allRows[0]];
    if(state.drawer&&state.drawer.evName&&!cells.some(c=>c.name===state.drawer.evName)){
      const r=ev.allRows.find(x=>x.name===state.drawer.evName);if(r)cells.push(r);
    }
    derivations.EVChat={
      inputStats:ev.sample.stats,
      matchedLigands:evMatchedLigandRows(ev).rows.map(r=>({ligand:r.ligand,percentile:r.percentile,coverage:r.coverage})),
      cells:cells.filter(Boolean).map(row=>{
        const ex=getEvExplain(ev,row,'');
        return {cell:row.name,cn:row.cn,rank:row.rank,total:ev.allRows.length,
          values:{compatibilityZ:row.values[0],availabilityA:row.values[1],balancedB:row.values[2],balancedZ:row.values[3]},
          counts:ex.counts,
          matchedZ:ex.standard.matchedZ,backgroundZ:ex.standard.backgroundZ,totalZ:ex.standard.sumZ,
          topLigands:ex.balanced.topLigands.slice(0,5).map(x=>({ligand:x.ligand,x:x.x,u:x.u,contribZ:x.contribZ})),
          topPairs:ex.standard.topPairs.slice(0,5).map(x=>({ligand:x.ligand,receptor:x.receptor,x:x.x,u:x.u,contribZ:x.contribZ}))};
      }),
      limitations:'EVChat：656 类细胞（Hoshino 108 EV 参考 × Census 健康人）；输入蛋白丰度秩 vs 受体参考转录本表达；Z/A/B 表示模式相容性，不代表真实结合/摄取率。'
    };
  }
  if(vv){
    const cells=[vv.rows[0]];
    if(state.drawer&&state.drawer.v3Name&&!cells.some(c=>c.name===state.drawer.v3Name)){
      const r=vv.rows.find(x=>x.name===state.drawer.v3Name);if(r)cells.push(r);
    }
    derivations.targeting_V3={
      matched:vv.matched.slice(),
      cells:cells.filter(Boolean).map(row=>{
        const ex=getV3Explain(vv,row.name);
        return {cell:row.name,cn:row.cn,rank:row.rank,total:vv.rows.length,winScore:row.score,
          wins:ex.wins,losses:ex.losses,ties:ex.ties,avgLogit:ex.avgLogit,avgWinRate:ex.avgWinRate,
          features:ex.features.map(f=>({key:f.key,raw:f.raw,standardized:f.standardized,coef:f.coef,contribution:f.contribution,higher:f.higher,lower:f.lower,equal:f.equal,missing:f.missing}))};
      }),
      limitations:'targeting_V3：154 类 HPA v25.1 参考细胞、7 特征 + GNN 配对 logistic；组内相对胜分只在同一参考范围内有效，不代表真实结合/摄取率。'
    };
  }
  return {generatedAt:new Date().toLocaleString('zh-CN',{hour12:false}),
    title:'EV 靶向分析 · 双模型对比报告',input,settings,summary,tables,derivations,
    warning:'两模型参考细胞范围与分数含义不同，不可直接比较原始分数绝对值，只能比较排名 / 百分位 / 方向。',
    matchingNote:'跨图谱细胞名称对照为探索性人工映射，仅用于共有细胞与秩相关统计；未映射细胞不计入统计。',
    disclaimer:'仅供科研预筛，排序分数不代表实际结合或摄取率。'};
}
function buildReportHTML(data){
  const e=esc;
  const input=data.input||{};
  const genes=input.genes||[];
  const tables=data.tables;
  const sum=data.summary;
  const style=`
body{font-family:"Segoe UI","Microsoft YaHei","PingFang SC",Arial,sans-serif;color:#17313b;margin:0;background:#f4f7f9;line-height:1.6;font-size:14px}
.rpt{max-width:1040px;margin:0 auto;padding:28px 22px 46px}
header.rptHead{background:#073d42;color:#fff;border-radius:14px;padding:22px 24px;margin-bottom:16px}
header.rptHead h1{margin:0 0 6px;font-size:23px;letter-spacing:-.01em}
header.rptHead p{margin:0;color:#cdeae7;font-size:12.5px}
.warn{background:#fff7e8;border:1px solid #f0d9ad;color:#744c13;border-radius:10px;padding:11px 14px;font-size:13px;margin-bottom:14px}
section.card{background:#fff;border:1px solid #dfe7ea;border-radius:13px;padding:16px 18px;margin-bottom:14px}
h2{font-size:16px;margin:0 0 10px}
h3{font-size:13.5px;margin:14px 0 6px}
p{margin:6px 0;color:#48616d}
.meta{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px}
.tile{border:1px solid #e3ebee;border-radius:9px;background:#fbfdfe;padding:8px 10px}
.tile span{font-size:11px;color:#6d828e;display:block}
.tile b{font-size:16px;color:#153c47}
.tile small{display:block;font-size:11px;color:#7b909b}
table{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px}
th{text-align:left;padding:6px 7px;border-bottom:1px solid #dfe7ea;color:#6e8490;font-weight:600;background:#f7fafb;white-space:nowrap}
td{padding:6px 7px;border-bottom:1px solid #eff3f4;vertical-align:top}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
tr:last-child td{border-bottom:none}
.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.chips{display:flex;flex-wrap:wrap;gap:5px;max-height:170px;overflow:auto}
.chip{background:#eef6f5;color:#26645f;border-radius:5px;padding:2px 6px;font-size:11.5px;font-weight:600}
.note{background:#eef8f6;color:#336660;padding:9px 12px;border-radius:8px;font-size:12px;margin-top:10px}
.limit{background:#fff8ec;border:1px solid #f0dfbf;color:#78531d;padding:9px 12px;border-radius:8px;font-size:12px;margin-top:9px}
code{font-family:"SF Mono",Consolas,Menlo,monospace;font-size:11.5px;background:#eef4f5;border-radius:4px;padding:1px 4px}
.muted{color:#7b909b;font-size:11.5px}
footer.rptFoot{margin-top:18px;font-size:11.5px;color:#78909b;text-align:center}
@media(max-width:760px){.two,.meta{grid-template-columns:1fr}.rpt{padding:16px 12px}}
@media print{body{background:#fff}.rpt{padding:0}section.card{break-inside:avoid}}`;
  const inputGenes=genes.length?genes.map(g=>'<span class="chip">'+e(g)+'</span>').join(''):'<span class="muted">（无）</span>';
  let html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(data.title)+'</title><style>'+style+'</style></head><body><div class="rpt">';
  html+='<header class="rptHead"><h1>'+e(data.title)+'</h1><p>生成时间：'+e(data.generatedAt)+' · 模型模式：'+e(data.settings.modelMode)+' · 浏览器端静态生成</p></header>';
  html+='<div class="warn"><b>重要提示：</b>'+e(data.warning)+'</div>';
  html+='<section class="card"><h2>1. 输入信息</h2>';
  if(data.input){
    html+='<p><b>输入方式：</b>'+e(input.mode||'')+' · <b>来源：</b>'+e(input.label||'')+' · <b>蛋白数：</b>'+e(String(input.proteinCount??genes.length))+' · <b>加权：</b>'+(input.isEqual?'等权':'丰度')+'</p>';
    html+='<p class="muted">'+e(input.description||'')+'</p><div class="chips">'+inputGenes+'</div>';
  }else html+='<p class="muted">无输入记录。</p>';
  html+='<p class="muted">当前视窗筛选：Top-K='+e(String(data.settings.topK))+' · 关键词='+e(data.settings.keyword||'（无）')+' · 谱系='+e(data.settings.lineage||'全部')+' · 组织（EVChat）='+e(data.settings.tissue||'全部')+'</p></section>';

  html+='<section class="card"><h2>2. 双模型对比摘要</h2>';
  if(sum){
    html+='<div class="meta">'+
      '<div class="tile"><span>参考细胞 EVChat / targeting_V3</span><b>'+sum.counts.ev+' / '+sum.counts.v3+'</b></div>'+
      '<div class="tile"><span>可匹配共有细胞</span><b>'+sum.counts.matched+'</b><small>对照表覆盖 '+sum.counts.mappedTable+' 类</small></div>'+
      '<div class="tile"><span>Top-'+sum.topK+' 重叠</span><b>'+sum.topKOverlap.count+' / '+sum.topK+' ('+(100*sum.topKOverlap.ratio).toFixed(1)+'%)</b><small>匹配集内 '+sum.matchedTopK.count+'/'+sum.matchedTopK.size+' ('+(100*sum.matchedTopK.ratio).toFixed(1)+'%)</small></div>'+
      '<div class="tile"><span>Spearman 秩相关</span><b>'+(sum.spearman.rho==null?'—':'ρ = '+sum.spearman.rho.toFixed(3))+'</b><small>n = '+sum.spearman.n+'</small></div>'+
      '<div class="tile"><span>方向一致性</span><b>'+(sum.direction.n?(100*sum.direction.ratio).toFixed(1)+'%':'—')+'</b><small>'+sum.direction.agreement+' / '+sum.direction.n+' 相对中位数同向</small></div>'+
      '<div class="tile"><span>输入匹配</span><b>EVChat / V3</b><small>'+(data.derivations.EVChat?data.derivations.EVChat.matchedLigands.length+' 个配体':'—')+' / '+(data.derivations.targeting_V3?data.derivations.targeting_V3.matched.length+' 个配体':'—')+'</small></div>'+
    '</div>';
    html+='<h3>谱系分布</h3><table><thead><tr><th>谱系</th><th class="num">EVChat 细胞数</th><th class="num">EVChat 占比</th><th class="num">targeting_V3 细胞数</th><th class="num">targeting_V3 占比</th></tr></thead><tbody>'+
      sum.lineageDist.map(x=>'<tr><td>'+e(x.lineage)+'</td><td class="num">'+x.ev+'</td><td class="num">'+x.evPct.toFixed(1)+'%</td><td class="num">'+x.v3+'</td><td class="num">'+x.v3Pct.toFixed(1)+'%</td></tr>').join('')+'</tbody></table>';
    html+='<div class="note">'+e(data.matchingNote)+'</div>';
  }else html+='<p class="muted">当前为单模型结果，无对比摘要。</p>';
  html+='</section>';

  html+='<section class="card"><h2>3. 双模型 Top 表（Top '+e(String(data.settings.topK))+'）</h2>';
  if(tables){
    html+='<div class="two"><div><h3>EVChat（筛选后 '+tables.evFilteredCount+' 类）</h3><table><thead><tr><th>#</th><th>细胞类型</th><th>谱系</th><th class="num">Z</th><th class="num">百分位</th><th class="num">V3 # · ΔP</th></tr></thead><tbody>'+
      tables.EVChat.map(r=>'<tr><td>'+r.rank+'</td><td><b>'+e(r.cn)+'</b><br><span class="muted">'+e(r.name)+'</span></td><td>'+e(r.lineage)+'</td><td class="num">'+fmt(r.score,3)+'</td><td class="num">'+fmtPct(r.percentile)+'</td><td class="num">'+(r.otherRank!=null?'#'+r.otherRank+' · '+(r.otherDeltaPct>0?'+':'')+fmt(r.otherDeltaPct,1):'未映射')+'</td></tr>').join('')+'</tbody></table></div>';
    html+='<div><h3>targeting_V3（筛选后 '+tables.v3FilteredCount+' 类）</h3><table><thead><tr><th>#</th><th>细胞类型</th><th>谱系</th><th class="num">相对胜分</th><th class="num">百分位</th><th class="num">EVChat # · ΔP</th></tr></thead><tbody>'+
      tables.targeting_V3.map(r=>'<tr><td>'+r.rank+'</td><td><b>'+e(r.cn)+'</b><br><span class="muted">'+e(r.name)+'</span></td><td>'+e(r.lineage)+'</td><td class="num">'+fmt(r.score,4)+'</td><td class="num">'+fmtPct(r.percentile)+'</td><td class="num">'+(r.otherRank!=null?'#'+r.otherRank+' · '+(r.otherDeltaPct>0?'+':'')+fmt(r.otherDeltaPct,1):'未映射')+'</td></tr>').join('')+'</tbody></table></div></div>';
    html+='<div class="note">ΔP = 另一模型百分位 − 本模型百分位（正数表示在另一模型相对更靠前）。两模型分数尺度不同，请勿直接比较原始分数绝对值。</div>';
  }else html+='<p class="muted">当前没有双模型 Top 表。</p>';
  html+='</section>';

  html+='<section class="card"><h2>4. 推导摘要</h2>';
  const der=data.derivations;
  if(der.EVChat){
    const d=der.EVChat;
    html+='<h3>EVChat 推导摘要</h3><p class="muted">输入解析：总行 '+count(d.inputStats.rows)+' · 去重后 '+count(d.inputStats.genes)+' · 检出 '+count(d.inputStats.detected)+' · 零值 '+count(d.inputStats.zeros)+' · 缺失 '+count(d.inputStats.missing)+' · 牛血清排除 '+count(d.inputStats.excluded)+' · 匹配配体 '+d.inputStats.ligands+' / '+ref.ligands.length+' · 覆盖互作对 '+d.inputStats.interactions+' / '+ref.pairs.length+'</p>';
    html+='<div class="chips">'+(d.matchedLigands.map(x=>'<span class="chip">'+e(x.ligand)+' (x='+x.percentile.toFixed(3)+', '+x.coverage+' 对)</span>').join('')||'<span class="muted">（无）</span>')+'</div>';
    for(const c of d.cells){
      html+='<h3>'+e(c.cn)+'（'+e(c.cell)+'）· 第 '+c.rank+' / '+c.total+' 名</h3>'+
        '<p>相容性 Z = '+fmt(c.values.compatibilityZ,3)+' · 可用性 A = '+fmt(c.values.availabilityA,5)+' · 配体平衡 B = '+fmt(c.values.balancedB,5)+' · 平衡 Z = '+fmt(c.values.balancedZ,3)+'</p>'+
        '<p class="muted">贡献分解：已检出项 '+(c.matchedZ>=0?'+':'')+fmt(c.matchedZ,4)+'，背景项 '+(c.backgroundZ>=0?'+':'')+fmt(c.backgroundZ,4)+'，总计 '+fmt(c.totalZ,4)+'。</p>'+
        '<table><thead><tr><th>top 配体（平衡）</th><th class="num">x</th><th class="num">u</th><th class="num">贡献 Z</th></tr></thead><tbody>'+c.topLigands.map(x=>'<tr><td>'+e(x.ligand)+'</td><td class="num">'+x.x.toFixed(3)+'</td><td class="num">'+fmt(x.u,3)+'</td><td class="num">'+fmtSigned(x.contribZ,4)+'</td></tr>').join('')+'</tbody></table>'+
        '<table><thead><tr><th>top 互作对（标准）</th><th>受体</th><th class="num">x</th><th class="num">u</th><th class="num">贡献 Z</th></tr></thead><tbody>'+c.topPairs.map(x=>'<tr><td>'+e(x.ligand)+'</td><td>'+e(x.receptor)+'</td><td class="num">'+x.x.toFixed(3)+'</td><td class="num">'+fmt(x.u,3)+'</td><td class="num">'+fmtSigned(x.contribZ,4)+'</td></tr>').join('')+'</tbody></table>';
    }
    html+='<div class="limit"><b>方法局限：</b>'+e(d.limitations)+' 公式：<code>Z = √(P−1)·cor(u, z_ref)</code>，<code>A = (1/P)Σ x_c·a_c</code>，P=799（平衡版 P=205）；先按 2,113 组织×细胞组合计分，再按 656 类细胞类型平均排名。</div>';
  }
  if(der.targeting_V3){
    const d=der.targeting_V3;
    html+='<h3>targeting_V3 推导摘要</h3><p class="muted">命中配体 '+d.matched.length+' 个：</p><div class="chips">'+(d.matched.map(g=>'<span class="chip">'+e(g)+'</span>').join('')||'<span class="muted">（无）</span>')+'</div>';
    for(const c of d.cells){
      html+='<h3>'+e(c.cn)+'（'+e(c.cell)+'）· 第 '+c.rank+' / '+c.total+' 名</h3>'+
        '<p>组内相对胜分 = '+fmt(c.winScore,4)+' · 两两胜/负/平 = '+c.wins+' / '+c.losses+' / '+c.ties+' · 平均 logit = '+fmtSigned(c.avgLogit,4)+'</p>'+
        '<table><thead><tr><th>特征</th><th class="num">原始值</th><th class="num">标准化 z</th><th class="num">coef</th><th class="num">平均 logit 贡献</th></tr></thead><tbody>'+
        c.features.map(f=>'<tr><td>'+e(f.key)+'</td><td class="num">'+e(fmtRawFeature(f.raw))+'</td><td class="num">'+(f.standardized==null?'—':fmt(f.standardized,3))+'</td><td class="num">'+fmt(f.coef,4)+'</td><td class="num">'+fmtSigned(f.contribution,4)+'</td></tr>').join('')+'</tbody></table>';
    }
    html+='<div class="limit"><b>方法局限：</b>'+e(d.limitations)+' 公式：<code>logit = intercept + Σ coef_k·(sign(Δx_k) − mean_k)/scale_k</code>，<code>S_a = (1/(N−1))Σ p(a≻b)</code>；基因列表输入下 mechanism_prior 缺失，方向项为 0（中性）。</div>';
  }
  html+='</section>';
  html+='<footer class="rptFoot">'+e(data.disclaimer)+' · '+e(data.generatedAt)+'</footer></div></body></html>';
  return html;
}
function reportModal(){
  modal('导出分析报告',
    '<div class="note" style="margin-top:0"><b>请先导出：</b>当前输入和结果只保存在本页内存，刷新或关闭页面会清空。请下载报告或 CSV 后再刷新 / 关闭。</div>'+
    '<div class="field"><label for="reportFormat">报告格式</label><select id="reportFormat">'+
      '<option value="html">HTML 报告（推荐 · 含输入、双模型 Top 表、摘要与推导摘要）</option>'+
      '<option value="json">JSON 数据（结构化结果与推导摘要）</option>'+
    '</select></div>'+
    '<p id="reportExplain" class="note">包含当前输入蛋白、输入匹配统计、双模型对比摘要、当前筛选条件下的 Top 表，以及两模型 Top 1 细胞（和当前推导抽屉选中的细胞）的推导摘要与方法局限说明。</p>'+
    '<p class="note">提示：报告在当前浏览器本地生成，不会上传任何数据。若需要单模型完整排名 CSV，请关闭此窗口后使用“导出”。</p>',
    '<button id="cancel" class="ghost">取消</button><button id="downloadReport" class="primary">'+icon('download')+'下载报告</button>');
  $('cancel').onclick=close;
  $('downloadReport').onclick=()=>{
    const data=collectReport();
    const d=new Date();
    const stamp=d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'_'+String(d.getHours()).padStart(2,'0')+String(d.getMinutes()).padStart(2,'0');
    const format=$('reportFormat').value;
    if(format==='json'){
      download('EV靶向分析报告_'+stamp+'.json',JSON.stringify(data,null,2),'application/json;charset=utf-8');
    }else{
      download('EV靶向分析报告_'+stamp+'.html',buildReportHTML(data),'text/html;charset=utf-8');
    }
    close();toast('已生成报告文件。提示：刷新或关闭页面会清空当前输入与结果。');
  };
}

/* ---------------- guide ---------------- */
function guide(){
  modal('使用说明',
    '<h3>1　选择优先的输入方式</h3><p><b>选择预设特征（默认推荐）</b>：点击预设组合快速载入演示组合，或从 480 个可选配体清单中按基因符号搜索、多选；已选蛋白以 chips 显示，可单个删除，也可“全选筛选结果”或“清空”。预设模式默认全部等权，仅作演示，不代表生物学结论。</p>'+
    '<p><b>选择示例</b>：一键运行默认 6 蛋白示例（EVChat 656 类，首位心脏神经元，Z≈3.537；targeting_V3 154 类，首位 I 型肺泡细胞，组内相对胜分≈0.5404），或运行完整官方示例 253J_EV_0（EVChat 首位非髓鞘型施万细胞 Z≈5.224）。</p>'+
    '<p><b>高级：粘贴或上传</b>：保留原有 textarea 粘贴、Excel 两列“填写丰度”、CSV/TSV 上传与多样本切换。丰度只对 EVChat 计分有影响；targeting_V3 只判断是否检出（丰度 &gt; 0）。</p>'+
    '<h3>2　双模型并行对比</h3><p>默认“双模型对比”同时运行 EVChat 与 targeting_V3。结果页并排显示两模型 Top-N（可选 Top 10/20/50），并给出摘要：参考细胞数、可匹配共有细胞、Top-K 重叠、Spearman 秩相关、方向一致性与谱系分布。可搜索细胞、筛选谱系与组织（组织仅使 EVChat 重新排名），或切换到单模型排名视图；也可以直接切换为单模型模式。</p>'+
    '<p class="note"><b>重要：</b>两模型参考细胞范围（656 vs 154）与分数含义不同，<b>不可直接比较原始分数绝对值</b>，只能比较排名 / 百分位 / 方向。跨图谱细胞名称对照为探索性人工映射，仅用于匹配统计。</p>'+
    '<h3>3　查看推导过程</h3><p>结果行（或细胞详情）点击<b>查看推导</b>，会从右侧打开推导抽屉；默认不展开，不干扰结果页。EVChat 展示输入解析统计、匹配配体与覆盖、LR 互作对命中、四指标、该细胞 top 贡献配体/互作对、Z / A / 平衡版公式与组织→细胞类型聚合过程；targeting_V3 展示命中配体、7 个特征原始值与标准化、logistic 两两比较项、配对胜率公式与平均 logit 分解。</p>'+
    '<p>两模型推导均标注方法局限：分数反映相对相容性 / 组内相对胜分，不代表真实结合、摄取或功能递送率。</p>'+
    '<h3>4　导出</h3><p><b>导出报告</b>可下载 HTML 或 JSON，包含当前输入、双模型 Top 表与摘要、推导摘要。<b>导出</b>保留单模型 CSV 排名导出（双模型对比视图中会让你选择模型）。</p>'+
    '<p class="note">数据仅保存在当前页面的内存中，刷新或关闭页面会清空输入与结果，请在关闭前导出需要的内容。所有计算均在浏览器本机完成。</p>',
    '<a class="push" href="evchat-details.html" target="_blank" rel="noopener">EVChat 详细版与完整示例 ↗</a><button id="ok" class="ghost">知道了</button>');
  $('ok').onclick=close;
}

/* ---------------- init ---------------- */
function bindEvents(){
  document.querySelectorAll('.modeTab').forEach(b=>b.onclick=()=>setInputMode(b.dataset.inputMode));
  $('presetList').onclick=e=>{const b=e.target.closest('[data-preset]');if(b)loadPreset(b.dataset.preset);};
  $('proteinSearch').oninput=renderCatalogResults;
  $('selectorResults').onclick=e=>{
    const b=e.target.closest('[data-gene]');if(!b)return;
    togglePresetGene(b.dataset.gene,!state.presetMap.has(b.dataset.gene));
  };
  $('selectFiltered').onclick=selectFilteredCatalog;
  $('clearSelection').onclick=clearPresetSelection;
  $('presetChips').onclick=e=>{
    const b=e.target.closest('[data-remove-preset]');if(!b)return;
    togglePresetGene(b.dataset.removePreset,false);
  };
  $('runDefaultExample').onclick=()=>{
    state.exampleKind='default';state.label='示例名单';
    state.presetMap=new Map(demo.map(g=>[g,null]));state.activePreset='default';
    state.items=new Map();
    renderPresetList();renderCatalogResults();renderPresetChips();renderAdvancedChips();
    run(true);
  };
  $('runFullExample').onclick=()=>{
    state.exampleKind='full';state.label='完整官方示例（253J_EV_0）';
    run(true);
  };
  // advanced input events
  $('proteins').oninput=()=>{
    if(state.demo){state.items.clear();clearFilters();}
    manual();renderAdvancedChips();updateStale();
    const el=$('proteins');
    el.style.height='auto';
    el.style.height=Math.min(134,el.scrollHeight)+'px';
  };
  $('proteins').onkeydown=e=>{
    if(!e.isComposing&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();run();}
  };
  $('entry').onclick=e=>{
    const del=e.target.closest('[data-remove-adv]');
    if(del){
      manual();state.items.delete(del.dataset.removeAdv);synced(new Map(state.items));
      if(state.items.size||$('proteins').value.trim())run();
      else{clearResult();$('proteins').focus();}
    }else if(e.target.closest('#more'))edit();
    else $('proteins').focus();
  };
  $('clear').onclick=()=>{manual();clearFilters();syncCompareControls();state.items=new Map();synced(new Map());clearResult();$('proteins').focus();};
  $('example').onclick=()=>{
    if(state.inputMode!=='advanced')setInputMode('advanced');
    state.items=new Map(demo.map(g=>[g,null]));state.demo=true;state.label='示例名单';state.batch=null;
    $('samples').hidden=true;
    synced(new Map(state.items));
    updateStale();
    run();
  };
  $('weights').onclick=edit;
  $('upload').onclick=upload;
  $('sample').onchange=changeSample;
  // model radios
  document.querySelectorAll('input[name="model"]').forEach(el=>el.onchange=()=>{
    if(!el.checked)return;
    state.model=el.value;
    state.fallbackView=false;
    state.view=state.model==='dual'?'compare':state.model;
    clearFilters();syncCompareControls();hint();updateViewTabs();
    if(hasRunnableInput())run();
    else{clearResult();}
  });
  // view tabs
  document.querySelectorAll('#viewTabs [data-view]').forEach(b=>b.onclick=()=>{
    state.view=b.dataset.view;state.fallbackView=false;state.page=0;updateViewTabs();update();
  });
  // compare controls
  $('cmpSearch').oninput=()=>{state.keyword=$('cmpSearch').value.trim();state.page=0;if(activeView()==='compare')renderCompare();else update();};
  $('cmpLineage').onchange=()=>{state.lineage=$('cmpLineage').value;state.page=0;if(activeView()==='compare')renderCompare();else update();};
  $('cmpTissue').onchange=()=>{state.tissue=$('cmpTissue').value;state.page=0;update();};
  $('cmpTopK').onchange=()=>{state.topK=+$('cmpTopK').value;update();};
  $('cmpClear').onclick=()=>{clearFilters();syncCompareControls();update();};
  $('activeFilter').onclick=()=>{clearFilters();syncCompareControls();update();};
  $('filter').onclick=filters;
  $('save').onclick=save;
  $('report').onclick=reportModal;
  $('rank').disabled=false;
  $('rank').onclick=()=>run(true);
  $('list').onclick=e=>{
    const d=e.target.closest('[data-derive-model]');
    if(d){openDrawer(d.dataset.deriveModel,d.dataset.deriveName);return;}
    const clearBtn=e.target.closest('#cmpNoFilter');
    if(clearBtn){clearFilters();syncCompareControls();update();return;}
    const noFilter=e.target.closest('#noFilter');
    if(noFilter){clearFilters();syncCompareControls();update();return;}
    const row=e.target.closest('[data-cell]');
    if(row){
      const model=row.dataset.rowModel||activeView();
      cellInfo(state.shown[+row.dataset.cell],model);
    }
  };
  $('prev').onclick=()=>{if(state.page>0){state.page--;renderSingle(activeView());}};
  $('next').onclick=()=>{if((state.page+1)*pageSize<state.shown.length){state.page++;renderSingle(activeView());}};
  // drawer
  $('drawerClose').onclick=closeDrawer;
  $('drawerBackdrop').onclick=closeDrawer;
  $('drawerTabs').onclick=e=>{
    const b=e.target.closest('[data-dtab]');if(!b||!state.drawer)return;
    state.drawer.tab=b.dataset.dtab;renderDrawer();$('drawerBody').scrollTop=0;
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('drawer').hidden)closeDrawer();});
  // dialog
  $('guide').onclick=guide;
  $('close').onclick=close;
  $('dialog').onclick=e=>{
    if(e.target!==$('dialog'))return;
    const d=e.target.getBoundingClientRect();
    if(e.clientX<d.left||e.clientX>d.right||e.clientY<d.top||e.clientY>d.bottom)close();
  };
  $('dialog').addEventListener('close',()=>{
    if(!$('dialog').open){$('body').replaceChildren();$('actions').replaceChildren();}
  });
}
function init(){
  document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
  document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
  ok(eng&&window.EV_REFERENCE&&window.EV_LABELS&&window.V3Engine&&window.V3_DATA&&window.V3_NAMES,
    '未能载入模型。请先解压整个文件夹，再双击 index.html。');
  ok(window.EVCompare&&window.EV_PROTEIN_CATALOG&&window.EV_PRESETS&&window.EV_CELL_CROSSWALK,
    '缺少可选蛋白清单或对比模块。请确认 data/ 目录完整。');
  ref=eng.prepare(window.EV_REFERENCE,window.EV_LABELS);window.EV_REFERENCE=null;
  v3=V3.prepare(window.V3_DATA,window.V3_NAMES);
  catalog=window.EV_PROTEIN_CATALOG;
  presetsConfig=window.EV_PRESETS;
  crosswalk=window.EV_CELL_CROSSWALK;
  evNameSet=new Set(ref.categories.map(c=>c.name));
  $('catalogCount').textContent=catalog.items.length+' 个基因符号';
  // selects
  $('cmpLineage').innerHTML=option('','全部谱系')+Object.entries(lineages).map(([k,v])=>option(k,v)).join('');
  $('cmpTissue').innerHTML=option('','全部组织（仅重排 EVChat）')+Object.entries(tissues).map(([k,v])=>option(k,v)).join('');
  $('cmpTopK').value=String(state.topK);
  bindEvents();
  // default preset + initial dual run
  state.inputMode='preset';state.model='dual';state.view='compare';
  state.presetMap=new Map(demo.map(g=>[g,null]));state.activePreset='default';
  setInputMode('preset');
  hint();
  syncCompareControls();
  run();
}
try{init();}catch(e){
  status('加载失败。'+e.message);
  const err=$('inputError');
  if(err){err.hidden=false;err.textContent='加载失败。'+e.message;}
  console.error(e);
}
})();
