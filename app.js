(function(){
'use strict';
const $ = id => document.getElementById(id);
const eng=window.EVEngine;
const paths={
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
const metrics=['相容性 Z 分数','可用性 A 分数','配体平衡 B 分数','配体平衡 Z 分数'];
const short=['Z','A','平衡 B','平衡 Z'];
const lineages={'Neural and glial cells':'神经与胶质细胞','Epithelial cells':'上皮细胞','Fibroblast, stromal and muscle':'成纤维、基质与肌细胞','Endothelial cells':'内皮细胞','Myeloid cells':'髓系细胞','T and NK cells':'T 与 NK 细胞','B and plasma cells':'B 细胞与浆细胞','Other':'其他细胞'};
const tissues={lung:'肺',heart:'心脏',brain:'脑',liver:'肝脏',kidney:'肾脏',blood:'血液','bone marrow':'骨髓','lymph node':'淋巴结',spleen:'脾脏','adipose tissue':'脂肪组织','adrenal gland':'肾上腺',breast:'乳腺','central nervous system':'中枢神经系统',colon:'结肠',esophagus:'食管','large intestine':'大肠',nose:'鼻',omentum:'网膜',ovary:'卵巢',pancreas:'胰腺',pleura:'胸膜','prostate gland':'前列腺','respiratory system':'呼吸系统','skin of body':'皮肤','small intestine':'小肠','spinal cord':'脊髓',stomach:'胃','urinary bladder':'膀胱',uterus:'子宫',vasculature:'脉管系统'};
const notes=[
  'Z 值越高，配体与受体的相对匹配程度越高。',
  'A 值越高，已检出配体与参考受体的共同可用性越高。',
  'B 值让每种配体权重相同，减少重复配对的影响。',
  '平衡 Z 按配体等权计算相对匹配程度。'
];
const state={samples:[],active:0,example:true,source:'',view:'chart',page:1,rows:[],filtered:[],visible:[],metric:0,tissue:''};
const active=()=>state.samples[state.active];
const showNum=(v,m=state.metric)=>Number.isFinite(v) ? (m===1||m===2 ? v.toFixed(5) : v.toFixed(3)).replace(/^-0\.0+$/, s=>s.slice(1)) : '—';
const clean=s=>s.normalize('NFKC').replaceAll('−','-').toLowerCase().replace(/\s+/g,'');
const perPage=()=>Number($('limit').value);
const pause=()=>new Promise(r=>setTimeout(r,0));
let ref, timer;
function toast(msg) {
  clearTimeout(timer);
  $('toast').textContent=msg; $('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,3200);
}
function modal(title,body,foot='',wide=false){
  const dlg=$('dialog');
  $('dialogTitle').textContent=title;
  $('dialogBody').innerHTML=body;
  $('dialogFoot').innerHTML=foot;
  dlg.classList.toggle('wide',wide);
  if (!dlg.open) dlg.showModal();
  $('dialogBody').scrollTop=0;
}
function close(){ $('dialog').close(); }
function download(name,content,type){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exampleDownload(){download('example_single_ev_proteome.tsv',window.EV_EXAMPLE,'text/tab-separated-values;charset=utf-8');}
function demo(){
  const input=eng.parse(window.EV_EXAMPLE);
  useSamples([eng.score(input,0,1,ref)],true,'example_single_ev_proteome.tsv');
}
function useSamples(samples,example,source) {
  Object.assign(state,{samples,active:0,example,source});
  $('pick').innerHTML=samples.map((s,i)=>option(i,s.name)).join('');
  $('samplePicker').hidden=example;
  $('stats').closest('section').classList.toggle('uploaded',!example);
  summary();
  reset();
}
function summary() {
  const sample=active(), s=sample.stats;
  $('tag').textContent=state.example?'官方示例':'本地样本';
  $('sampleName').textContent=sample.name;
  $('sampleName').title=sample.name;
  $('source').textContent=state.example?'人膀胱癌细胞系 EV':state.source;
  $('source').title=state.source;
  $('stats').innerHTML=[['layers','输入基因',s.genes],['pulse','正丰度基因',s.detected],['link','匹配配体',s.ligands,ref.ligands.length],['network','覆盖互作对',s.interactions,ref.pairs.length]].map(([ico,key,val,max])=>
    '<div><dt>'+icon(ico)+key+'</dt><dd>'+count(val)+(max?'<span> / '+max+'</span>':'')+'</dd></div>').join('');
  const warnings=[];
  if (s.ligands<5) warnings.push('匹配配体很少，请检查基因符号和数据完整性。');
  if (s.missing || s.skipped || s.duplicates || s.ambiguous) warnings.push('输入含缺失、合并或跳过的记录，详见样本概况。');
  $('sparse').textContent=warnings.join(' ');$('sparse').hidden=!warnings.length;
}
function reset(){
  $('search').value='';$('lineage').value='';$('tissue').value='';$('metric').value='0';
  $('limit').value='10';state.view='chart';recompute();
}
function recompute(){
  state.metric=Number($('metric').value);state.tissue=$('tissue').value;
  state.rows=eng.ranked(active(),ref,state.tissue,state.metric);
  $('interpret').textContent=notes[state.metric]+'分数不代表实际摄取概率。';
  filter();
}
function filter(){
  const q=clean($('search').value);
  state.filtered=state.rows.filter(r=>(!$('lineage').value||r.lineage===$('lineage').value) &&
    (!q || clean(r.name).includes(q) || clean(r.cn).includes(q)));
  state.page=1;render();
}
function render(){
  const chart=state.view==='chart';
  $('chartView').setAttribute('aria-pressed',String(chart));
  $('tableView').setAttribute('aria-pressed',String(!chart));
  const size=perPage(),n=state.filtered.length, start=(state.page-1)*size;
  const rows=state.visible=state.filtered.slice(start,start+size);
  $('total').textContent=n+' 类';
  const scope=state.tissue ? '所选组织（'+tissues[state.tissue]+'）' : '全图谱';
  $('filterHint').hidden=!n || n===state.rows.length;
  $('filterHint').textContent='已筛选出 '+n+' 类细胞，名次沿用'+scope+'中 '+state.rows.length+' 类细胞的原始排名。';
  document.querySelector('.ranking').classList.toggle('short',rows.length<8);
  $('prev').disabled=state.page===1;$('next').disabled=start+size>=n;
  $('page').textContent=state.page+' / '+Math.ceil(n/size);
  $('range').textContent=n ? '显示 '+(start+1)+'–'+(start+rows.length)+' 条，共 '+n+' 条':'暂无匹配结果';
  $('pageButtons').hidden=!n;
  if (!n){
    $('results').innerHTML='<div class="empty">当前条件下没有匹配的细胞类型。<br><button class="btn" id="clearFilter">清除筛选</button></div>';
    $('clearFilter').onclick=()=>{$('lineage').value='';$('search').value='';filter();};
  } else $('results').innerHTML=chart?bars(rows):table(rows);
}
function cellName(r){
  return '<span class="cell"><strong>'+esc(r.cn)+'</strong><small lang="en">'+esc(r.name)+'</small></span>';
}
function bounds(rows){
  const v=rows.map(r=>r.score).filter(Number.isFinite);
  const min=Math.min(...v,0), max=Math.max(...v,0), scale=max-min||1;
  return {min,max,zero:-min/scale,scale};
}
function bars(rows){
  const {zero,scale}=bounds(rows);
  const lines=Array.from({length:5},(_,i)=>i*.2).filter(k=>Math.abs(k-zero)>.03).map(k=>'<i class="gridline" style="left:'+k*100+'%"></i>').join('')+'<i class="gridline zero" style="left:'+zero*100+'%"></i>';
  const contents=rows.map((r,i)=>{
    const v=Number.isFinite(r.score)?r.score:0;
    const w=Math.abs(v)/scale;
    const start=v<0?zero-w:zero;
    const end=v<0?zero:start+w;
    const label=esc(r.cn+' · '+r.name+' · '+lineages[r.lineage]);
    return '<button class="chart-row" data-cell="'+i+'" title="'+label+'">'+
      '<span class="rank">'+(r.rank&&r.rank<=3?'<b>'+r.rank+'</b>':(r.rank??'—'))+'</span>'+cellName(r)+
      '<span class="plot">'+lines+'<i class="bar'+(v<0?' neg':'')+'" style="left:'+start*100+'%;width:'+w*100+'%"></i>'+
      '<span class="val" style="left:'+end*100+'%">'+showNum(r.score)+'</span></span>'+icon('next')+'</button>';
  }).join('');
  return '<div class="chart"><div class="head"><span>排名</span><span>细胞类型</span><span>'+metrics[state.metric]+'</span></div>'+contents+'</div>';
}
function table(rows){
  const order=[0,1,3,2];
  return '<div class="table-scroll"><table class="data-table"><thead><tr><th>排名</th><th>细胞类型</th><th>谱系</th>'+
    order.map(m=>'<th class="num"><button class="'+(state.metric===m?'hot':'')+'" data-score="'+m+'" title="按'+metrics[m]+'降序排列">'+short[m]+(m===state.metric?' ↓':'')+'</button></th>').join('')+'</tr></thead><tbody>'+
    rows.map((r,i)=>'<tr><td>'+(r.rank??'—')+'</td><td><button data-cell="'+i+'" title="'+esc(r.name)+'">'+cellName(r)+'</button></td><td class="zone">'+lineages[r.lineage]+'</td>'+
    order.map(m=>'<td class="num '+(m===state.metric?'hot':'')+'">'+showNum(r.values[m],m)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function move(delta){
  state.page+=delta;render();
  if ($('results').getBoundingClientRect().top<0) document.querySelector('.rank-header').scrollIntoView({block:'start'});
}
function detail(row){
  const s=active();
  const ranking=state.tissue ? (tissues[state.tissue]+'组织'):'全图谱';
  const items=row.groups.map(g=>[ref.tissues[g],...s.vectors.map(v=>v[g])]).sort((a,b)=>b[state.metric+1]-a[state.metric+1]);
  const desc='<p class="subtitle">'+esc(row.name)+'</p><h3>'+lineages[row.lineage]+' · '+ranking+'排名 '+(row.rank??'—')+' / '+state.rows.length+'</h3>'+
    '<div class="dialog-stats">'+[0,1,3,2].map(m=>'<div class="'+(m===state.metric?'chosen':'')+'">'+metrics[m]+'<b>'+showNum(row.values[m],m)+'</b></div>').join('')+'</div>'+
    '<h3>该细胞的组织来源</h3><p>同一种细胞可出现在多个组织。全图谱分数取各组织分数的算术平均值。切换参考组织后，只使用该组织的分数。</p>'+
    '<div class="scrollList"><table><thead><tr><th>组织</th>'+[0,1,3,2].map(m=>'<th class="num">'+short[m]+'</th>').join('')+'</tr></thead><tbody>'+
    items.map(([t,...values])=>'<tr class="'+(state.tissue===t?'hot':'')+'"><td>'+tissues[t]+'</td>'+[0,1,3,2].map(m=>'<td class="num">'+showNum(values[m],m)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  modal(row.cn,desc,'<button class="link push" id="metricsFromCell">查看评分说明</button><button id="done" class="btn primary">完成</button>',true);
  $('done').onclick=close;$('metricsFromCell').onclick=method;
}
function details(){
  const s=active(),d=s.stats;
  const present=ref.ligands.map((name,i)=>[name,s.coverage[i],ref.pairs.filter((p,j)=>p===name&&s.pairs[j]>0).length]).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]);
  modal('样本详情','<h3>'+esc(s.name)+'</h3><p>'+esc(state.source)+' · '+(s.options.ranks?'已计算的百分位':'原始丰度转百分位')+'</p>'+
    '<p>表格有 '+count(d.rows)+' 行，跳过 '+d.skipped+' 行空基因符号，合并 '+d.duplicates+' 行重复记录。'+d.ambiguous+' 行包含多个基因符号，仅取分号前的第一项。</p>'+
    '<p>有效行中有 '+count(d.zeros)+' 个零值和 '+count(d.missing)+' 个缺失值。缺失不等于实测为零，两者在计分时均无正丰度贡献。'+(s.options.mask===false?'已保留牛血清同源基因。':'按官方规则排除了 '+d.excluded+' 个正丰度牛血清同源基因。')+'</p>'+
    '<h3>匹配配体（'+d.ligands+' / '+ref.ligands.length+'）</h3><p>百分位表示该配体在本样本中的相对丰度。复合物按最低丰度的亚基计算。覆盖互作对指 EV 端配体匹配的参考配对数。</p>'+
    '<div class="scrollList"><table><thead><tr><th>配体</th><th class="num">丰度百分位</th><th class="num">覆盖互作对</th></tr></thead><tbody>'+
    present.map(([name,v,n])=>'<tr><td>'+esc(name)+'</td><td class="num">'+(100*v).toFixed(2)+'%</td><td class="num">'+n+'</td></tr>').join('')+'</tbody></table></div>',
    '<button class="link push" id="sampleDownload">下载官方示例表</button><button class="btn" id="matchedExport">导出匹配明细</button>',true);
  $('sampleDownload').onclick=exampleDownload;
  $('matchedExport').onclick=()=>download(safe(s.name)+'_配体.csv',eng.csv([['sample_id','EV_ligand','abundance_percentile_0_to_1','n_interactions'],...present.map(r=>[s.name,...r])]),'text/csv;charset=utf-8');
}
function showError(msg){
  $('message').textContent=msg;$('message').hidden=false;
  $('message').scrollIntoView({block:'nearest'});
}
function fileInput(){
  modal('导入 EV 蛋白组',
    '<label class="dropzone" id="dropzone">'+icon('upload')+'<strong>选择文件或拖放到这里</strong><small>CSV、TSV 或制表符 TXT · 最大 32 MB</small><input id="file" type="file" accept=".tsv,.csv,.txt" aria-label="选择蛋白丰度文件"></label>'+
    '<div class="import-mode"><button class="link" id="sampleDownload">'+icon('download')+'下载官方示例表</button><button class="link" id="pasteToggle">从 Excel 粘贴</button></div>'+
    '<div id="pasteBox" hidden><textarea id="paste" aria-label="粘贴表格" placeholder="连同第一行表头一起粘贴"></textarea><button class="btn" id="parsePaste">读取表格</button></div>'+
    '<p class="warning" id="message" role="alert" hidden></p>'+
    '<h3>表格格式</h3><p>第一行写列名，一行一个人类基因符号，每个样本一列。请使用完整蛋白组的非负丰度，保留基因符号的大小写。原始质谱文件需先整理成表格。</p>'+
    '<div class="preview table-scroll"><table><thead><tr><th>gene_symbol</th><th>样本 A</th><th>样本 B</th></tr></thead><tbody><tr><td>AAAS</td><td>5120</td><td>4200</td></tr><tr><td>AACS</td><td>1300</td><td>856</td></tr><tr><td>…</td><td>…</td><td>…</td></tr></tbody></table></div>'+
    '<p class="note">数据仅在本机浏览器中处理。导入成功后将替换当前结果，如需保留，请先导出。</p>',
    '<button class="link push" id="restore">使用官方示例</button><button class="btn" id="cancel">取消</button>');
  $('sampleDownload').onclick=exampleDownload;
  $('cancel').onclick=close;
  $('restore').onclick=()=>{demo();close();toast('已重新计算官方示例');};
  $('pasteToggle').onclick=()=>{const el=$('pasteBox');el.hidden=!el.hidden;if(!el.hidden)$('paste').focus();};
  $('parsePaste').onclick=()=>{try{preview(eng.parse($('paste').value),'粘贴的表格');}catch(e){showError(e.message);}};
  const drop=$('dropzone'), input=$('file');
  async function loadFile(file){
    if(!file)return;
    try{
      if(file.size>eng.maxBytes) throw Error('文件超过 32 MB，请减少样本列。');
      if(!/\.(?:csv|tsv|txt)$/i.test(file.name)) throw Error('请使用 CSV、TSV 或 TXT。也可直接从 Excel 复制带表头的数据。');
      const raw=await file.arrayBuffer();
      if(!input.isConnected || !$('dialog').open)return;
      let text;
      try{text=new TextDecoder('utf-8',{fatal:true}).decode(raw);}
      catch{text=new TextDecoder('gb18030',{fatal:true}).decode(raw);}
      preview(eng.parse(text),file.name);
    }catch(e){if(input.isConnected){input.value='';showError(e.message);}}
  }
  input.onchange=()=>loadFile(input.files[0]);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};
  drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');loadFile(e.dataTransfer.files[0]);};
}
function preview(t,name){
  modal('确认数据列',
    '<h3>'+esc(name)+'</h3><p>共 '+count(t.rows.length)+' 行、'+t.headers.length+' 列。下面显示前 3 行。</p>'+
    '<div class="preview table-scroll"><table><thead><tr>'+t.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
    t.rows.slice(0,3).map(r=>'<tr>'+r.map(v=>'<td>'+esc(v||'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
    '<div class="field"><label for="geneCol">基因符号列</label><div class="selectbox"><select id="geneCol">'+t.headers.map((s,i)=>option(i,s)).join('')+'</select></div></div>'+
    '<div class="field"><label for="sampleCol">样本丰度列</label><div class="selectbox"><select id="sampleCol"></select></div></div>'+
    '<p class="subtitle" id="colHelp"></p><p class="warning" id="message" role="alert" hidden></p>'+
    '<details><summary>高级选项</summary><label class="check"><input type="checkbox" id="mask" checked>排除牛血清同源基因（官方默认）</label>'+
    '<label class="check"><input type="checkbox" id="ranks">输入已经是 0–1 的样本内百分位</label>'+
    '<p>普通蛋白强度或 LFQ 数据请保持默认选项。重复基因按样本取最大值。空白和 NA 作为缺失记录，不参与正值排序。</p></details>',
    '<button id="back" class="link push">重新选择</button><button id="run" class="btn primary">开始分析</button>',true);
  $('geneCol').value=String(t.geneIndex);
  let valid=[];
  function refreshCols(){
    const list=eng.candidateColumns(t,+$('geneCol').value);
    valid=list.filter(c=>c.count && !c.invalid);
    const others=list.filter(c=>c.invalid||!c.count);
    $('sampleCol').innerHTML=(valid.length>1?option('all','全部数值列（'+valid.length+' 个样本）'):'')+
      valid.map(c=>option(c.index,c.name)).join('')+(valid.length?'':option('','无可用数值列'));
    $('run').disabled=!valid.length;
    $('message').hidden=true;
    $('colHelp').textContent=valid.length>1?'请确认数值列均为丰度。若包含编号等数据，请选择单个样本或先移除无关列。':'';
    if (others.length) {
      $('colHelp').textContent+=' 已忽略含文本或全空的列：'+others.map(c=>c.name).join('、')+'。';
    }
    if(!valid.length) showError('没有可用丰度列。请检查是否含有文字、单位或千位分隔符。');
  }
  $('geneCol').onchange=refreshCols;refreshCols();
  $('back').onclick=fileInput;
  $('run').onclick=async()=>{
    const run=$('run'), cols=$('sampleCol').value==='all'?valid.map(c=>c.index):[+$('sampleCol').value];
    const opts={mask:$('mask').checked,ranks:$('ranks').checked}, gene=+$('geneCol').value;
    if (cols.length>100) {showError('单次最多分析 100 个样本，请选择单列或拆分文件。');return;}
    $('message').hidden=true;
    const disabled=Array.from($('dialog').querySelectorAll('input,select,#run,#back'));
    disabled.forEach(el=>el.disabled=true);
    const samples=[];
    try{
      for (const j of cols) {
        run.textContent='计算中 '+(samples.length+1)+' / '+cols.length;await pause();
        if(!run.isConnected || !$('dialog').open) return;
        try{samples.push(eng.score(t,gene,j,ref,opts));}
        catch(e){throw Error('样本「'+t.headers[j]+'」'+e.message+(cols.length>1?' 请检查该列，也可以单独选择其他样本。':''));}
      }
      useSamples(samples,false,name);close();toast('已完成 '+samples.length+' 个样本的分析');
    }catch(e){showError(e.message);}
    finally{disabled.forEach(el=>el.disabled=false);run.textContent='开始分析';}
  };
}
function safe(s){return ('EVChat_'+s).replace(/[^\p{L}\p{N}_.-]/gu,'_').slice(0,90);}
function csvResults(scope){
  const subset=scope==='filter', many=scope==='batch', tissue=subset?state.tissue:'', m=state.metric;
  const rows=[['sample_id','recipient_category','lineage',...eng.keys,'recipient_zh','lineage_zh','tissue','rank','rank_metric','matched_ligands','covered_pairs','input_type','bovine_mask','reference','reference_sha256']];
  for(const s of many?state.samples:[active()]){
    const list=subset?state.filtered:eng.ranked(s,ref,'',m);
    for (const r of list) rows.push([s.name,r.name,r.lineage,...r.values,r.cn,lineages[r.lineage],tissue||'all',r.rank,eng.keys[m],s.stats.ligands,s.stats.interactions,s.options.ranks?'percentile':'abundance',s.options.mask!==false,'hoshino108_x_census_healthy_signal',ref.hash]);
  }
  const suffix=many?'全部样本':active().name;
  download(safe(suffix)+'_'+(tissue||'all')+'_'+eng.keys[m]+(subset?'_筛选':'')+'.csv',eng.csv(rows),'text/csv;charset=utf-8');
}
function figure(){
  const rows=state.visible;
  const {zero,scale}=bounds(rows);
  const h=157+rows.length*55;
  const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1220" height="'+h+'" viewBox="0 0 1220 '+h+'"><rect width="100%" height="100%" fill="#fff"/><g fill="#142c39" font-family="Microsoft YaHei, PingFang SC, sans-serif">'];
  const label=(x,y,text,size,attrs='')=>svg.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" '+attrs+'>'+esc(text)+'</text>');
  label(36,43,'EVChat · 候选细胞排名',26,'font-weight="bold"');
  label(36,77,[active().name.slice(0,45),tissues[state.tissue]||'全图谱',lineages[$('lineage').value]||'全部谱系',metrics[state.metric],'第 '+state.page+' 页'].join('    /    '),16);
  svg.push('<path d="M36 95H1184" stroke="#dce7eb"/><path d="M'+(590+zero*496)+' 104v'+rows.length*55+'" stroke="#b4cfd2"/>');
  rows.forEach((r,i)=>{
    const y=104+i*55,w=Math.abs(r.score||0)*496/scale,x=590+zero*496;
    label(36,y+31,r.rank??'—',16);
    label(85,y+21,r.cn,16,r.cn.length>29?'textLength="480" lengthAdjust="spacingAndGlyphs"':'');
    label(85,y+41,r.name,13,'fill="#5b727d"'+(r.name.length>66?' textLength="478" lengthAdjust="spacingAndGlyphs"':''));
    svg.push('<rect x="'+(r.score<0?x-w:x)+'" y="'+(y+17)+'" width="'+w+'" height="18" rx="3" fill="'+(r.score<0?'#d67d57':'#089487')+'"/>');
    label((r.score<0?x:x+w)+12,y+32,showNum(r.score),17);
  });
  label(36,h-20,'EVChat · 健康人参考图谱。图中名次保留所选组织内的原排名。分数不代表实际摄取概率。',14,'fill="#647783"');
  svg.push('</g></svg>');
  download(safe(active().name)+'_'+eng.keys[state.metric]+'_p'+state.page+'.svg',svg.join(''),'image/svg+xml;charset=utf-8');
}
function exportModal(){
  const n=state.filtered.length;
  const multi=state.samples.length>1;
  modal('导出结果','<p>当前样本　<strong>'+esc(active().name)+'</strong></p>'+
    '<div class="field"><label for="scope">导出内容</label><div class="selectbox"><select id="scope">'+
    (n?option('filter','CSV · 当前筛选的全部结果（'+n+' 条）'):'')+option('all','CSV · 当前样本全图谱（656 条）')+
    (multi?option('batch','CSV · 所有样本全图谱（'+count(state.samples.length*656)+' 条）'):'')+
    (n?option('svg','SVG · 当前页排名图（'+state.visible.length+' 条）'):'')+'</select></div></div>'+
    '<p id="explain" class="note"></p>','<button class="btn" id="cancel">取消</button><button class="btn primary" id="save">'+icon('download')+'下载文件</button>');
  $('cancel').onclick=close;
  function explain(){
    const scope=$('scope').value;
    $('explain').textContent=scope==='svg'?'可缩放的矢量柱状图，保留当前页和筛选条件下的名次，可插入 PowerPoint。':
      '包含中英文名称、四项分数和按'+metrics[state.metric]+'排列的名次。'+(scope==='filter'?'保留当前组织、谱系与搜索条件，不受分页限制。':'使用全图谱分数，忽略当前组织、谱系与搜索条件。');
  }
  $('scope').onchange=explain;explain();
  $('save').onclick=()=>{const scope=$('scope').value;scope==='svg'?figure():csvResults(scope);close();toast('已生成导出文件');};
}
function method(){
  modal('方法与数据',
    '<h3>这份排名回答什么问题？</h3><p>给定一份人源 EV 蛋白组，哪些健康人细胞的受体表达谱与其配体模式更相容？默认显示 EV 配体到细胞受体的信号方向。蛋白组无法单独证实配体在膜表面可接触，细胞 RNA 也不能直接代表表面受体数量。</p>'+
    '<h3>如何读四项分数</h3><ul><li><b>相容性 Z</b>　比较标准化后的 EV 配体与细胞受体模式。正值表示模式同向，负值表示反向。Z 值不表示显著性或结合概率。</li>'+
    '<li><b>可用性 A</b>　对 799 对互作计算配体丰度百分位与受体相对表达量乘积的均值。A 反映共同可用程度。</li>'+
    '<li><b>配体平衡 Z 和 B</b>　使用 205 种独立配体的平衡参考重新计算相容性和可用性，减小单种配体关联多个受体造成的权重差异。</li></ul>'+
    '<h3>分数如何汇总</h3><p>先对 2,113 个组织与细胞组合分别计分。全图谱将同类细胞在不同组织中的分数等权平均，得到 656 个结果。选择组织后，只在该组织内重新排名。谱系与关键词只筛选展示内容，保留原名次。</p>'+
    '<details><summary>固定参考与计算细节</summary><p>采用 Hoshino 的 108 份 EV 参考谱、CELLxGENE Census 健康人图谱及 CellChatDB 互作。将每个样本中的正丰度转换为百分位，并列值取平均秩。默认在排序后排除 642 个牛血清同源基因。缺失亚基对应的配体按无正信号参与计分。</p>'+
    '<p>在每个参考组内，Z = √(P − 1) × cor(α, β)。α 和 β 为参考标准化并截断到 [−3, 3] 后的配体与受体向量。标准模型 P = 799，平衡模型 P = 205。不同样本均独立评分。</p></details>'+
    '<p class="note">本工具仅实现 EVChat 的固定参考评分。研究用途限于候选排序，实际结合、摄取和功能递送需分别验证。</p>'+
    '<h3>来源与版本</h3><p>依据 <a href="https://github.com/AsiaeeLab/ev-chat/tree/fbf6b5c4450a2e806d83d8ddf33787985f2e74ab" target="_blank" rel="noopener noreferrer">AsiaeeLab / EVChat</a> 的单样本算法与固定参数制作，版本 fbf6b5c。中文名称仅辅助检索，以英文原名为准。查看外部链接需要网络。</p>'+
    '<p>本地工作台 v1.0 · <a href="LICENSE-EVChat.txt" target="_blank" rel="noopener">原项目 MIT 许可</a></p>','',true);
}
function guide(){
  modal('使用指南','<h3>1　从示例开始</h3><p>打开页面时会用 253J_EV_0 官方样本实时计算。点击某个细胞可查看具体组织和四项得分。左侧的“查看详情”可检查基因合并、缺失值和已匹配配体。</p>'+
    '<h3>2　导入自己的表格</h3><p>点击“导入蛋白组”，选取 CSV、TSV 或粘贴带表头的 Excel 表格。选择人类基因符号列与丰度列。不要用 UniProt 编号替代基因符号。请使用完整的非负蛋白丰度数据，不能只保留感兴趣的配体。</p>'+
    '<p>一列一个样本，可一次读取多列。分析完成后用“当前样本”切换。若数据中有注释或数值编号，请只选择丰度列。导入窗口可切回官方示例。</p>'+
    '<h3>3　筛选、比较和导出</h3><p>可将参考组织设为“肺”，再搜索“成纤维”或 fibroblast。切换图表和表格，点表格的分数列标题可更换排序指标。选择“导出结果”保存 CSV 或当前页矢量图。</p>'+
    '<p>筛选保留所选组织内的名次，翻页可看其余结果。图表按当前页缩放，绿色表示正值，橙色表示负值。分数用未四舍五入的原值排序。</p>'+
    '<p class="note">数据仅保留在当前页面的内存中，刷新或关闭后会恢复官方示例。请在关闭前导出需要的结果。</p>',
    '<button class="link push" id="sampleDownload">'+icon('download')+'下载官方示例表</button><button class="btn primary" id="ok">知道了</button>',true);
  $('sampleDownload').onclick=exampleDownload;$('ok').onclick=close;
}
function init(){
  document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
  document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
  $('guide').onclick=guide;
  $('details').onclick=details;
  $('method').onclick=$('metricsInfo').onclick=method;
  $('close').onclick=close;
  $('dialog').onclick=e=>{
    if(e.target!==$('dialog'))return;
    const d=e.target.getBoundingClientRect();
    if(e.clientX<d.left || e.clientX>d.right || e.clientY<d.top || e.clientY>d.bottom)close();
  };
  $('dialog').addEventListener('close',()=>{if(!$('dialog').open){$('dialogBody').replaceChildren();$('dialogFoot').replaceChildren();}});
  if(!eng || !window.EV_REFERENCE || !window.EV_LABELS || !window.EV_EXAMPLE)
    throw Error('未找到本地数据或评分脚本，请解压整个文件夹后再打开 index.html。');
  ref=eng.prepare(window.EV_REFERENCE,window.EV_LABELS);window.EV_REFERENCE=null;
  $('lineage').innerHTML=option('','全部谱系')+Object.entries(lineages).map(([a,b])=>option(a,b)).join('');
  $('tissue').innerHTML=option('','全部组织')+Object.entries(tissues).map(([a,b])=>option(a,b+' · '+a)).join('');
  $('tissue').onchange=$('metric').onchange=recompute;
  $('search').oninput=$('lineage').onchange=$('limit').onchange=filter;
  $('reset').onclick=reset;
  $('pick').onchange=()=>{state.active=+$('pick').value;summary();recompute();};
  $('results').onclick=e=>{
    const cell=e.target.closest('[data-cell]'), m=e.target.closest('[data-score]');
    if(cell)detail(state.visible[+cell.dataset.cell]);
    if(m){$('metric').value=m.dataset.score;recompute();}
  };
  $('chartView').onclick=()=>{state.view='chart';render();};
  $('tableView').onclick=()=>{state.view='table';render();};
  $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
  $('import').onclick=fileInput;$('export').onclick=exportModal;
  demo();
  $('export').disabled=$('import').disabled=false;
  $('status').hidden=true;$('workspace').hidden=false;
}
try{init();}catch(e){$('status').textContent='加载失败。'+e.message;console.error(e);}
})();
