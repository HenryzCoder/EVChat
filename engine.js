/* EVChat frozen scorer, browser port of AsiaeeLab/ev-chat src/evtropism.py.
 * Copyright (c) 2026 Amir Asiaee, James P. Long, Heather H. Pua. MIT, see LICENSE-EVChat.txt.
 * Classic script for file://, no fetch or external dependencies. */
(function (api) {
  'use strict';
  const missing = /^(?:NA|N\/A|NaN|null|#N\/A|ND|N\.D\.|-)$/i;
  const number = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
  const fail = msg => { throw Error(msg); };
  const numeric = s => number.test(s) && Number.isFinite(+s);
  const absent = s => !s || missing.test(s);
  const value = s => absent(s) ? 0 : +s;
  const maxBytes = 32 * 1024 * 1024;
  const keys = ['Z_frozen','A_frozen','B_ligand_balanced','Z_ligand_balanced'];

  function parse(text) {
    if (text.length > maxBytes) fail('表格超过 32 MB，请减少样本列后重试。');
    text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    if (!text || text.includes('\0')) fail('请提供非空的 UTF-8 CSV 或 TSV 文本表格。');
    const top = text.split('\n',1)[0];
    const sep = top.includes('\t') ? '\t' : top.includes(',') ? ',' : ';';
    const rows = [];
    let row = [], field = '', quoted = false, closed = false, fields = 0;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i] ?? '\n';
      if (quoted) {
        if (c === '"') {
          if (text[i+1] === '"') { field += '"'; i++; }
          else { quoted = false; closed = true; }
        } else field += c;
      } else if (c === sep || c === '\n') {
        row.push(field.trim());
        if (++fields > 3000000) fail('表格过大，请将多个样本拆成几份。');
        field = ''; closed = false;
        if (c === '\n') {
          if (row.some(Boolean)) {
            if (rows.length && row.length !== rows[0].length)
              fail('第 ' + (rows.length+1) + ' 条记录有 ' + row.length + ' 列，表头有 ' + rows[0].length + ' 列。请检查分隔符和空列。');
            rows.push(row);
          }
          row = [];
        }
      } else if (c === '"' && !field && !closed) quoted = true;
      else if (closed && c.trim()) fail('引号后有多余字符，请检查 CSV 分隔符。');
      else field += c;
    }
    if (quoted) fail('表格中有未闭合的双引号。');
    if (rows.length < 2 || rows[0].length < 2) fail('需要表头和数据，至少包含基因符号列和一列蛋白丰度。');
    const headers = rows.shift();
    if (headers.some(s => !s) || new Set(headers).size !== headers.length)
      fail('表头有空白或重名列，请为基因列和各样本分别命名。');
    const geneIndex = headers.findIndex(s => /^(?:gene([ _-]?(?:symbol|name)s?)?|symbol|基因(?:名|符号|名称)?)$/i.test(s));
    return { headers, rows, geneIndex: Math.max(geneIndex, 0) };
  }

  function candidateColumns(table, geneIndex) {
    const columns = [];
    table.headers.forEach((name,j) => {
      if (j === geneIndex) return;
      let count = 0, invalid = 0;
      for (const row of table.rows) {
        if (absent(row[j])) continue;
        if (numeric(row[j])) count++;
        else invalid++;
      }
      columns.push({index:j,name,count,invalid});
    });
    return columns;
  }

  function decode(packed, n) {
    const bin = atob(packed.base64);
    const bytes = new Uint8Array(bin.length);
    for (let i=0; i<bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const data = new Float64Array(bytes.buffer);
    const cols = packed.indices;
    if (data.length !== (Math.max(...cols)+1)*n) fail('参考矩阵不完整，请重新解压整个文件夹。');
    const result = new Float64Array(cols.length*n);
    for (let r=0, k=0; r<n; r++)
      for (const c of cols) result[k++] = data[c*n+r];
    return result;
  }

  // For each receptor row precompute sqrt(P-1) * centered / norm.
  function normalize(arr, p, factor=1) {
    for (let start=0; start<arr.length; start+=p) {
      let mean=0, ss=0;
      for (let k=start; k<start+p; k++) mean+=arr[k];
      mean/=p;
      for (let k=start; k<start+p; k++) { arr[k]-=mean; ss+=arr[k]**2; }
      const scale=ss ? factor/Math.sqrt(ss) : NaN;
      for (let k=start; k<start+p; k++) arr[k]*=scale;
    }
    return arr;
  }

  function prepare(data, names) {
    const n = data.cell_types.length;
    if (n!==2113 || data.ev_sides.length!==799 || data.mode!=='signal') fail('参考数据版本不匹配。');
    const categories = [...new Set(data.cell_types)].sort().map(name => {
      if (!names[name]) fail('缺少细胞分类信息。请重新解压完整文件夹。');
      return {name, cn:names[name][0], lineage:names[name][1], groups:[]};
    });
    const byName = new Map(categories.map(c=>[c.name,c]));
    data.cell_types.forEach((name,i) => byName.get(name).groups.push(i));
    const ref = {
      n, categories, tissues:data.tissues, bovine:new Set(data.bovine_genes),
      pairs:data.ev_sides, receptors:data.recipient_sides, ligands:data.unique_ligands,
      cap:data.cap, hash:data.sha256, source:data.source
    };
    for (const suffix of ['', '_bal']) {
      const genes = suffix ? ref.ligands : ref.pairs;
      const key = suffix ? 'balanced' : 'standard';
      ref[key] = {
        units:genes.map(g => g.split('+')), mean:data['sender'+suffix+'_mean'], sd:data['sender'+suffix+'_sd'],
        z:normalize(decode(data['Rz'+suffix], n), genes.length, Math.sqrt(genes.length-1)),
        a:decode(data['Rn'+suffix], n)
      };
    }
    return ref;
  }

  function preprocess(table, geneIndex, sampleIndex, ref, options={}) {
    const symbolMap = new Map();
    const stats = {rows:table.rows.length, ambiguous:0, skipped:0, duplicates:0, missing:0, zeros:0, excluded:0};
    table.rows.forEach((row,i) => {
      const gene=row[geneIndex].split(';')[0].trim();
      if (!gene || /^(?:nan|na|n\/a)$/i.test(gene)) { stats.skipped++; return; }
      if (row[geneIndex].includes(';')) stats.ambiguous++;
      const s = row[sampleIndex];
      if (absent(s)) stats.missing++;
      else if (!numeric(s)) fail('第 '+(i+2)+' 条记录的丰度不是有效数值。请移除文字或千位分隔符。');
      else if (+s<0) fail('第 '+(i+2)+' 条记录含负数，请使用未取对数的非负丰度。');
      else if (options.ranks && +s>1) fail('第 '+(i+2)+' 条记录超出 0 到 1 的范围，请检查输入类型。');
      else if (+s===0) stats.zeros++;
      if (symbolMap.has(gene)) stats.duplicates++;
      symbolMap.set(gene,Math.max(symbolMap.get(gene) || 0, value(s)));
    });
    stats.genes=symbolMap.size;
    const pos = [...symbolMap.entries()].filter(([,x])=>x>0).sort((a,b)=>a[1]-b[1]);
    stats.detected = pos.length;
    if (!pos.length) fail('没有正丰度的蛋白，请检查样本列及数据。');
    const q = new Map();
    for (let i=0; i<pos.length;) {
      let end=i+1;
      while (end<pos.length && pos[end][1]===pos[i][1]) end++;
      const rank = options.ranks ? pos[i][1] : (i+1+end)/(2*pos.length);
      for (let j=i; j<end; j++) {
        const g=pos[j][0];
        if (options.mask!==false && ref.bovine.has(g)) stats.excluded++;
        else q.set(g,rank);
      }
      i=end;
    }
    return {stats,q};
  }

  function project(ref, part, q) {
    const p=part.units.length;
    const x=Float64Array.from(part.units, subs=>Math.min(...subs.map(g=>q.get(g) || 0)));
    const u=normalize(x.map((v,i)=>Math.max(-ref.cap,Math.min(ref.cap,(v-part.mean[i])/part.sd[i]))),p);
    const Z=new Float64Array(ref.n), A=new Float64Array(ref.n);
    for (let r=0,k=0; r<ref.n; r++) {
      let z=0, a=0;
      for (let c=0; c<p; c++,k++) { z+=u[c]*part.z[k]; a+=x[c]*part.a[k]; }
      Z[r]=z; A[r]=a/p;
    }
    return {Z,A,x,u};
  }

  function mean(arr, gs) {
    let sum=0, n=0;
    for (const g of gs) if (Number.isFinite(arr[g])) {sum+=arr[g];n++;}
    return n ? sum/n : NaN;
  }

  function score(table, geneIndex, sampleIndex, ref, options={}) {
    const {stats,q}=preprocess(table,geneIndex,sampleIndex,ref,options);
    const std=project(ref,ref.standard,q);
    const bal=project(ref,ref.balanced,q);
    stats.ligands=bal.x.reduce((a,v)=>a+(v>0),0);
    stats.interactions=std.x.reduce((a,v)=>a+(v>0),0);
    if (!stats.interactions) fail('没有匹配到正丰度的 EV 配体。请使用区分大小写的人类基因符号，检查样本列和文件内容。');
    const vectors=[std.Z,std.A,bal.A,bal.Z];
    const rows=ref.categories.map(cell=>({...cell,values:vectors.map(v=>mean(v,cell.groups))}));
    if (!rows.some(r=>Number.isFinite(r.values[0]))) fail('标准化后没有可比较的变化，无法计算 Z 分数。');
    return {name:table.headers[sampleIndex], rows, vectors, stats, options:{...options},
      coverage:bal.x, pairs:std.x,
      // Per-unit inputs kept for the derivation drawer (same numbers used above).
      parts:{standard:{x:std.x,u:std.u},balanced:{x:bal.x,u:bal.u}}};
  }

  // Per-cell decomposition of the four scores. Uses the projected x/u vectors
  // cached on the score result, so on-demand calls stay cheap.
  function explainCell(sample, ref, cell, tissue='') {
    const parts=sample.parts;
    if (!parts) fail('缺少推导所需的中间数据，请重新计算。');
    const std=parts.standard, bal=parts.balanced;
    const pStd=ref.pairs.length, pBal=ref.ligands.length;
    let cols=cell.groups;
    if (tissue) {
      const g=cell.groups.find(i=>ref.tissues[i]===tissue);
      if (g===undefined) fail('该细胞不包含所选参考组织。');
      cols=[g];
    }
    const avgAt=(arr,g)=>arr[g];
    const meanOver=(arr,base,stride,c)=>{let s=0;for(const g of cols)s+=arr[g*stride+c];return s/cols.length;};
    const groups=cell.groups.map(g=>({tissue:ref.tissues[g],
      values:sample.vectors.map(v=>v[g])}));
    const tissueValues=tissue?groups.find(x=>x.tissue===tissue)?.values:null;
    const values=cell.values;
    const pairs=[];
    const ligandMap=new Map();
    for (let c=0;c<pStd;c++) {
      const x=std.x[c];
      const z=meanOver(ref.standard.z,0,pStd,c);
      const a=meanOver(ref.standard.a,0,pStd,c);
      const item={index:c,ligand:ref.pairs[c],receptor:ref.receptors[c],x,u:std.u[c],z,a,
        matched:x>0,contribZ:std.u[c]*z,contribA:x*a/pStd};
      pairs.push(item);
      if(!(x>0)) continue;
      let agg=ligandMap.get(ref.pairs[c]);
      if(!agg){agg={ligand:ref.pairs[c],x,units:0,contribZ:0,contribA:0,maxAbsZ:0};ligandMap.set(ref.pairs[c],agg);}
      agg.units++;agg.contribZ+=item.contribZ;agg.contribA+=item.contribA;
      agg.maxAbsZ=Math.max(agg.maxAbsZ,Math.abs(item.contribZ));
    }
    const balanced=[];
    for (let c=0;c<pBal;c++) {
      const x=bal.x[c];
      const z=meanOver(ref.balanced.z,0,pBal,c);
      const a=meanOver(ref.balanced.a,0,pBal,c);
      balanced.push({index:c,ligand:ref.ligands[c],x,u:bal.u[c],z,a,
        matched:x>0,contribZ:bal.u[c]*z,contribA:x*a/pBal});
    }
    const byAbs=key=>(a,b)=>Math.abs(b[key])-Math.abs(a[key]);
    const sum=(arr,key,pred=()=>true)=>arr.reduce((s,v)=>s+(pred(v)?v[key]:0),0);
    const matchedPairs=pairs.filter(p=>p.matched), matchedLigands=balanced.filter(p=>p.matched);
    return {
      cell:{name:cell.name,cn:cell.cn,lineage:cell.lineage,rank:cell.rank,total:sample.rows.length},
      values,groups,tissue,tissueValues,
      counts:{pStd,pBal,matchedPairs:matchedPairs.length,matchedLigands:matchedLigands.length},
      standard:{
        pairsCount:matchedPairs.length,
        topPairs:[...matchedPairs].sort(byAbs('contribZ')).slice(0,12),
        topBackground:[...pairs].filter(p=>!p.matched).sort(byAbs('contribZ')).slice(0,5),
        topLigands:[...ligandMap.values()].sort(byAbs('contribZ')).slice(0,10),
        sumZ:sum(pairs,'contribZ'),sumA:sum(pairs,'contribA'),
        matchedZ:sum(pairs,'contribZ',p=>p.matched),backgroundZ:sum(pairs,'contribZ',p=>!p.matched)
      },
      balanced:{
        ligandsCount:matchedLigands.length,
        topLigands:[...matchedLigands].sort(byAbs('contribZ')).slice(0,10),
        topBackground:[...balanced].filter(p=>!p.matched).sort(byAbs('contribZ')).slice(0,5),
        sumZ:sum(balanced,'contribZ'),sumA:sum(balanced,'contribA'),
        matchedZ:sum(balanced,'contribZ',p=>p.matched),backgroundZ:sum(balanced,'contribZ',p=>!p.matched)
      },
      allPairs:pairs,
      allBalanced:balanced
    };
  }

  function ranked(sample, ref, tissue='', metric=0) {
    const rows=[];
    for (const cell of sample.rows) {
      const i=tissue ? cell.groups.find(g=>ref.tissues[g]===tissue) : undefined;
      if (tissue && i===undefined) continue;
      const values=tissue ? sample.vectors.map(v=>v[i]) : cell.values;
      rows.push({...cell,values,score:values[metric]});
    }
    const validScore = r=>Number.isFinite(r.score) ? r.score : -Infinity;
    rows.sort((a,b)=>validScore(b)-validScore(a) || (a.name<b.name ? -1 : 1));
    rows.forEach((r,i)=>r.rank=!Number.isFinite(r.score) ? null : i && rows[i-1].score===r.score ? rows[i-1].rank : i+1);
    return rows;
  }

  // Avoid formula evaluation on opening arbitrary sample names in spreadsheet programs.
  function escapeCsv(x) {
    if (typeof x==='number') return Number.isFinite(x) ? String(x) : '';
    let s=String(x ?? '');
    if (/^\s*[=+\-@＝＋－＠]/.test(s) || /^[\t\r\n]/.test(s)) s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  function csv(rows) { return '\uFEFF'+rows.map(row=>row.map(escapeCsv).join(',')).join('\r\n')+'\r\n'; }
  api.EVEngine = {parse,candidateColumns,prepare,score,ranked,explainCell,csv,keys,maxBytes};
})(globalThis);
