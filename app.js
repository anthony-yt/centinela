let Z=1.6;
const Z0=1.6, PX=22, MIN_PASO=15, PASOS=24, N=30, K_VIENTO=0.11, RADIO=2, HORIZ=PASOS*MIN_PASO;
const VEC=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
const DIRN={0:'norte',45:'noreste',90:'este',135:'sureste',180:'sur',225:'suroeste',270:'oeste',315:'noroeste'};
const COMB={0:0,1:1.0,2:0.9,3:0.3,4:0.6,5:0.8,6:0,7:0.1,8:0};
const TONO={0:[191,227,244],1:[198,224,205],2:[226,236,204],3:[197,224,213],4:[236,229,190],5:[218,231,196],6:[207,211,218],7:[234,223,203],8:[240,242,245]};
const ICON={ hosp:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', muni:'M3 21h18v-2H3v2zM5 17h2v-7H5v7zm4 0h2v-7H9v7zm4 0h2v-7h-2v7zm4 0h2v-7h-2v7zM12 2 2 8v1h20V8L12 2z',
  aero:'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z', bomb:'M12 3 2 11h3v9h5v-6h4v6h5v-9h3L12 3z' };
ICON.urb = ICON.muni;
const svg=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[id]}"/></svg>`;
const mulberry=a=>function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const $=id=>document.getElementById(id);
const COLC={rojo:'#DC2626',ambar:'#D97706',azul:'#1D4ED8',verde:'#15803D',gris:'#6B7280'};
const S={ reg:0, pas:0, dir:270, vel:2, hr:45, pb:0.22, t:120, rapidez:1, anim:false, focos:[], manual:false, ens:null, P:null, ult:null, bit:[], capas:{P:true,R:true,A:true,T:true,V:true,G:false}, sucio:true, fondo:'natural', v3:false, rot:.35, tilt:.62, zoom:1, pan:{x:0,y:0} };
let R,W,H,HA,cls,elev,tipo,veg,ACT,BASE,baseCv,heatCv,heatCx,sombra;
let resultadosCargados=null, errorResultados='', intentoResultados=0;
const cv=$('mapa');let cx=cv.getContext('2d');const cx0=cx;
const dentro=s=>s&&s.x>=0&&s.y>=0&&s.x<W&&s.y<H;

