/* Dual-model comparison statistics for the EV targeting workbench.
 * Pure functions, no DOM or network access. Scores from the two models are on
 * different scales; all comparison here is rank / percentile / direction only. */
(function (api) {
  'use strict';
  const lineageOrder = ['Neural and glial cells','Epithelial cells','Fibroblast, stromal and muscle',
    'Endothelial cells','Myeloid cells','T and NK cells','B and plasma cells','Other'];
  const lineageNames = {'Neural and glial cells':'神经与胶质细胞','Epithelial cells':'上皮细胞',
    'Fibroblast, stromal and muscle':'成纤维、基质与肌细胞','Endothelial cells':'内皮细胞',
    'Myeloid cells':'髓系细胞','T and NK cells':'T 与 NK 细胞','B and plasma cells':'B 细胞与浆细胞',
    'Other':'其他细胞'};

  function percentile(rank,total){
    if(!Number.isFinite(rank)||!Number.isFinite(total)||total<2)return null;
    return 100*(total-rank)/(total-1);
  }
  function averageRanks(values){
    const idx=values.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]);
    const ranks=new Array(values.length);
    for(let i=0;i<idx.length;){
      let j=i;
      while(j+1<idx.length&&idx[j+1][0]===idx[i][0])j++;
      const rank=(i+j)/2+1;
      for(let k=i;k<=j;k++)ranks[idx[k][1]]=rank;
      i=j+1;
    }
    return ranks;
  }
  function pearson(xs,ys){
    const n=xs.length;
    if(n<3)return null;
    let mx=0,my=0;
    for(let i=0;i<n;i++){mx+=xs[i];my+=ys[i];}
    mx/=n;my/=n;
    let sxy=0,sxx=0,syy=0;
    for(let i=0;i<n;i++){
      const dx=xs[i]-mx,dy=ys[i]-my;
      sxy+=dx*dy;sxx+=dx*dx;syy+=dy*dy;
    }
    if(!(sxx>0&&syy>0))return null;
    return sxy/Math.sqrt(sxx*syy);
  }
  function spearman(xs,ys){ return pearson(averageRanks(xs),averageRanks(ys)); }
  function median(values){
    const s=values.filter(Number.isFinite).slice().sort((a,b)=>a-b);
    if(!s.length)return null;
    const m=s.length>>1;
    return s.length%2?s[m]:(s[m-1]+s[m])/2;
  }

  function build({evRows, v3Rows, crosswalk, topK=10}){
    const evList=evRows||[], v3List=v3Rows||[];
    const maps=(crosswalk&&crosswalk.maps)||{};
    const evByName=new Map(evList.map(r=>[r.name,r]));
    const v3ByName=new Map(v3List.map(r=>[r.name,r]));
    const evToV3=new Map();
    for(const [v3Name,evName] of Object.entries(maps)){
      if(evByName.has(evName)) evToV3.set(evName, v3Name);
    }
    const pairs=[];
    for(const v of v3List){
      const evName=v.evMatch||maps[v.name];
      const e=evName?evByName.get(evName):null;
      if(!e)continue;
      pairs.push({
        evName:e.name, v3Name:v.name, cn:e.cn, en:e.name,
        lineage:e.lineage, evRank:e.rank, v3Rank:v.rank,
        evScore:e.score, v3Score:v.score,
        evPct:percentile(e.rank,evList.length), v3Pct:percentile(v.rank,v3List.length)
      });
    }
    const k=Math.max(1,Number(topK)||10);
    const evTop=evList.slice(0,k), v3Top=v3List.slice(0,k);
    const v3TopSet=new Set(v3Top.map(r=>r.name));
    const overlapNames=[];
    for(const e of evTop){
      const vn=evToV3.get(e.name);
      if(vn&&v3TopSet.has(vn))overlapNames.push(vn);
    }
    const matchedTop=Math.min(k,pairs.length);
    const byEv=[...pairs].sort((a,b)=>b.evScore-a.evScore||(a.evName<b.evName?-1:1)).slice(0,matchedTop);
    const byV3=[...pairs].sort((a,b)=>b.v3Score-a.v3Score||(a.v3Name<b.v3Name?-1:1)).slice(0,matchedTop);
    const v3MatchedTopSet=new Set(byV3.map(p=>p.v3Name));
    const matchedTopOverlap=byEv.filter(p=>v3MatchedTopSet.has(p.v3Name)).length;

    const rho=spearman(pairs.map(p=>p.evScore),pairs.map(p=>p.v3Score));
    const medEv=median(pairs.map(p=>p.evScore)), medV3=median(pairs.map(p=>p.v3Score));
    let agree=0;
    if(medEv!==null&&medV3!==null){
      for(const p of pairs) if((p.evScore>medEv)===(p.v3Score>medV3))agree++;
    }

    const evInfo=new Map();
    for(const e of evList){
      const vn=evToV3.get(e.name)||null;
      const v=vn?v3ByName.get(vn):null;
      const pctEv=percentile(e.rank,evList.length);
      evInfo.set(e.name,{mapped:!!v,v3Name:vn,v3Row:v,v3Rank:v?v.rank:null,v3Score:v?v.score:null,
        pctEv,v3Pct:v?percentile(v.rank,v3List.length):null,
        deltaPct:v?percentile(v.rank,v3List.length)-pctEv:null});
    }
    const v3Info=new Map();
    for(const v of v3List){
      const en=v.evMatch||maps[v.name]||null;
      const e=en?evByName.get(en):null;
      const pctV3=percentile(v.rank,v3List.length);
      v3Info.set(v.name,{mapped:!!e,evName:en,evRow:e,evRank:e?e.rank:null,evScore:e?e.score:null,
        pctV3,evPct:e?percentile(e.rank,evList.length):null,
        deltaPct:e?percentile(e.rank,evList.length)-pctV3:null});
    }

    const lineageDist=lineageOrder.map(key=>{
      const ev=evList.filter(r=>r.lineage===key).length;
      const v3=v3List.filter(r=>r.lineage===key).length;
      return {key,cn:lineageNames[key],ev,v3,
        evPct:evList.length?100*ev/evList.length:0,
        v3Pct:v3List.length?100*v3/v3List.length:0};
    });

    return {
      counts:{ev:evList.length,v3:v3List.length,matched:pairs.length,mappedTable:evToV3.size},
      topK:k,
      topKOverlap:{count:overlapNames.length,ratio:overlapNames.length/k,names:overlapNames},
      matchedTopK:{size:matchedTop,count:matchedTopOverlap,ratio:matchedTop?matchedTopOverlap/matchedTop:0},
      spearman:{rho,n:pairs.length},
      direction:{agreement:agree,n:pairs.length,ratio:pairs.length?agree/pairs.length:0,medEv,medV3},
      pairs,evInfo,v3Info,lineageDist,evToV3
    };
  }

  api.EVCompare={percentile,averageRanks,spearman,median,build,lineageOrder,lineageNames};
})(typeof window!=='undefined'?window:globalThis);
