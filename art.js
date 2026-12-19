// Decorative vesicle illustration. Its shape encodes no sample measurements.
(function(){
  const canvas=document.getElementById('vesicle');
  if (!canvas || !canvas.getContext) return;
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(3,3);
  let seed=51425;
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  function dot(x,y,r,color){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  function radial(x,y,r,colors,dx=0,dy=0){
    const g=ctx.createRadialGradient(x+dx,y+dy,0,x,y,r);
    colors.forEach(([pos,col])=>g.addColorStop(pos,col));
    dot(x,y,r,g);
  }
  const x=254,y=75,R=53;
  radial(x+12,y-17,152,[[0,'#139f99'],[.48,'#087972'],[1,'#03444400']]);
  for(let i=0;i<210;i++){
    const cx=85+rnd()*235,cy=rnd()*150;
    dot(cx,cy,rnd()**3*1.25+.15,'rgba(145,252,241,'+rnd()*.47+')');
  }
  function bubble(cx,cy,r,opacity) {
    ctx.globalAlpha=opacity;
    radial(cx,cy,r*1.37,[[0,'#1d545200'],[.53,'#207d7a60'],[.72,'#78fff6bd'],[.79,'#17aaab88'],[1,'#01848a00']],-r*.3,-r*.3);
    radial(cx-r*.4,cy-r*.6,r*.52,[[0,'#c1f8f7db'],[1,'#41bfb500']]);
    ctx.globalAlpha=1;
  }
  for(const args of [[156,41,9,.56],[219,136,6,.74],[307,4,16,.45],[171,112,16,.46],[212,10,4,.85],[317,110,5,.66],[170,16,4,.41],[145,89,3.7,.72],[295,145,12,.65]])bubble(...args);
  radial(x,y,79,[[0,'#40f8d3aa'],[.55,'#62ffe4ad'],[.7,'#24c8b889'],[1,'#00857900']]);
  radial(x,y,R,[[0,'#169892'],[.36,'#088074'],[.75,'#045554'],[.96,'#6de8d2'],[1,'#c9fff7']],-16,-25);
  const points=[];
  const n=4500;
  for(let i=0;i<n;i++){
    const z=(i+.5)/n*2-1, f=i*2.39996323, t=Math.sqrt(1-z*z), a=Math.sin(f)*t,b=Math.cos(f)*t;
    const size=.6+rnd()*.85;
    const kind=rnd();
    if(z<-.1 && kind<.96) continue;
    const rr=R+rnd()*1.7;
    points.push({a,b,z,kind,size,cx:x+rr*a,cy:y+rr*b});
  }
  for (const p of points){
    const {a,b,z,kind,size,cx,cy}=p;
    const light=Math.min(1,Math.max(.1,.55-.35*b-.32*a+.22*(1-z)+.11*rnd()));
    const color=(l,s=77)=>'hsl('+(172+9*z)+' '+s+'% '+(light*l)+'%)';
    dot(cx+.3,cy+.6,size*1.45,'#003b3ec0');
    dot(cx,cy,size*1.2,color(54));
    dot(cx-.32,cy-.47,size*.62,color(88));
    if(kind>.966) {
      const m=5+rnd()*7;
      const tx=cx+a*m-1,ty=cy+b*m-1;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(tx,ty);ctx.lineWidth=1.5;ctx.lineCap='round';
      ctx.strokeStyle=color(61);ctx.stroke();
      const warm=kind>.991;
      for(let j=0;j<3;j++){
        const ex=tx+(rnd()-.5)*3.9,ey=ty+(rnd()-.5)*3.9;
        radial(ex,ey,.9+rnd()*1.6,[[0,warm?'#ffeecd':'#d1ffef'],[.4,warm?'#ffc08c':color(74)],[1,warm?'#a77647':'#006962']],-.48,-.67);
      }
    }
  }
  radial(x,y,R+.6,[[0,'#0040430f'],[.6,'#00242a57'],[.9,'#0034301c'],[.98,'#74fff437'],[1,'#88fff700']],12,16);
  bubble(313,122,16,.73);
})();
