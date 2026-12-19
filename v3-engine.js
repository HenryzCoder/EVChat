/* Frozen targeting_v3/hybrid_v1 inference. The browser uses a predecoded
 * ligand × receptor table from the same local gnn_vo1 checkpoint. */
(function(api){
  'use strict';
  const features = ['known_lr_expression_sum','gnn_weighted_mean','gnn_top_k',
    'gnn_max_per_ligand','expressed_model_receptors','receptor_expression_load','mechanism_prior'];
  function prepare(data, translations){
    const d=data;
    if (!d || d.features.join('|')!==features.join('|') ||
        d.coef.length!==7 || d.scale.some(v=>v<=0) || d.gnn.length!==d.ligands.length ||
        d.cells.length<2 || !d.hash) throw Error('targeting_V3 的参数缺失或版本不匹配。');
    const byLigand=new Map(d.ligands.map((gene,i)=>[gene,i]));
    const edges=d.edges.map(a=>new Set(a));
    const cells=d.cells.map(cell=>{
      const expr=cell.expr.map(([r,n])=>[r, Math.log2(1+n)]);
      return {name:cell.name,cn:translations[cell.name]||cell.name,expr,
        load:expr.reduce((s,p)=>s+p[1],0)};
    });
    return {d,byLigand,edges,cells};
  }
  function vector(ids,cell,model) {
    const {edges,d}=model;
    const products=[];
    let lr=0, sum=0, bestSum=0, bestWeights=0;
    for (const l of ids) {
      let top=-Infinity,topW=0;
      for(const [r,w] of cell.expr) {
        if(edges[l].has(r)) lr+=w;
        const v=d.gnn[l][r]*w;
        sum+=v;
        if(v>top){ top=v;topW=w; }
        products.push([v,w]);
      }
      bestSum+=top; bestWeights+=topW;
    }
    products.sort((a,b)=>b[0]-a[0]);
    let first=0,weights=0;
    const k=Math.min(products.length,Math.max(5,3*ids.length));
    for(let i=0;i<k;i++){first+=products[i][0];weights+=products[i][1];}
    // No measured mechanism prior in a gene list. Its pairwise direction stays neutral.
    return [lr, sum/(ids.length*cell.load),first/weights,bestSum/bestWeights,cell.expr.length,cell.load,null];
  }
  function score(genes,model){
    const {d,byLigand,cells}=model;
    const matched=[...new Set(genes)].filter(g=>byLigand.has(g)).sort();
    if(!matched.length)throw Error('没有匹配到 targeting_V3 支持的配体。请检查人类基因符号，或换用另一种模型。');
    const ids=matched.map(g=>byLigand.get(g));
    const rows=cells.map(c=>({name:c.name,cn:c.cn,features:vector(ids,c,model),score:0}));
    for(let i=0;i<rows.length;i++) {
      const a=rows[i];
      for(let j=i+1;j<rows.length;j++) {
        const b=rows[j];
        let logit=d.intercept;
        for(let k=0;k<features.length;k++) {
          const left=a.features[k],right=b.features[k];
          const direction=left==null || right==null ? 0 : Math.sign(left-right);
          logit+=d.coef[k]*(direction-d.mean[k])/d.scale[k];
        }
        const p=1/(1+Math.exp(-logit));
        a.score+=p;
        b.score+=1-p;
      }
    }
    rows.forEach(row=>{
      row.score/=rows.length-1;
      if(!Number.isFinite(row.score))throw Error('V3 分数计算失败，请检查参考数据。');
    });
    rows.sort((a,b)=>b.score-a.score || (a.name<b.name?-1:1));
    rows.forEach((r,i)=>{
      r.rank=i && rows[i-1].score.toFixed(10)===r.score.toFixed(10)?rows[i-1].rank:i+1;
    });
    return {rows,matched};
  }
  api.V3Engine={prepare,score};
})(globalThis);