// ===== Zona =====
function cargarRegion(k){
  document.querySelector('details.v').open=false; // #16: el viento de prueba no pasa a otra región
  S.reg=k; R=DATA.regiones[k]; W=R.W; H=R.H; HA=R.celdaKm*R.celdaKm*100;
  S.pb=R.pb||0.22; $('pb').value=Math.round(S.pb*100);
  cls=Uint8Array.from(R.cls.split('').map(Number)); elev=Float32Array.from(R.elev);
  tipo=new Uint8Array(W*H); veg=new Float32Array(W*H);
  for(let i=0;i<W*H;i++){const c=cls[i];tipo[i]=c===0?1:c===6?2:0;veg[i]=COMB[c];}
  ACT=R.sitios.filter(s=>s.tipo==='activo'); BASE=R.sitios.find(s=>s.tipo==='base')||null;
  cv.width=W*PX; cv.height=H*PX; cv.style.setProperty('--ar',W/H); iniPT(); S.zoom=1; S.pan={x:0,y:0};
  // relieve: sombreado de laderas con luz desde el noroeste
  sombra=new Float32Array(W*H); let mx=1e-6;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const g=(a,b)=>elev[Math.min(H-1,Math.max(0,b))*W+Math.min(W-1,Math.max(0,a))];
    const dx=g(x+1,y)-g(x-1,y), dy=g(x,y+1)-g(x,y-1); const v=(dx+dy)/1.414; sombra[y*W+x]=v; mx=Math.max(mx,Math.abs(v));}
  S.mx=mx;S.e0=Math.min(...elev);for(let i=0;i<W*H;i++)sombra[i]=sombra[i]/mx;
  baseCv=document.createElement('canvas'); heatCv=document.createElement('canvas'); heatCv.width=W; heatCv.height=H; heatCx=heatCv.getContext('2d');
  pintarBase();
  $('zsub').textContent=R.sub;document.querySelector('.aviso').textContent=R.aviso;
  // detecciones
  const sel=$('pas'); sel.innerHTML='';
  R.pasadas.forEach((p,j)=>{const n=p.focos.filter(f=>f.dentro).length;if(!n)return;const o=document.createElement('option');o.value=j;
    o.textContent=p.real?`${p.fecha.slice(8)} ago, ${reloj0(p)} (hora de Perú) · ${n} foco${n>1?'s':''}`:'Foco de ejemplo (sin detecciones guardadas)';sel.appendChild(o);});
  let mj=0,mxf=-1;R.pasadas.forEach((p,j)=>{const m=Math.max(...p.focos.filter(f=>f.dentro).map(f=>f.frp),-1);if(m>mxf){mxf=m;mj=j;}});
  sel.value=mj; cargarPasada(mj); aplicarVivo(); pintarVivo();
}
function reloj0(p){const m=((parseInt(p.hora.slice(0,2),10)*60+parseInt(p.hora.slice(2),10)-300)%1440+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
const VEGC={0:[58,140,222],1:[27,110,52],2:[168,198,78],3:[110,175,170],4:[236,205,92],5:[146,168,58],6:[148,148,160],7:[206,172,132],8:[240,242,245]};
const NOMV={1:'Bosque',2:'Pastizal',4:'Cultivos',5:'Matorral',6:'Zona urbana',0:'Agua',7:'Suelo desnudo',3:'Humedal'};
const RAMPA=[[0,[74,170,96]],[5,[190,214,90]],[12,[245,200,70]],[20,[240,130,50]],[30,[200,40,40]]];
function rampa(v){let a=RAMPA[0],b=RAMPA[RAMPA.length-1];for(let k=0;k<RAMPA.length-1;k++)if(v>=RAMPA[k][0]&&v<=RAMPA[k+1][0]){a=RAMPA[k];b=RAMPA[k+1];break;}
  const f=Math.max(0,Math.min(1,(v-a[0])/((b[0]-a[0])||1)));return[a[1][0]+(b[1][0]-a[1][0])*f,a[1][1]+(b[1][1]-a[1][1])*f,a[1][2]+(b[1][2]-a[1][2])*f];}
const hs=(a,b)=>{let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
function samp(A,u,v){const x0=Math.max(0,Math.min(W-1,Math.floor(u))),y0=Math.max(0,Math.min(H-1,Math.floor(v))),x1=Math.min(W-1,x0+1),y1=Math.min(H-1,y0+1),fx=Math.max(0,Math.min(1,u-x0)),fy=Math.max(0,Math.min(1,v-y0));
  return(A[y0*W+x0]*(1-fx)+A[y0*W+x1]*fx)*(1-fy)+(A[y1*W+x0]*(1-fx)+A[y1*W+x1]*fx)*fy;}
const TEJA=[[196,160,140],[186,148,126],[168,170,182],[206,186,164],[160,140,132]];
function pintarBase(){
  const F=6,fw=W*F,fh=H*F,m=S.fondo||'natural',pal=m==='veg'?VEGC:TONO,cm=R.celdaKm*1000;
  const wM=new Float32Array(W*H),uM=new Float32Array(W*H),sl=new Float32Array(W*H),R0=new Float32Array(W*H),G0=new Float32Array(W*H),B0=new Float32Array(W*H);
  S.CR=new Float32Array(W*H);S.CG=new Float32Array(W*H);S.CB=new Float32Array(W*H);
  const g=(a,b)=>elev[Math.min(H-1,Math.max(0,b))*W+Math.min(W-1,Math.max(0,a))];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,c=cls[i];wM[i]=c===0?1:0;uM[i]=c===6?1:0;
    const t=(c===0||c===6)?pal[1]:(pal[c]||pal[1]);R0[i]=t[0];G0[i]=t[1];B0[i]=t[2];
    const dx=(g(x+1,y)-g(x-1,y))/(2*cm),dy=(g(x,y+1)-g(x,y-1))/(2*cm);sl[i]=Math.atan(Math.hypot(dx,dy))*180/Math.PI;
    const cc=m==='pend'?(c===0?[191,227,244]:rampa(sl[i])):(pal[c]||pal[1]);S.CR[i]=cc[0];S.CG[i]=cc[1];S.CB[i]=cc[2];}
  // alturas de los vértices para la vista 3D
  const V=W+1,EXG=12;S.Zv=new Float32Array(V*(H+1));
  for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){let a=0,n=0;for(const[dx,dy]of[[-1,-1],[0,-1],[-1,0],[0,0]]){const x=i+dx,y=j+dy;if(x>=0&&y>=0&&x<W&&y<H){a+=elev[y*W+x];n++;}}S.Zv[j*V+i]=((a/n)-S.e0)/cm*EXG;}
  const Ef=new Float32Array(fw*fh);
  for(let py=0;py<fh;py++){const v=(py+.5)/F-.5;for(let px=0;px<fw;px++)Ef[py*fw+px]=samp(elev,(px+.5)/F-.5,v);}
  const e=(px,py)=>Ef[Math.max(0,Math.min(fh-1,py))*fw+Math.max(0,Math.min(fw-1,px))];
  const s=document.createElement('canvas');s.width=fw;s.height=fh;const c=s.getContext('2d'),im=c.createImageData(fw,fh),d=im.data;
  const kR=S.capas.R?(m==='natural'?0.34:0.14):0, den=(S.mx||1)*0.55;
  for(let py=0;py<fh;py++)for(let px=0;px<fw;px++){
    const u=(px+.5)/F-.5,v=(py+.5)/F-.5,k=(py*fw+px)*4;
    let sh=((e(px+F,py)-e(px-F,py))+(e(px,py+F)-e(px,py-F)))/1.414/den;sh=Math.max(-1,Math.min(1,sh));
    let r,gg,b;
    if(m==='pend'){const q=rampa(samp(sl,u,v));r=q[0];gg=q[1];b=q[2];}
    else{r=samp(R0,u,v);gg=samp(G0,u,v);b=samp(B0,u,v);const n=(hs(px,py)-.5)*0.04;r*=1+n;gg*=1+n;b*=1+n;}
    const kk=1+kR*sh;r*=kk;gg*=kk;b*=kk;
    const w=samp(wM,u,v);
    if(w>.42){const a=Math.min(1,(w-.42)/.16),wc=pal[0],sw=0.97+0.05*hs(px>>2,py>>2);r=r*(1-a)+wc[0]*sw*a;gg=gg*(1-a)+wc[1]*sw*a;b=b*(1-a)+wc[2]*sw*a;}
    const uu=samp(uM,u,v);
    if(uu>.45&&m!=='pend'){const a=Math.min(1,(uu-.45)/.12),bx=Math.floor(px/3),by=Math.floor(py/3),calle=(px%3===0||py%3===0);
      const t0=calle?[222,224,230]:TEJA[(hs(bx,by)*5)|0],t=[t0[0]*.55+207*.45,t0[1]*.55+211*.45,t0[2]*.55+218*.45],sv=0.96+0.08*hs(bx+7,by);r=r*(1-a)+t[0]*sv*a;gg=gg*(1-a)+t[1]*sv*a;b=b*(1-a)+t[2]*sv*a;}
    d[k]=Math.max(0,Math.min(255,r));d[k+1]=Math.max(0,Math.min(255,gg));d[k+2]=Math.max(0,Math.min(255,b));d[k+3]=255;}
  c.putImageData(im,0,0);
  baseCv.width=W*PX;baseCv.height=H*PX;const bc=baseCv.getContext('2d');bc.imageSmoothingEnabled=true;bc.imageSmoothingQuality='high';bc.drawImage(s,0,0,W*PX,H*PX);
  leyF();
}
function leyF(){const el=$('leyF');if(!el)return;
  const pal=S.fondo==='veg'?VEGC:TONO;
  const agua=pal[0];
  $('leyBase').innerHTML=`<span><i class="ley-cuadro" style="--muestra:rgb(${agua})"></i>Agua</span>`+
    (S.fondo==='pend'?'<span>Zona urbana: ver Terreno o Vegetación</span>':`<span><i class="ley-cuadro" style="--muestra:rgb(${pal[6]})"></i>Zona urbana</span>`)+
    '<span><i class="ley-foco"></i>Foco de incendio</span>';
  $('leyIconos').innerHTML=[['hosp','Hospital'],['muni','Municipalidad / lugar urbano'],['aero','Aeropuerto'],['bomb','Base de bomberos']].map(([k,n])=>`<span>${svg(k)}${n}</span>`).join('');
  if(S.fondo==='veg')el.innerHTML=[1,2,4,5,6,7,3,0].map(k=>`<div><i style="background:rgb(${VEGC[k]})"></i>${NOMV[k]}</div>`).join('');
  else if(S.fondo==='pend')el.innerHTML='<div class="gp"></div><div class="gl"><span>0°</span><span>15°</span><span>30°+</span></div>';
  else el.innerHTML='';}
function idxV(p){const d=(new Date(p.fecha+'T00:00:00Z')-new Date(R.viento[0][4]+':00Z'))/36e5;return Math.max(0,Math.min(R.viento.length-1,Math.round(d+parseInt(p.hora.slice(0,2),10))));}
function cargarPasada(j){
  S.pas=j; S.manual=false; S.colocar=false; S.vivo=null; const p=R.pasadas[j]; selManual(false); uiFoco();
  S.focos=p.focos.filter(f=>f.dentro).map(f=>({x:Math.round(f.x),y:Math.round(f.y),frp:f.frp}));
  const v=R.viento[idxV(p)]; S.real=v; S.vel=v[0]; S.dir=Math.round(v[1]/45)*45%360; S.hr=v[2];
  S.t=Math.min(S.t,HORIZ); ref();
}

// ===== Simulación =====
function corrida(rng){
  const est=new Uint8Array(W*H),cnt=new Uint8Array(W*H),lle=new Uint8Array(W*H).fill(255);
  const sp=((S.dir+180)%360)*Math.PI/180, hF=1-0.6*(S.hr/100);
  const fw=VEC.map(([dx,dy])=>Math.exp(K_VIENTO*S.vel*Math.cos(Math.atan2(dx,-dy)-sp)));
  S.focos.forEach(f=>{let i=f.y*W+f.x;if(tipo[i]!==0||veg[i]===0){for(const[dx,dy]of VEC){const x=f.x+dx,y=f.y+dy;if(x>=0&&y>=0&&x<W&&y<H&&tipo[y*W+x]===0&&veg[y*W+x]>0){i=y*W+x;break;}}}
    if(tipo[i]===0&&veg[i]>0){est[i]=1;lle[i]=0;}});
  for(let p=1;p<=PASOS;p++){
    const nu=[];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(est[i]!==0||tipo[i]!==0||veg[i]===0)continue;let ne=1;
      for(let k=0;k<8;k++){const nx=x+VEC[k][0],ny=y+VEC[k][1];if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(est[j]!==1)continue;
        ne*=1-Math.min(0.95,S.pb*veg[i]*fw[7-k]*hF*Math.exp(0.012*(elev[i]-elev[j])));}
      if(ne<1&&rng()<1-ne)nu.push(i);}
    for(let i=0;i<W*H;i++)if(est[i]===1){cnt[i]++;if(cnt[i]>=2)est[i]=2;}
    nu.forEach(i=>{est[i]=1;lle[i]=p;});
  }
  return lle;
}
function ensamble(){
  const r=mulberry(777);S.ens=[];for(let n=0;n<N;n++)S.ens.push(corrida(r));
  S.P=[];for(let s=0;s<=PASOS;s++){const a=new Float32Array(W*H);for(const run of S.ens)for(let i=0;i<W*H;i++)if(run[i]<=s)a[i]++;for(let i=0;i<W*H;i++)a[i]/=N;S.P.push(a);}
}
function probT(i,t){
  if(S.resultado){
    const llegada=S.resultado.llegadas[i];
    return llegada>=0&&llegada<=t?S.resultado.probabilidades[i]:0;
  }
  const s=t/MIN_PASO,a=Math.min(PASOS,Math.floor(s)),b=Math.min(PASOS,a+1),f=s-a;
  return S.P[a][i]*(1-f)+S.P[b][i]*f;
}
function etaResultados(celdas){
  const {probabilidades,llegadas}=S.resultado;
  let prob=0, eta=null;
  for(const i of celdas){
    if(probabilidades[i]>prob||(probabilidades[i]===prob&&prob>0&&llegadas[i]<eta)){
      prob=probabilidades[i];
      eta=llegadas[i];
    }
  }
  return {prob,eta};
}
function etaSimulacion(celdas){
  const ts=[];
  for(const r of S.ens){
    let m=255;
    for(const i of celdas)if(r[i]<m)m=r[i];
    if(m!==255)ts.push(m);
  }
  ts.sort((p,q)=>p-q);
  const q=f=>ts.length?ts[Math.min(ts.length-1,Math.floor(ts.length*f))]*MIN_PASO:null;
  return {prob:ts.length/N,eta:q(0.5),lo:q(0.2),hi:q(0.8)};
}
function eta(s){
  if(!dentro(s))return{prob:0,eta:null,dkm:0};
  if(s._eta&&s._eta.k===S.ensId)return s._eta.v;
  const cx0=Math.round(s.x),cy0=Math.round(s.y);
  // celdas combustibles más cercanas al punto; si el punto está en zona urbana, el fuego "llega" al borde combustible más próximo
  let dmin=1e9;for(let y=Math.max(0,cy0-8);y<=Math.min(H-1,cy0+8);y++)for(let x=Math.max(0,cx0-8);x<=Math.min(W-1,cx0+8);x++)
    if(tipo[y*W+x]===0&&veg[y*W+x]>0)dmin=Math.min(dmin,Math.hypot(x-cx0,y-cy0));
  const rad=Math.max(RADIO+0.3,dmin+0.5),cel=[];
  for(let y=Math.max(0,Math.floor(cy0-rad));y<=Math.min(H-1,Math.ceil(cy0+rad));y++)for(let x=Math.max(0,Math.floor(cx0-rad));x<=Math.min(W-1,Math.ceil(cx0+rad));x++)
    if(Math.hypot(x-cx0,y-cy0)<=rad&&tipo[y*W+x]===0&&veg[y*W+x]>0)cel.push(y*W+x);
  const v=S.resultado?etaResultados(cel):etaSimulacion(cel);
  v.dkm=Math.max(0.8,rad*R.celdaKm);
  v.noSim=v.prob===0&&noSimulado(focoCercano(s));
  s._eta={k:S.ensId,v};return v;
}
function nivel(e){
  if(e.prob>=0.5&&e.eta!==null&&e.eta<=90)return{t:'Alertar ahora',c:'rojo',o:0};
  if(e.prob>=0.3&&e.eta!==null&&e.eta<=240)return{t:'Preparar',c:'ambar',o:1};
  if(e.prob>=0.1)return{t:'Vigilar',c:'azul',o:2};
  if(e.noSim)return{t:'No simulado',c:'gris',o:3};
  return{t:'Sin riesgo',c:'verde',o:3};
}
// ===== Focos que el modelo no simuló =====
// Un resultado del modelo puede partir de solo algunos focos de la detección.
function noSimulado(f){
  const sim=S.resultado?.focosSimulados;
  return !!(f&&sim)&&!sim.some(q=>Math.abs(q.x-f.x)<=1&&Math.abs(q.y-f.y)<=1);
}
const focoCercano=a=>S.focos.length?S.focos.reduce((m,q)=>Math.hypot(q.x-a.x,q.y-a.y)<Math.hypot(m.x-a.x,m.y-a.y)?q:m):null;
function avisoNoSimulados(){
  const n=S.focos.length,k=S.focos.filter(noSimulado).length;
  return k?`Solo se simuló ${n-k} de ${n} focos. Los otros ${k} no se han calculado.`:'';
}
// una etiqueta por grupo: se omite si un foco no simulado anterior está a menos de 3 celdas
const etiquetar=f=>noSimulado(f)&&!S.focos.slice(0,S.focos.indexOf(f)).some(q=>noSimulado(q)&&Math.hypot(q.x-f.x,q.y-f.y)<3);
function etiquetaNoSimulado(px,py,izq){ // cerca del borde derecho, la etiqueta va a la izquierda del foco
  const x=izq?px-11*Z:px+11*Z;
  cx.font=`600 ${11*Z}px "Segoe UI",sans-serif`;cx.textAlign=izq?'right':'left';cx.textBaseline='middle';cx.lineJoin='round';
  cx.lineWidth=4*Z;cx.strokeStyle='rgba(255,255,255,.95)';cx.strokeText('No simulado',x,py);
  cx.fillStyle='#4B5563';cx.fillText('No simulado',x,py);cx.textBaseline='alphabetic';cx.textAlign='left';
}
function reloj(min){const p=R.pasadas[S.pas],h=S.vivo?S.vivo.hora_dato.slice(11,13)+S.vivo.hora_dato.slice(14,16):p&&(p.real||S.resultado)?p.hora:null;if(!h)return null;const m=((parseInt(h.slice(0,2),10)*60+parseInt(h.slice(2),10)-300+min)%1440+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
const hm=m=>m===null?'—':m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?' '+String(m%60).padStart(2,'0')+' min':''}`;

// ===== Dibujo =====
function colHeat(p,out){ // transparente -> amarillo -> naranja -> rojo oscuro
  if(p<0.02){out[3]=0;return;}
  const st=[[0.02,253,224,71,55],[0.25,251,191,36,115],[0.5,234,88,12,155],[0.8,185,28,28,180],[1,127,29,29,195]];
  let a=st[0],b=st[st.length-1];for(let k=0;k<st.length-1;k++)if(p>=st[k][0]&&p<=st[k+1][0]){a=st[k];b=st[k+1];break;}
  const f=b[0]===a[0]?0:(p-a[0])/(b[0]-a[0]);out[0]=a[1]+(b[1]-a[1])*f;out[1]=a[2]+(b[2]-a[2])*f;out[2]=a[3]+(b[3]-a[3])*f;out[3]=a[4]+(b[4]-a[4])*f;
}
const ISO=[[4,'1 h'],[8,'2 h'],[16,'4 h']];
function contorno(Pf){
  const seg=[],L=0.5,v=(x,y)=>(x<0||y<0||x>=W||y>=H)?0:(tipo[y*W+x]===0?Pf[y*W+x]:0);
  const ip=(a,b)=>(L-a)/((b-a)||1e-9);
  for(let y=-1;y<H;y++)for(let x=-1;x<W;x++){
    const a=v(x,y),b=v(x+1,y),c=v(x+1,y+1),d=v(x,y+1);
    const m=(a>=L?8:0)|(b>=L?4:0)|(c>=L?2:0)|(d>=L?1:0); if(m===0||m===15)continue;
    const T=[x+ip(a,b),y],Rt=[x+1,y+ip(b,c)],B=[x+ip(d,c),y+1],Lf=[x,y+ip(a,d)];
    const t={1:[Lf,B],2:[B,Rt],3:[Lf,Rt],4:[T,Rt],5:[T,Lf,B,Rt],6:[T,B],7:[T,Lf],8:[T,Lf],9:[T,B],10:[T,Rt,Lf,B],11:[T,Rt],12:[Lf,Rt],13:[B,Rt],14:[Lf,B]}[m];
    for(let k=0;k<t.length;k+=2)seg.push([(t[k][0]+.5)*PX,(t[k][1]+.5)*PX,(t[k+1][0]+.5)*PX,(t[k+1][1]+.5)*PX]);
  }
  return seg;
}
function isocronas(){
  S.iso=ISO.map(([s,t])=>{
    const p=S.resultado?S.resultado.probabilidades.map((_,i)=>probT(i,s*MIN_PASO)):S.P[s];
    return {t,seg:contorno(p)};
  });
}
function dibIso(){
  const COL=['#7F1D1D','#B45309','#1D4ED8'],usados=[];
  S.iso.forEach(({t,seg},n)=>{if(!seg.length)return;
    cx.lineJoin='round';cx.lineCap='round';
    cx.strokeStyle='rgba(255,255,255,.95)';cx.lineWidth=5*Z;cx.beginPath();seg.forEach(q=>{cx.moveTo(q[0],q[1]);cx.lineTo(q[2],q[3]);});cx.stroke();
    cx.strokeStyle=COL[n];cx.lineWidth=2.4*Z;cx.beginPath();seg.forEach(q=>{cx.moveTo(q[0],q[1]);cx.lineTo(q[2],q[3]);});cx.stroke();
    cx.font=`bold ${13*Z}px "Segoe UI",sans-serif`;cx.textAlign='center';cx.textBaseline='middle';
    [0.5,0.15,0.85,0.3,0.7].forEach(f=>{const q=seg[Math.floor(seg.length*f)];if(!q)return;const mx=(q[0]+q[2])/2,my=(q[1]+q[3])/2,w=cx.measureText(t).width+10*Z;if(usados.some(u=>Math.hypot(u[0]-mx,u[1]-my)<(t===u[2]?170:46)*Z))return;usados.push([mx,my,t]);
      cx.fillStyle='#fff';cx.beginPath();cx.roundRect(mx-w/2,my-10*Z,w,20*Z,10*Z);cx.fill();cx.lineWidth=1.5*Z;cx.strokeStyle=COL[n];cx.stroke();
      cx.fillStyle='#111827';cx.fillText(t,mx,my+.5*Z);});
    cx.textBaseline='alphabetic';});
}
const PT=[];
function iniPT(){PT.length=0;for(let i=0;i<260;i++)PT.push({x:Math.random()*W,y:Math.random()*H,h:[],a:(Math.random()*80)|0,f:Math.random()*6.28});}
function dibViento(en3){ // corrientes que ondulan sobre el terreno (no caen rectas como la lluvia)
  if(!S.capas.V)return;
  const ang=((S.dir+180)%360)*Math.PI/180,fx=Math.sin(ang),fy=-Math.cos(ang),sp=0.045+S.vel*0.026;
  cx.lineCap='round';cx.lineJoin='round';
  PT.forEach(p=>{
    p.a++;p.x+=fx*sp;p.y+=fy*sp;
    const w=Math.sin(p.a*0.13+p.f)*0.3;
    p.h.push([p.x-fy*w,p.y+fx*w]);if(p.h.length>22)p.h.shift();
    if(p.a>130||p.x<0||p.y<0||p.x>W||p.y>H){p.x=Math.random()*W;p.y=Math.random()*H;p.a=0;p.h=[];return;}
    const pts=p.h.map(q=>en3?P3(q[0],q[1],zOf(q[0],q[1])+.1):[q[0]*PX,q[1]*PX]);
    const fade=Math.min(1,p.a/14,(130-p.a)/18);
    if(pts.length<2)return;
    cx.beginPath();cx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)cx.lineTo(pts[i][0],pts[i][1]);
    cx.strokeStyle=`rgba(30,41,59,${0.22*fade})`;cx.lineWidth=3.2*Z;cx.stroke();
    cx.strokeStyle=`rgba(255,255,255,${0.85*fade})`;cx.lineWidth=1.7*Z;cx.stroke();
  });
}
function llama(px,py,f){
  const fl=0.5+0.5*Math.sin(performance.now()/90+px*.13),r=(20+8*fl+Math.min(10,((f&&f.frp)||6)/2))*Z;
  const g=cx.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,205,70,.85)');g.addColorStop(.4,'rgba(249,115,22,.42)');g.addColorStop(1,'rgba(249,115,22,0)');
  cx.fillStyle=g;cx.beginPath();cx.arc(px,py,r,0,6.3);cx.fill();
}
// ----- vista 3D (relieve, bosque y edificios) -----
function prep3(){const c=Math.cos(S.rot),sn=Math.sin(S.rot),o=[];
  for(let i=0;i<W*H;i++){const x=(i%W)+.5-W/2,y=((i/W)|0)+.5-H/2;o.push([i,x*sn+y*c]);}
  o.sort((a,b)=>a[1]-b[1]);S.ord=o.map(q=>q[0]);S.ordRot=S.rot;}
function P3(x,y,z){const X=x-W/2,Y=y-H/2,c=Math.cos(S.rot),sn=Math.sin(S.rot);
  return[S.cx+(X*c-Y*sn)*S.sc,S.cy+(X*sn+Y*c)*S.sc*S.tilt-z*S.sc];}
const zOf=(x,y)=>(samp(elev,x-.5,y-.5)-S.e0)/(R.celdaKm*1000)*12;
function poly(pts,col){cx.fillStyle=cx.strokeStyle=col;cx.lineWidth=1;cx.beginPath();pts.forEach((q,k)=>k?cx.lineTo(q[0],q[1]):cx.moveTo(q[0],q[1]));cx.closePath();cx.fill();cx.stroke();}
const rgb=(r,g,b)=>`rgb(${r|0},${g|0},${b|0})`;
function caja(x,y,sx,sy,z,hh,al,o,roof){
  const B=[[x,y],[x+sx,y],[x+sx,y+sy],[x,y+sy]];
  const lo=B.map(q=>P3(q[0],q[1],z)),hi=B.map(q=>P3(q[0],q[1],z+hh)),cc=Math.cos(S.rot),sn=Math.sin(S.rot);
  const dep=k=>{const k2=(k+1)%4,mx=(B[k][0]+B[k2][0])/2-W/2,my=(B[k][1]+B[k2][1])/2-H/2;return mx*sn+my*cc;};
  const mix=c=>al>0?[c[0]*(1-al)+o[0]*al,c[1]*(1-al)+o[1]*al,c[2]*(1-al)+o[2]*al]:c;
  [0,1,2,3].sort((p,q)=>dep(p)-dep(q)).forEach(k=>{const k2=(k+1)%4,w=mix([166,168,180].map(v=>v*(0.8+0.2*((k&1)?1:0.8))));poly([lo[k],lo[k2],hi[k2],hi[k]],rgb(...w));});
  poly(hi,rgb(...mix(roof)));
}
function manzana(x,y,z,al,o){ // una celda urbana = varias construcciones de distinta altura
  for(let a=0;a<2;a++)for(let b=0;b<2;b++){const h=hs(x*2+a,y*2+b);caja(x+a*.5+.07,y+b*.5+.07,.36,.36,z,.16+.55*h*h,al,o,TEJA[(h*5)|0]);}
}
function escena3(){
  const cw=cv.width,ch=cv.height;
  const gr=cx.createLinearGradient(0,0,0,ch);gr.addColorStop(0,'#E3ECF6');gr.addColorStop(1,'#B7C6D8');cx.fillStyle=gr;cx.fillRect(0,0,cw,ch);
  S.sc=cw/(W*1.3)*S.zoom;S.cy=ch*0.42+S.pan.y;S.cx=cw/2+S.pan.x;
  if(S.ordRot!==S.rot)prep3();
  const o=[0,0,0,0],V=W+1,Zv=S.Zv,natural=S.fondo!=='pend';
  for(const i of S.ord){
    const x=i%W,y=(i/W)|0;
    const z00=Zv[y*V+x],z10=Zv[y*V+x+1],z11=Zv[(y+1)*V+x+1],z01=Zv[(y+1)*V+x];
    let r=S.CR[i],g=S.CG[i],b=S.CB[i];const sh=1+0.30*sombra[i];r*=sh;g*=sh;b*=sh;
    let al=0;if(S.capas.P&&tipo[i]===0){colHeat(probT(i,S.t),o);al=Math.min(0.92,o[3]/255*1.15);if(al>0){r=r*(1-al)+o[0]*al;g=g*(1-al)+o[1]*al;b=b*(1-al)+o[2]*al;}}
    poly([P3(x,y,z00),P3(x+1,y,z10),P3(x+1,y+1,z11),P3(x,y+1,z01)],rgb(r,g,b));
    if(!natural)continue;
    const cl=cls[i],zc=(z00+z11)/2,h1=hs(x,y);
    if(cl===1&&h1<.66){const jx=(hs(x+3,y)-.5)*.5,jy=(hs(x,y+3)-.5)*.5,q=P3(x+.5+jx,y+.5+jy,zc),hw=.30*S.sc,hh=.80*S.sc;
      let tr=18+14*h1,tg=88+24*h1,tb=44;if(al>0){tr=tr*(1-al*.85)+o[0]*al*.85;tg=tg*(1-al*.85)+o[1]*al*.85;tb=tb*(1-al*.85)+o[2]*al*.85;}
      poly([[q[0]-hw,q[1]],[q[0]+hw,q[1]],[q[0],q[1]-hh]],rgb(tr,tg,tb));}
    else if(cl===5&&h1<.5){const q=P3(x+.5,y+.5,zc);let tr=120,tg=140,tb=50;if(al>0){tr=tr*(1-al)+o[0]*al;tg=tg*(1-al)+o[1]*al;tb=tb*(1-al)+o[2]*al;}
      cx.fillStyle=rgb(tr,tg,tb);cx.beginPath();cx.arc(q[0],q[1]-.12*S.sc,.24*S.sc,0,6.3);cx.fill();}
    else if(cl===6){manzana(x,y,zc,al,o);}
  }
  // líneas de llegada
  if(S.capas.T&&S.iso){const COL=['#7F1D1D','#B45309','#1D4ED8'];
    S.iso.forEach(({seg},n)=>{if(!seg.length)return;const pp=(px,py)=>{const x=px/PX,y=py/PX;return P3(x,y,zOf(x,y)+.06);};
      cx.lineJoin='round';cx.lineCap='round';
      [['rgba(255,255,255,.9)',5],[COL[n],2.4]].forEach(([c0,w0])=>{cx.strokeStyle=c0;cx.lineWidth=w0*Z;cx.beginPath();seg.forEach(q=>{const a=pp(q[0],q[1]),b=pp(q[2],q[3]);cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);});cx.stroke();});});}
}
function dibujar3D(ts){
  Z=Z0;
  const cw=cv.width,ch=cv.height;
  const key=[S.zoom.toFixed(2),S.pan.x|0,S.pan.y|0,S.rot.toFixed(3),S.tilt.toFixed(3),Math.round(S.t/3),S.fondo,S.capas.P,S.capas.T,S.capas.R,S.ensId,S.reg,S.pas].join('|');
  if(S.k3!==key){if(!S.sc3)S.sc3=document.createElement('canvas');S.sc3.width=cw;S.sc3.height=ch;cx=S.sc3.getContext('2d');escena3();cx=cx0;S.k3=key;}
  cx.clearRect(0,0,cw,ch);cx.drawImage(S.sc3,0,0);
  const ph=(Math.sin(ts/380)+1)/2;
  S.focos.forEach(f=>{const q=P3(f.x+.5,f.y+.5,zOf(f.x+.5,f.y+.5));llama(q[0],q[1],f);cx.beginPath();cx.arc(q[0],q[1],(4+Math.min(4,(f.frp||6)/4))*Z,0,6.3);cx.fillStyle='#7F1D1D';cx.fill();cx.lineWidth=2*Z;cx.strokeStyle='#fff';cx.stroke();if(etiquetar(f))etiquetaNoSimulado(q[0],q[1],f.x>W-8);});
  const pin=(a,col,k,pul)=>{const q=P3(a.x+.5,a.y+.5,zOf(a.x+.5,a.y+.5));cx.strokeStyle=col;cx.lineWidth=3*Z;cx.beginPath();cx.moveTo(q[0],q[1]);cx.lineTo(q[0],q[1]-24*Z);cx.stroke();
    cx.fillStyle=col;cx.beginPath();cx.arc(q[0],q[1],4*Z,0,6.3);cx.fill();marcador(q[0],q[1]-38*Z,col,k,pul,a.nombre);};
  if(S.capas.A){if(BASE&&dentro(BASE))pin(BASE,'#374151','bomb',0);ACT.forEach(a=>{if(!dentro(a))return;const n=nivel(eta(a));pin(a,COLC[n.c],a.id,n.o===0?ph:0);});etiquetas();}
  dibViento(true);
  brujula();
}
function heat(){
  const im=heatCx.createImageData(W,H),o=[0,0,0,0];
  for(let i=0;i<W*H;i++){colHeat(tipo[i]===0?probT(i,S.t):0,o);im.data[i*4]=o[0];im.data[i*4+1]=o[1];im.data[i*4+2]=o[2];im.data[i*4+3]=o[3];}
  heatCx.putImageData(im,0,0);
}
const P2={};for(const k in ICON)P2[k]=new Path2D(ICON[k]);
function icono(k,px,py,tam,col){cx.save();cx.translate(px-tam/2,py-tam/2);cx.scale(tam/24,tam/24);cx.fillStyle=col;cx.fill(P2[k]);cx.restore();}
function etiquetas(){ // nombres de los lugares; si dos se pisan, el siguiente baja una línea
  const L=S.lab||[];S.lab=[];if(!L.length)return;
  cx.font=`600 ${12*Z}px "Segoe UI",sans-serif`;cx.textAlign='center';cx.textBaseline='top';cx.lineJoin='round';
  const h=15*Z,usadas=[];
  L.forEach(([t,x,y])=>{const w=cx.measureText(t).width+6*Z;
    while(usadas.some(u=>Math.abs(u[0]-x)<(u[2]+w)/2&&Math.abs(u[1]-y)<h))y+=h;usadas.push([x,y,w]);
    cx.lineWidth=4*Z;cx.strokeStyle='rgba(255,255,255,.95)';cx.strokeText(t,x,y);cx.fillStyle='#111827';cx.fillText(t,x,y);});
  cx.textBaseline='alphabetic';}
function marcador(px,py,col,k,pulso,nom){
  if(nom)(S.lab=S.lab||[]).push([nom,px,py+18*Z]); // #13: el nombre se dibuja después, encima de todos los íconos
  if(pulso){const r=(16+8*pulso)*Z;cx.beginPath();cx.arc(px,py,r,0,6.3);cx.fillStyle=col+'33';cx.fill();}
  cx.save();cx.shadowColor='rgba(0,0,0,.35)';cx.shadowBlur=8;cx.beginPath();cx.arc(px,py,15*Z,0,6.3);cx.fillStyle='#fff';cx.fill();cx.restore();
  cx.lineWidth=3*Z;cx.strokeStyle=col;cx.beginPath();cx.arc(px,py,15*Z,0,6.3);cx.stroke();icono(k,px,py,18*Z,'#111827');
}
function dibujar(ts){
  if(S.v3){dibujar3D(ts);return;}
  cx.clearRect(0,0,cv.width,cv.height);cx.save();cx.translate(S.pan.x,S.pan.y);cx.scale(S.zoom,S.zoom);Z=Z0/S.zoom;cx.drawImage(baseCv,0,0);
  if(S.capas.P){cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';cx.drawImage(heatCv,0,0,W*PX,H*PX);}
  if(S.capas.G){cx.strokeStyle='rgba(17,24,39,.14)';cx.lineWidth=1.2/S.zoom;cx.beginPath();for(let x=0;x<=W;x++){cx.moveTo(x*PX+.5,0);cx.lineTo(x*PX+.5,H*PX);}for(let y=0;y<=H;y++){cx.moveTo(0,y*PX+.5);cx.lineTo(W*PX,y*PX+.5);}cx.stroke();}
  if(S.capas.T&&S.iso)dibIso();
  dibViento(false);
  const ph=(Math.sin(ts/380)+1)/2;
  S.focos.forEach(f=>{const px=(f.x+.5)*PX,py=(f.y+.5)*PX;llama(px,py,f);cx.beginPath();cx.arc(px,py,(9+5*ph)*Z,0,6.3);cx.strokeStyle=`rgba(127,29,29,${0.7-0.4*ph})`;cx.lineWidth=2*Z;cx.stroke();
    cx.beginPath();cx.arc(px,py,(4+Math.min(4,(f.frp||6)/4))*Z,0,6.3);cx.fillStyle='#7F1D1D';cx.fill();cx.lineWidth=2*Z;cx.strokeStyle='#fff';cx.stroke();if(etiquetar(f))etiquetaNoSimulado(px,py,f.x>W-8);});
  if(S.capas.A){
    if(BASE&&dentro(BASE))marcador((BASE.x+.5)*PX,(BASE.y+.5)*PX,'#374151','bomb',0,BASE.nombre);
    ACT.forEach(a=>{if(!dentro(a))return;const n=nivel(eta(a));marcador((a.x+.5)*PX,(a.y+.5)*PX,COLC[n.c],a.id,n.o===0?ph:0,a.nombre);});etiquetas();
  }
  cx.restore();Z=Z0;
  brujula();
}
function brujula(){
  const _sc=Math.max(cv.clientWidth/cv.width,cv.clientHeight/cv.height)||1,CX0=Math.max(0,(cv.width-cv.clientWidth/_sc)/2),CY0=Math.max(0,(cv.height-cv.clientHeight/_sc)/2);
  let ang=((S.dir+180)%360)*Math.PI/180;const bx=CX0+46*Z,by=CY0+46*Z;
  if(S.v3){ // #16: en 3D la flecha sigue el giro e inclinación del mapa (misma proyección que P3)
    const fx=Math.sin(ang),fy=-Math.cos(ang),c=Math.cos(S.rot),sn=Math.sin(S.rot);
    ang=Math.atan2(fx*c-fy*sn,-(fx*sn+fy*c)*S.tilt);}
  cx.save();cx.translate(bx,by);cx.shadowColor='rgba(0,0,0,.25)';cx.shadowBlur=10*Z;cx.fillStyle='rgba(255,255,255,.96)';cx.beginPath();cx.arc(0,0,30*Z,0,6.3);cx.fill();cx.restore();
  cx.save();cx.translate(bx,by);cx.scale(Z,Z);cx.rotate(ang);cx.fillStyle='#1D4ED8';cx.beginPath();cx.moveTo(0,-21);cx.lineTo(10,2);cx.lineTo(3.5,2);cx.lineTo(3.5,19);cx.lineTo(-3.5,19);cx.lineTo(-3.5,2);cx.lineTo(-10,2);cx.closePath();cx.fill();cx.restore();
  cx.font=`bold ${13*Z}px "Segoe UI",sans-serif`;cx.textAlign='left';cx.lineJoin='round';cx.lineWidth=4*Z;cx.strokeStyle='rgba(255,255,255,.95)';
  const tv=`Viento del ${DIRN[S.dir]} · ${S.vel.toFixed(1)} m/s`;cx.strokeText(tv,CX0+14*Z,by+30*Z+16*Z);cx.fillStyle='#111827';cx.fillText(tv,CX0+14*Z,by+30*Z+16*Z);
}

// ===== Paneles =====
const tl=()=>{const m=Math.round(S.t),r=reloj(m),b=m===0?'Detección':m<60?`+${m} min`:`+${Math.floor(m/60)} h${m%60?' '+String(m%60).padStart(2,'0'):''}`;return `Vista mapa: ${b}${r?' · '+r:''}`;};
function tiempo(){
  $('tl').textContent=tl();$('t').value=S.t;$('tT').textContent=tl();
  let a=0;for(let i=0;i<W*H;i++)if(tipo[i]===0)a+=probT(i,S.t);$('kA').textContent=Math.round(a*HA).toLocaleString('es-PE');
  S.sucio=true;
}
// distancia real (km) del foco más cercano a un lugar
const kmFoco=a=>S.focos.length?Math.min(...S.focos.map(q=>Math.hypot(q.x-a.x,q.y-a.y)))*R.celdaKm:null;
// el usuario cambió el viento en "Probar otro viento"
const vientoDePrueba=()=>!!S.real&&(S.vel!==S.real[0]||S.dir!==Math.round(S.real[1]/45)*45%360);
function porque(top){const e=top.e,a=top.a;
  if(top.n.o>1){$('porqueD').style.display='none';return;}
  $('porqueD').style.display='';
  const d=kmFoco(a);
  if(S.resultado){
    $('porqueT').textContent=`${fuenteResultados()}: cerca de ${a.nombre}, la celda de mayor probabilidad marca ${Math.round(e.prob*100)} % y una llegada estimada de ${hm(e.eta)}. El foco más cercano está a ${d===null?'—':d.toFixed(1)} km. Es una estimación del prototipo.`+(avisoNoSimulados()?' '+avisoNoSimulados():'');
    return;
  }
  $('porqueT').textContent=`Calculamos ${N} escenarios posibles del avance del fuego: en ${Math.round(e.prob*N)} llega a ${a.nombre}`+(e.eta!==null?`, casi siempre en ${hm(e.lo)} a ${hm(e.hi)}`:'')+`. El foco más cercano está a ${d===null?'—':d.toFixed(1)} km, con viento del ${DIRN[S.dir]} a ${S.vel.toFixed(1)} m/s y humedad de ${S.hr} %. Es una estimación aproximada, aún no comprobada con incendios reales: úsala para decidir qué atender primero, no como hora exacta.`;
}
function vigilar(f){ // el agente avisa cuando algo empeora, pero no actúa solo
  const cur={};f.forEach(o=>cur[o.a.id]=o.n.o);
  if(S.vig&&S.vigR===S.reg){const w=f.find(o=>S.vig[o.a.id]!==undefined&&o.n.o<S.vig[o.a.id]&&o.n.o<=1);
    if(w){$('agT').textContent=`${w.a.nombre} pasó a "${w.n.t}". ¿Preparo el mensaje de alerta? No se envía nada hasta que lo confirmes.`;$('agente').classList.add('v');}}
  S.vig=cur;S.vigR=S.reg;
}
$('agOk').onclick=()=>{$('agente').classList.remove('v');if(!$('alerta').disabled)$('alerta').click();};
$('agNo').onclick=()=>$('agente').classList.remove('v');
function paneles(){
  $('prueba').hidden=!vientoDePrueba();
  $('velO').textContent=S.vel.toFixed(1)+' m/s';$('dir').value=String(S.dir);$('vel').value=S.vel;$('pbO').textContent=Math.round(S.pb*100)+' %';
  const v=S.real,p=R.pasadas[S.pas];
  $('era').textContent=S.manual?'Foco colocado a mano.':S.vivo?`Datos en vivo del simulador (actualización n.° ${S.vivo.secuencia}, dato de las ${reloj(0)} hora de Perú). Los tiempos se cuentan desde ese dato. Viento: ${v[0]} m/s del ${DIRN[Math.round(v[1]/45)*45%360]}, humedad ${v[2]} %.`:(p.real?'':'No hay detecciones guardadas de esta zona: foco de ejemplo. ')+`Los tiempos se cuentan desde esta detección. Viento ERA5: ${v[0]} m/s del ${DIRN[Math.round(v[1]/45)*45%360]}, humedad ${v[2]} %.`;
  const f=ACT.map(a=>({a,e:eta(a)})).map(o=>({...o,n:nivel(o.e)})).sort((p,q)=>p.n.o-q.n.o||((p.e.eta??9e9)-(q.e.eta??9e9)));
  const top=f[0];
  vigilar(f);if(top.n.o>1)$('agente').classList.remove('v');document.body.classList.toggle('emerg',top.n.o===0); // #6: sin puntos en riesgo, se oculta el aviso azul
  const activo=top&&top.n.o<=2;
  $('cardM').className='card estado vista-m e-'+(activo?top.n.c:'verde');
  $('titM').className='titular '+(activo?top.n.c:'verde');
  $('titM').innerHTML=activo?`${top.n.t}: ${top.a.nombre}<small>Llegada más probable: ~${hm(top.e.eta)}</small>${reloj(top.e.eta??0)&&top.e.eta!==null?'<small class="hr">hacia las '+reloj(top.e.eta)+' (hora de Perú)</small>':''}`:f.some(o=>o.e.noSim)?`Sin riesgo en lo simulado<small>Hay lugares junto a focos no simulados</small>`:`Sin puntos críticos en riesgo<small>Mantener vigilancia</small>`;
  porque(top);
  const ul=$('lstM');ul.innerHTML='';
  f.forEach(({a,e,n})=>{const li=document.createElement('li');li.className='fila';li.innerHTML=`${svg(a.id)}<div class="n">${a.nombre}</div><div class="t ${n.c}"><span>${n.t}</span>${e.eta!==null&&n.o<=2?'Llegada ~'+hm(e.eta):''}</div>`;ul.appendChild(li);});
  $('alerta').disabled=top.n.o>1;
  const lt=$('lstT');lt.innerHTML='';f.forEach(({a,e})=>{const li=document.createElement('li');li.className='fila';li.innerHTML=`<div>${a.nombre}</div><div>${e.noSim?'No simulado':Math.round(e.prob*100)+' %'}</div>`;lt.appendChild(li);});
  $('rangoArea').hidden=!!S.resultado;
  const grilla=`Grilla ${W} × ${H} celdas de ${R.celdaKm*1000} m`;
  if(S.resultado){
    $('kG').textContent=grilla+' · '+fuenteResultados();
  }else{
    const ar=S.ens.map(r=>{let c=0;for(let i=0;i<W*H;i++)if(r[i]<=8)c++;return c*HA;}).sort((a,b)=>a-b);
    $('kR').textContent=`${Math.round(ar[Math.floor(N*.1)]).toLocaleString('es-PE')}–${Math.round(ar[Math.floor(N*.9)]).toLocaleString('es-PE')}`;
    $('kG').textContent=`${grilla} · ${N} corridas · paso de ${MIN_PASO} min.`;
  }
  // bomberos
  let d=1e9;if(BASE&&dentro(BASE))S.focos.forEach(q=>{d=Math.min(d,Math.hypot(q.x-BASE.x,q.y-BASE.y)*R.celdaKm);});
  $('bKm').innerHTML=d<1e9?`${d.toFixed(1)} km<small>~${Math.round(d*1.4/30*60)} min por carretera (est.)</small>`:'—';
  $('bKmE').textContent=BASE?'De la base al foco más cercano':'No hay una base registrada en esta zona';
  const alto=[];for(let i=0;i<W*H;i++)if(tipo[i]===0&&probT(i,120)>0.3)alto.push(i);
  let av='—',ba='—',baE='Barrera natural en el avance';
  if(alto.length&&S.focos.length){const c=l=>{let a=0,b=0;l.forEach(i=>{a+=i%W;b+=Math.floor(i/W);});return{x:a/l.length,y:b/l.length};};
    const c0=c(S.focos.map(q=>q.y*W+q.x)),c1=c(alto),dx=c1.x-c0.x,dy=c1.y-c0.y,L=Math.hypot(dx,dy);
    if(L>0.8){av=['Norte','Noreste','Este','Sureste','Sur','Suroeste','Oeste','Noroeste'][Math.round(((Math.atan2(dx,-dy)*180/Math.PI+360)%360)/45)%8];
      const ux=dx/L,uy=dy/L;ba='Ninguna';for(let s=1;s<80;s++){const x=Math.round(c0.x+ux*s),y=Math.round(c0.y+uy*s);if(x<0||y<0||x>=W||y>=H)break;
        if(tipo[y*W+x]!==0){ba=`${(s*R.celdaKm).toFixed(1)} km`;baE=tipo[y*W+x]===1?'Hasta el agua, en el avance':'Hasta la zona urbana, en el avance';break;}}}else av='Sin avance claro';}
  if(BASE&&S.focos.length&&dentro(BASE)){const q=S.focos.slice().sort((a,b)=>Math.hypot(a.x-BASE.x,a.y-BASE.y)-Math.hypot(b.x-BASE.x,b.y-BASE.y))[0],g=Math.round((Math.atan2(q.x-BASE.x,-(q.y-BASE.y))*180/Math.PI+360)%360)%360;
    $('bRu').innerHTML=`${g}°<small>${['Norte','Noreste','Este','Sureste','Sur','Suroeste','Oeste','Noroeste'][Math.round(g/45)%8]}</small>`;$('bRuE').textContent='Rumbo de la base al foco más cercano';}else{$('bRu').textContent='—';$('bRuE').textContent='';}
  $('bAv').textContent=av;$('bBa').textContent=ba;$('bBaE').textContent=baE;
  // #13: lugares a proteger visibles en el panel, no solo en el despacho
  const pr=proteger(),lb=$('lstB');lb.innerHTML='';
  if(!pr.length)lb.innerHTML=`<li class="fila"><div class="n">${f.some(o=>o.e.noSim)?'Sin riesgo en lo simulado; hay lugares no simulados':'Sin puntos críticos en riesgo'}</div></li>`;
  pr.forEach(({a,e})=>{const n=nivel(e),li=document.createElement('li');li.className='fila';li.innerHTML=`${svg(a.id)}<div class="n">${a.nombre}</div><div class="t ${n.c}"><span>${n.t}</span>~${hm(e.eta)}</div>`;lb.appendChild(li);});
}
const proteger=()=>ACT.map(a=>({a,e:eta(a)})).filter(o=>o.e.eta!==null&&o.e.prob>=0.3).sort((p,q)=>p.e.eta-q.e.eta);
function focoBase(){if(!S.focos.length)return null;if(!BASE)return S.focos[0]; // foco más cercano a la base (el mismo que usan la distancia y el rumbo)
  return S.focos.slice().sort((a,b)=>Math.hypot(a.x-BASE.x,a.y-BASE.y)-Math.hypot(b.x-BASE.x,b.y-BASE.y))[0];}
function coordFoco(){const q=focoBase(),c=q&&coord(q.x+.5,q.y+.5);return c?c[0].toFixed(5)+', '+c[1].toFixed(5):null;}
function ref(){
  const anterior=S.resultado;
  S.resultado=resultadosCargados?.zona===R.id&&resultadosCargados.pasada===S.pas&&
    !S.manual&&!S.vivo&&!vientoDePrueba()&&S.pb===(R.pb||0.22)?resultadosCargados:null;
  if((anterior||S.resultado)&&anterior!==S.resultado){
    S.vig=null;
    $('agente').classList.remove('v');
    $('mf').classList.remove('abierto');
  }
  S.ensId=(S.ensId||0)+1;
  if(!S.resultado)ensamble();
  isocronas();
  heat();
  const aviso=avisoNoSimulados();
  $('avisoModelo').textContent=aviso;$('avisoModelo').hidden=!aviso;$('leyNoSim').hidden=!aviso;
  paneles();
  tiempo();
  pintarResultados();
}

function coord(x,y){const S2=R.sitios.filter(q=>q.lat!==undefined);if(S2.length<2)return null;
  const n=S2.length,mx=S2.reduce((a,b)=>a+b.x,0)/n,my=S2.reduce((a,b)=>a+b.y,0)/n,ml=S2.reduce((a,b)=>a+b.lon,0)/n,mt=S2.reduce((a,b)=>a+b.lat,0)/n;
  const kx=S2.reduce((a,b)=>a+(b.x-mx)*(b.lon-ml),0)/(S2.reduce((a,b)=>a+(b.x-mx)**2,0)||1),ky=S2.reduce((a,b)=>a+(b.y-my)*(b.lat-mt),0)/(S2.reduce((a,b)=>a+(b.y-my)**2,0)||1);
  return[mt+(y-my)*ky,ml+(x-mx)*kx];}
function copiar(t,ok){const fin=()=>toast(ok,false);if(navigator.clipboard)navigator.clipboard.writeText(t).then(fin,()=>{});else{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();fin();}}
// ===== Alerta con confirmación y deshacer =====
const hora=()=>new Date().toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'});
function horaEscenario(){
  const p=R.pasadas[S.pas],h0=reloj(0);
  if(S.vivo&&h0)return `Dato en vivo: ${h0} (hora de Perú) · Emitido: ${hora()}`;
  if(!S.manual&&p&&(p.real||S.resultado)&&h0)return `Detección: ${p.fecha.slice(8)} ago, ${h0} (hora de Perú) · Emitido: ${hora()}`;
  return `Hora de emisión: ${hora()}`;
}
function marcaPrueba(){
  if(S.resultado)return `Fuente: ${fuenteResultados()}\n`+(avisoNoSimulados()?avisoNoSimulados()+'\n':'');
  return vientoDePrueba()?'*** ESCENARIO DE PRUEBA: viento modificado a mano, no es el real ***\n':'';
}
function msgM(){
  const f=ACT.map(a=>({a,e:eta(a)})).map(o=>({...o,n:nivel(o.e)})).filter(o=>o.n.o<=1).sort((p,q)=>p.n.o-q.n.o);
  return marcaPrueba()+`ALERTA DE INCENDIO FORESTAL (prototipo)\n${horaEscenario()} · ${R.muni}\nViento del ${DIRN[S.dir]}, ${S.vel.toFixed(1)} m/s.\n\n`+f.map(({a,e,n})=>`${n.t.toUpperCase()}: ${a.nombre}, foco más cercano a ${kmFoco(a)===null?'—':kmFoco(a).toFixed(1)} km, llegada más probable en ~${hm(e.eta)}${reloj(e.eta??0)&&e.eta!==null?' (hacia las '+reloj(e.eta)+')':''}`).concat(noSimLista()).join('\n')+`\n\nSolicitado: activar evacuación preventiva y confirmar recepción.`;
}
function msgB(){
  if(!BASE)return 'SOLICITUD DE DESPACHO (prototipo)\nNo hay una base de bomberos registrada en esta zona.';
  let d=1e9;S.focos.forEach(q=>{d=Math.min(d,Math.hypot(q.x-BASE.x,q.y-BASE.y)*R.celdaKm);});
  const r=proteger(),cf=coordFoco();
  return marcaPrueba()+`SOLICITUD DE DESPACHO (prototipo)\n${horaEscenario()} · ${BASE.nombre}\nFoco a ${d.toFixed(1)} km de la base (~${Math.round(d*1.4/30*60)} min).`+(cf?`\nCoordenadas del foco más cercano a la base: ${cf}`:'')+`\n\nProteger primero:\n`+(r.length?r.map(o=>`- ${o.a.nombre}, llegada más probable ~${hm(o.e.eta)}${reloj(o.e.eta??0)&&o.e.eta!==null?' (hacia las '+reloj(o.e.eta)+')':''}`).join('\n'):'- Sin puntos críticos en riesgo.')+noSimLista().map(l=>'\n'+l).join('');
}
const noSimLista=()=>ACT.filter(a=>eta(a).noSim).map(a=>`NO SIMULADO: ${a.nombre}, junto a un foco que el modelo no calculó.`);
let tT=null,envio=null;
// #12: el aviso con "Deshacer" no se cierra solo; además cualquier envío se puede anular desde el historial
const toast=(t,u)=>{$('toastT').textContent=t;$('und').style.display=u?'':'none';$('toast').classList.add('v');clearTimeout(tT);if(!u)tT=setTimeout(()=>$('toast').classList.remove('v'),8000);};
$('tcer').onclick=()=>{clearTimeout(tT);$('toast').classList.remove('v');};
const reg=(t,env)=>{const o={t:`${hora()} · ${$('usr').dataset.n||'Operador'} · ${t}`,base:t,env:!!env,anul:false};S.bit.unshift(o);pintarBit();return o;};
function pintarBit(){const ul=$('bit');ul.innerHTML='';S.bit.slice(0,4).forEach(x=>{const li=document.createElement('li');li.textContent=x.t+(x.anul?' (anulado)':'');ul.appendChild(li);});
  if($('mh').classList.contains('abierto'))pintarHist();}
function pintarHist(){const ul=$('histL');ul.innerHTML='';
  if(!S.bit.length){ul.innerHTML='<li>Aún no hay acciones en esta sesión.</li>';return;}
  S.bit.forEach(x=>{const li=document.createElement('li');if(x.anul)li.className='anul';const s=document.createElement('span');s.textContent=x.t;li.appendChild(s);
    if(x.env&&!x.anul){const b=document.createElement('button');b.textContent='Anular';b.setAttribute('aria-label','Anular: '+x.base);b.onclick=()=>anular(x);li.appendChild(b);}
    else if(x.anul){const e=document.createElement('em');e.textContent='Anulado';li.appendChild(e);}
    ul.appendChild(li);});}
function anular(o){if(!o||o.anul)return;o.anul=true;if(S.ult===o)S.ult=null;reg('Anulado: '+o.base);toast('Anulado: '+o.base+'.',false);}
const abrir=(t,x,e)=>{$('mt').textContent=t;$('mx').textContent=x;envio=e;$('mf').classList.add('abierto');$('vol').focus();};
const enPrueba=t=>vientoDePrueba()?t+' · viento de prueba':t;
$('alerta').onclick=()=>abrir(enPrueba('Confirmar alerta'),msgM(),enPrueba('Alerta registrada (prueba, no se envió a nadie)'));
$('despacho').onclick=()=>abrir(enPrueba('Confirmar despacho'),msgB(),enPrueba('Despacho registrado (prueba, no se envió a nadie)'));
$('copC').onclick=()=>{const c=coordFoco(),de=BASE?'Foco más cercano a '+BASE.nombre:'Foco detectado';
  copiar(c?`${de}: ${c}`:'Sin foco',c?`Coordenadas copiadas: ${de}.`:'No hay foco para copiar.');};
$('cop').onclick=()=>copiar($('mx').textContent,'Mensaje copiado.');
$('hist').onclick=()=>{$('mh').classList.add('abierto');pintarHist();};
$('cerrarH').onclick=()=>$('mh').classList.remove('abierto');
$('mh').onclick=e=>{if(e.target.id==='mh')$('mh').classList.remove('abierto');};
const CUENTAS={tam:{rol:'m',zonas:[0],n:'Defensa Civil · Tambopata'},b70:{rol:'b',zonas:[0],n:'Bomberos N° 70'},cp:{rol:'m',zonas:[1],n:'Defensa Civil · Coronel Portillo'},b46:{rol:'b',zonas:[1],n:'Bomberos N° 46'},pic:{rol:'m',zonas:[2],n:'Defensa Civil · Picota'},demo:{rol:'m',zonas:[0,1,2],n:'Demostración',demo:true}};
function pref(){try{if(S.cuenta)localStorage.setItem('centinela_'+S.cuentaId,JSON.stringify({fondo:S.fondo,v3:S.v3,capas:S.capas}));}catch(_){}}
$('entrar').onclick=()=>{
  const fal=!CUENTAS[$('inst').value]?'inst':!$('usu').value.trim()?'usu':!$('pwd').value?'pwd':null;
  if(fal){$('cerrada').textContent=fal==='inst'?'Selecciona tu institución para ingresar.':'Escribe tu usuario y contraseña para ingresar.';$('cerrada').classList.add('v','err');$(fal).focus();return;}
  $('cerrada').classList.remove('v','err');
  const id=$('inst').value,a=CUENTAS[id];S.cuenta=a;S.cuentaId=id;
  let pr=null;try{pr=JSON.parse(localStorage.getItem('centinela_'+id)||'null');}catch(_){}
  if(pr){S.fondo=pr.fondo||'natural';Object.assign(S.capas,pr.capas||{});}
  [['cP','P'],['cR','R'],['cA','A'],['cT','T'],['cV','V'],['cG','G']].forEach(([i,k])=>$(i).checked=!!S.capas[k]);
  document.querySelectorAll('[name=fondo]').forEach(r=>r.checked=r.value===S.fondo);
  $('zona').innerHTML=a.zonas.map(k=>`<option value="${k}">${DATA.regiones[k].nombre}</option>`).join('');
  $('zona').style.display=a.zonas.length>1?'':'none';
  $('segRol').style.display=a.demo?'':'none';
  S.anim=false;iconoPlay();cargarRegion(a.zonas[0]);rol(a.rol);vista(pr?!!pr.v3:false);
  $('usr').dataset.n=a.n;$('usr').textContent=a.n+' · '+$('usu').value;$('salir').style.display='';$('login').classList.add('oculto');
  if(pr)toast('Recordamos tu vista anterior.',false);
};
$('salir').onclick=()=>{ // #15: cerrar sesión de verdad y avisarlo
  const n=$('usr').dataset.n||'tu cuenta';
  S.anim=false;iconoPlay();$('mf').classList.remove('abierto');$('mh').classList.remove('abierto');$('toast').classList.remove('v');
  $('inst').value='';$('usu').value='';$('pwd').value='';$('usr').textContent='';delete $('usr').dataset.n;$('salir').style.display='none';
  $('cerrada').textContent=`Sesión cerrada (${n}). Ingresa de nuevo para continuar.`;$('cerrada').classList.remove('err');$('cerrada').classList.add('v');
  $('login').classList.remove('oculto');$('inst').focus();};
$('pwd').onkeydown=$('usu').onkeydown=e=>{if(e.key==='Enter')$('entrar').click();};
$('vol').onclick=()=>$('mf').classList.remove('abierto');
$('mf').onclick=e=>{if(e.target.id==='mf')$('mf').classList.remove('abierto');};
$('env').onclick=()=>{$('mf').classList.remove('abierto');S.ult=reg(envio,true);toast(envio+'. Puedes deshacerlo aquí o desde "Ver historial".',true);};
$('und').onclick=()=>anular(S.ult);

// ===== Controles =====
const dif=fn=>{clearTimeout(S._d);S._d=setTimeout(fn,120);};
$('zona').innerHTML=DATA.regiones.map((r,k)=>`<option value="${k}">${r.nombre}</option>`).join('');
$('zona').onchange=e=>{S.anim=false;iconoPlay();cargarRegion(+e.target.value);};
$('pas').onchange=e=>{if(e.target.value==='manual')return;cargarPasada(+e.target.value); if(VIVO.visto)pausarVivo(true);}; // elegir una detección guardada pausa los datos en vivo
$('dir').onchange=e=>{S.dir=+e.target.value;ref();};
$('vel').oninput=e=>{S.vel=+e.target.value;$('velO').textContent=S.vel.toFixed(1)+' m/s';dif(ref);};
$('pb').oninput=e=>{S.pb=+e.target.value/100;$('pbO').textContent=Math.round(S.pb*100)+' %';dif(ref);};
$('real').onclick=()=>{const v=S.real;S.vel=v[0];S.dir=Math.round(v[1]/45)*45%360;S.hr=v[2];ref();};
$('pruebaReal').onclick=()=>$('real').click();
$('t').oninput=e=>{S.t=+e.target.value;S.anim=false;iconoPlay();heat();tiempo();};
cv.onclick=e=>{if(S.v3||S.arr){S.arr=false;return;}if(!S.colocar)return;const r=cv.getBoundingClientRect(),sc=Math.max(r.width/cv.width,r.height/cv.height),ox=(r.width-cv.width*sc)/2,oy=(r.height-cv.height*sc)/2,x=Math.floor(((e.clientX-r.left-ox)/sc-S.pan.x)/(S.zoom*PX)),y=Math.floor(((e.clientY-r.top-oy)/sc-S.pan.y)/(S.zoom*PX));
  if(x<0||y<0||x>=W||y>=H||tipo[y*W+x]!==0||veg[y*W+x]===0){toast('Ahí no hay vegetación.',false);return;}
  if(!confirm('¿Colocar un foco manual aquí? Se reemplazarán los focos de la detección. Podrás volver con "Volver a la detección".'))return;
  S.focos=[{x,y}];S.manual=true;S.colocar=false;selManual(true);uiFoco();toast('Foco manual colocado. Usa "Volver a la detección" para recuperar los focos reales.',false);ref();};
/* ===== #1: colocar foco a mano solo en modo explícito ===== */
function selManual(on){
  const sel=$('pas'),o=sel.querySelector('option[value="manual"]');
  if(on){
    let m=o;
    if(!m){m=document.createElement('option');m.value='manual';m.textContent='Foco manual (colocado por ti)';sel.appendChild(m);}
    sel.value='manual';
  }else if(o){o.remove();sel.value=String(S.pas);}
}
function uiFoco(){
  const c=$('btnColocar'),v=$('btnVolver');if(!c||!v)return;
  c.textContent=S.colocar?'Cancelar (haz clic en el mapa)':'Colocar foco';
  c.setAttribute('aria-pressed',!!S.colocar);
  v.hidden=!S.manual;
}
const bC=document.createElement('button');bC.id='btnColocar';bC.type='button';
const bV=document.createElement('button');bV.id='btnVolver';bV.type='button';bV.textContent='Volver a la detección';bV.hidden=true;
$('pas').insertAdjacentElement('afterend',bV);$('pas').insertAdjacentElement('afterend',bC);
bC.onclick=()=>{
  if(S.v3){toast('Cambia a la vista 2D para colocar un foco.',false);return;}
  S.colocar=!S.colocar;uiFoco();
  if(S.colocar)toast('Haz clic en el mapa donde quieres el foco.',false);
};
bV.onclick=()=>{cargarPasada(S.pas);aplicarVivo();toast('Volviste a la detección.',false);};
uiFoco();
document.querySelectorAll('[name=fondo]').forEach(r=>r.onchange=()=>{S.fondo=r.value;pintarBase();pref();});
const vista=v=>{S.v3=v;S.zoom=1;S.pan={x:0,y:0};document.body.classList.toggle('v3',v);$('v2').setAttribute('aria-pressed',!v);$('v3').setAttribute('aria-pressed',v);cv.style.cursor=v?'grab':'crosshair';};
$('v2').onclick=()=>{vista(false);pref();};$('v3').onclick=()=>{vista(true);pref();};
const esc=()=>{const r=cv.getBoundingClientRect(),sc=Math.max(r.width/cv.width,r.height/cv.height);return{r,sc,ox:(r.width-cv.width*sc)/2,oy:(r.height-cv.height*sc)/2};};
function aCanvas(e){const{r,sc,ox,oy}=esc();return[(e.clientX-r.left-ox)/sc,(e.clientY-r.top-oy)/sc];}
function limitar(){const z=S.zoom;
  if(S.v3){S.pan.x=Math.max(-cv.width*z*.6,Math.min(cv.width*z*.6,S.pan.x));S.pan.y=Math.max(-cv.height*z*.6,Math.min(cv.height*z*.6,S.pan.y));}
  else{S.pan.x=Math.min(0,Math.max(cv.width*(1-z),S.pan.x));S.pan.y=Math.min(0,Math.max(cv.height*(1-z),S.pan.y));}}
function zoomEn(f,p){const z1=S.zoom,z2=Math.max(1,Math.min(6,z1*f));if(z2===z1)return;const r=z2/z1;
  const o=S.v3?[cv.width/2,cv.height*0.42]:[0,0];p=p||(S.v3?o:[cv.width/2,cv.height/2]);
  const q=[p[0]-o[0],p[1]-o[1]];S.pan.x=q[0]-(q[0]-S.pan.x)*r;S.pan.y=q[1]-(q[1]-S.pan.y)*r;S.zoom=z2;limitar();
  cv.style.cursor=(S.v3||z2>1)?'grab':'crosshair';}
$('pas').addEventListener('change',()=>{S.zoom=1;S.pan={x:0,y:0};cv.style.cursor=S.v3?'grab':'crosshair';}); // #5: al cambiar de detección se vuelve a ver el mapa completo
$('zi').onclick=()=>zoomEn(1.4);$('zo').onclick=()=>zoomEn(1/1.4);$('zr').onclick=()=>{S.zoom=1;S.pan={x:0,y:0};cv.style.cursor=S.v3?'grab':'crosshair';};
cv.addEventListener('wheel',e=>{e.preventDefault();zoomEn(e.deltaY<0?1.18:1/1.18,aCanvas(e));},{passive:false});
let dr=null;
cv.addEventListener('pointerdown',e=>{dr={x:e.clientX,y:e.clientY,m:0,btn:e.button,sh:e.shiftKey};cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(!dr)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;dr.x=e.clientX;dr.y=e.clientY;dr.m+=Math.abs(dx)+Math.abs(dy);const sc=esc().sc;
  if(S.v3&&dr.btn===0&&!dr.sh){S.rot+=dx*0.008;S.tilt=Math.max(.3,Math.min(.95,S.tilt+dy*0.003));cv.style.cursor='grabbing';}
  else if(S.zoom>1||S.v3){S.pan.x+=dx/sc;S.pan.y+=dy/sc;limitar();cv.style.cursor='grabbing';}});
cv.addEventListener('pointerup',()=>{S.arr=!!dr&&dr.m>5;dr=null;cv.style.cursor=(S.v3||S.zoom>1)?'grab':'crosshair';});
cv.addEventListener('contextmenu',e=>{if(S.v3)e.preventDefault();});
function iconoPlay(){ $('ico').innerHTML=S.anim?'<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>':'<path d="M8 5v14l11-7z"/>'; $('play').setAttribute('aria-label',S.anim?'Pausar':'Reproducir'); }
$('play').onclick=()=>{ if(!S.anim&&S.t>=HORIZ)S.t=0; S.anim=!S.anim; iconoPlay(); };
$('reiniciar').onclick=()=>{S.t=0;S.anim=false;iconoPlay();heat();tiempo();};
document.querySelectorAll('.vel button').forEach(b=>b.onclick=()=>{S.rapidez=+b.dataset.v;document.querySelectorAll('.vel button').forEach(x=>x.setAttribute('aria-pressed',x===b));});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('mf').classList.remove('abierto');
  if(e.code==='Space'&&!['INPUT','SELECT','BUTTON','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();$('play').click();}});
[['cP','P'],['cR','R'],['cA','A'],['cT','T'],['cV','V'],['cG','G']].forEach(([id,k])=>$(id).onchange=e=>{S.capas[k]=e.target.checked;if(k==='R')pintarBase();S.sucio=true;pref();});
const rol=r=>{document.body.classList.toggle('bomb',r==='b');$('rM').setAttribute('aria-pressed',r==='m');$('rB').setAttribute('aria-pressed',r==='b');};
$('rM').onclick=()=>rol('m');$('rB').onclick=()=>rol('b');
$('tec').onclick=()=>document.body.classList.toggle('tecnico');
$('emgV').onclick=()=>{const v=document.body.classList.toggle('vertodo');$('emgV').textContent=v?'Ocultar de nuevo':'Mostrar lo oculto';$('emgV').setAttribute('aria-pressed',v);}; // #14

// ===== Resultados del modelo =====
function fuenteResultados(){
  return S.resultado.origen==='ejemplo'?'Resultados de ejemplo':'Resultados del modelo';
}
function pintarResultados(){
  const estado=$('resultadosEstado');
  let mensaje='';
  if(S.resultado)mensaje=fuenteResultados();
  else if(resultadosCargados){
    mensaje=resultadosCargados.zona===R.id&&resultadosCargados.pasada===S.pas?
      'Resultados en pausa mientras se usa otro escenario.':
      'El archivo corresponde a otra zona o detección.';
  }
  const texto=[errorResultados,mensaje].filter(Boolean).join(' ');
  if(estado.textContent!==texto)estado.textContent=texto;
  estado.hidden=!texto;
  $('quitarResultados').hidden=!resultadosCargados&&!errorResultados;
}
async function cargarResultados(leer){
  const intento=++intentoResultados;
  let datos;
  try{
    datos=await leer();
    if(intento!==intentoResultados||datos===undefined)return;
    resultadosCargados=validarResultados(datos,DATA.regiones,HORIZ);
    errorResultados='';
  }catch(error){
    if(intento!==intentoResultados)return;
    errorResultados=`No se pudo cargar resultados.json. ${error.message}`;
    pintarResultados();
    return;
  }
  ref();
}
$('archivoResultados').onchange=e=>{
  const archivo=e.target.files[0];
  if(archivo)cargarResultados(async()=>JSON.parse(await archivo.text()));
  e.target.value='';
};
$('quitarResultados').onclick=()=>{
  intentoResultados++;
  resultadosCargados=null;
  errorResultados='';
  ref();
};
if(location.protocol==='http:'||location.protocol==='https:'){
  cargarResultados(async()=>{
    const respuesta=await fetch('resultados.json',{cache:'no-store'});
    if(respuesta.status===404)return;
    if(!respuesta.ok)throw new Error('El servidor no entregó el archivo.');
    return respuesta.json();
  });
}

// ===== Datos en vivo (tarea 8) =====
// simulador/simulador.py reescribe datos_vivos.js cada cierto tiempo. Se relee con una etiqueta <script>
// (fetch no puede leer archivos locales al abrir index.html con doble clic). Si el archivo no existe, no pasa nada.
const VIVO={seq:null,visto:0,cambio:0,pausa:false,dato:null};
function leerVivo(){const s=document.createElement('script');s.src='datos_vivos.js?t='+Date.now();
  s.onload=()=>{s.remove();recibirVivo(window.CENTINELA_VIVO);};s.onerror=()=>{s.remove();pintarVivo();};document.head.appendChild(s);}
function recibirVivo(d){if(!d||!d.zona)return;VIVO.visto=Date.now();
  if(d.secuencia!==VIVO.seq){VIVO.seq=d.secuencia;VIVO.cambio=Date.now();VIVO.dato=d;aplicarVivo();}
  pintarVivo();}
function aplicarVivo(){const d=VIVO.dato;if(!d||VIVO.pausa||d.zona!==R.id)return;
  const v=[d.viento.vel,d.viento.dir,d.viento.hr],probando=vientoDePrueba();
  S.real=v;if(!probando){S.vel=v[0];S.dir=Math.round(v[1]/45)*45%360;S.hr=v[2];} // si el usuario está probando otro viento, no se lo cambiamos
  if(!S.manual)S.focos=d.focos.filter(f=>f.x>=0&&f.y>=0&&f.x<W&&f.y<H).map(f=>({x:Math.round(f.x),y:Math.round(f.y),frp:f.frp}));
  S.vivo=d;ref();}
function pintarVivo(){const el=$('vivo');if(!VIVO.visto){el.hidden=true;return;}el.hidden=false;
  const d=VIVO.dato,quieto=Date.now()-VIVO.cambio>30000,otra=d&&d.zona!==R.id,hm2=t=>new Date(t).toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
  el.classList.toggle('parado',VIVO.pausa||quieto||otra||Date.now()-VIVO.visto>15000);
  $('vivoT').textContent=VIVO.pausa?'En vivo pausado':otra?'Datos en vivo de otra zona':Date.now()-VIVO.visto>15000?'Simulador detenido':quieto?`Sin datos nuevos desde ${hm2(VIVO.cambio)}`:`En vivo · dato ${d.secuencia} · ${hm2(VIVO.cambio)}`;
  $('vivoP').textContent=VIVO.pausa?'Seguir':'Pausar';$('vivoP').setAttribute('aria-pressed',VIVO.pausa);}
function pausarVivo(p){VIVO.pausa=p;if(!p)aplicarVivo();pintarVivo();}
$('vivoP').onclick=()=>pausarVivo(!VIVO.pausa);
setInterval(leerVivo,5000);setTimeout(leerVivo,300);

// ===== Bucle de animación =====
let ult=0;
function bucle(ts){
  if(S.anim){const dt=ult?Math.min(0.1,(ts-ult)/1000):0;S.t=Math.min(HORIZ,S.t+dt*30*S.rapidez);heat();tiempo();if(S.t>=HORIZ){S.anim=false;iconoPlay();}}
  ult=ts;dibujar(ts);requestAnimationFrame(bucle);
}
// ===== Inicio =====
cargarRegion(0);
const q=new URLSearchParams(location.search);
if(q.get('zona')){$('zona').value=q.get('zona');cargarRegion(+q.get('zona'));}
if(q.get('rol')==='b')rol('b'); if(q.get('tec')==='1')document.body.classList.add('tecnico');
if(q.get('v')==='3')vista(true);
if(q.get('sin')==='1'){$('inst').value='tam';$('entrar').click();} else $('inst').focus();
if(q.get('fondo')){S.fondo=q.get('fondo');pintarBase();}
requestAnimationFrame(bucle);
