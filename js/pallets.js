// Drawings of carriers (isometric, to scale, sizes in cm) and the carrier type picker.
const PAL_LOOK={ wood:["#d9ae72","#a97b45","#8a6236"], pale:["#e3c596","#b8935f","#97764a"], blue:["#3f7fd0","#2a5ea3","#204a82"], board:["#cfa06a","#b07f49","#93683a"], tank:["#e6edf3","#bccad6","#9fb0bf"], load:["#8296b0","#5f738d","#495b73"] };
function palKind(typ){ const t=String(typ||"").toLowerCase();
  if(/karton|paczk|box|skrzyn/.test(t)) return {k:"box",c:"board"};
  if(/ibc|dppl|pojemnik|mauzer/.test(t)) return {k:"tank",c:"pale"};
  if(/chep/.test(t)) return {k:"pal",c:"blue"};
  if(/jednoraz/.test(t)) return {k:"pal",c:"pale",thin:true};
  if(/pal/.test(t)) return {k:"pal",c:"wood"};
  return t.trim()?{k:"box",c:"load"}:null; }
const palNum=v=>{ const n=parseFloat(String(v??"").replace(/\s/g,"").replace(",",".")); return n>0?n:0; };
// mode: "mini" (table row), "pick" (type picker – one scale for all, so sizes can be compared), "big" (preview with dimensions)
function palletSvg(typ,dl,sz,wys,mode){
  const K=palKind(typ), W=mode==="big"?260:mode==="pick"?104:46, H=mode==="big"?230:mode==="pick"?70:36, svg=b=>`<svg class="psvg ${mode}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${b}</svg>`;
  if(!K) return svg(`<path class="pnone" d="M${W/2} ${H*.28}L${W*.82} ${H*.5}L${W/2} ${H*.72}L${W*.18} ${H*.5}Z"/>`);
  const d0=(typeof SEED!=="undefined"&&SEED.types[typ])||[], L=palNum(dl), B=palNum(sz), Z=palNum(wys);
  const clamp=(v,o)=>Math.min(Math.max(v,o/12),o*12), a0=L||palNum(d0[0])||(K.k==="box"?60:120), b0=B||palNum(d0[1])||(K.k==="box"?40:80), a=clamp(a0,b0), b=clamp(b0,a0);
  const base=K.k==="box"?0:14.4, h=Math.min(Z||(K.k==="box"?Math.min(a,b)*.8:K.k==="tank"?115:base), Math.max(a,b)*6);
  const cs=.866, px=(x,y)=>(x-y)*cs, py=(x,y,z)=>(x+y)*.5-z;
  const big=mode==="big", padX=big?34:2, padT=big?14:2, padB=big?30:2, w3=(a+b)*cs, h3=(a+b)*.5+h;
  const fit=Math.min((W-2*padX)/w3,(H-padT-padB)/h3), sc=mode==="pick"&&K.k!=="box"?Math.min(fit,.43):fit, simple=mode!=="big";
  const ox=W/2-(a-b)*cs*sc/2, oy=(big?padT:(H-h3*sc)/2)+h*sc+(big?Math.max(0,(H-padT-padB-h3*sc)/2):0);
  const P=(x,y,z)=>(ox+px(x,y)*sc).toFixed(1)+" "+(oy+py(x,y,z)*sc).toFixed(1);
  const poly=(pts,f,x)=>`<path d="M${pts.join("L")}Z" fill="${f}"${x||""}/>`;
  const bx=(x,y,z,l,w,t,c,x2)=>poly([P(x,y+w,z),P(x+l,y+w,z),P(x+l,y+w,z+t),P(x,y+w,z+t)],c[1],x2)+poly([P(x+l,y,z),P(x+l,y+w,z),P(x+l,y+w,z+t),P(x+l,y,z+t)],c[2],x2)+poly([P(x,y,z+t),P(x+l,y,z+t),P(x+l,y+w,z+t),P(x,y+w,z+t)],c[0],x2);
  const line=(p,q,cl)=>`<path class="${cl}" d="M${p}L${q}"/>`;
  let o=`<path d="M${P(-3,-3,0)}L${P(a+3,-3,0)}L${P(a+3,b+3,0)}L${P(-3,b+3,0)}Z" fill="#000" opacity=".35"/>`;
  const C=PAL_LOOK[K.c];
  if(K.k!=="box"){                                      // pallet: runners, blocks, cross boards, deck
    const bw=Math.min(14.5,b*.2), bl=Math.min(14.5,a*.16), ys=[0,(b-bw)/2,b-bw], xs=[0,(a-bl)/2,a-bl], n=simple?3:Math.max(3,Math.round(b/(K.thin?20:16))), dw=b/n*(simple?.74:K.thin?.6:.8), gap=n>1?(b-n*dw)/(n-1):0;
    for(const y of ys) o+=bx(0,y,0,a,bw,2.2,C);
    for(const y of ys) for(const x of xs) o+=bx(x,y,2.2,bl,bw,7.8,C);
    for(const x of xs) o+=bx(x,0,10,bl,b,2.2,C);
    for(let i=0;i<n;i++) o+=bx(0,i*(dw+gap),12.2,a,dw,2.2,C);
  }
  if(K.k==="tank"&&h>base+8){
    o+=bx(2,2,base,a-4,b-4,h-base,PAL_LOOK.tank); const nx=simple?4:7, ny=simple?3:5, nz=simple?3:5;
    for(let i=0;i<=nx;i++) o+=line(P(2+(a-4)*i/nx,b-2,base),P(2+(a-4)*i/nx,b-2,h),"pcage");
    for(let i=0;i<=ny;i++) o+=line(P(a-2,2+(b-4)*i/ny,base),P(a-2,2+(b-4)*i/ny,h),"pcage");
    for(let i=0;i<=nz;i++){ const z=base+(h-base)*i/nz; o+=line(P(2,b-2,z),P(a-2,b-2,z),"pcage")+line(P(a-2,b-2,z),P(a-2,2,z),"pcage"); }
    o+=`<ellipse cx="${(ox+px(a/2,b/2)*sc).toFixed(1)}" cy="${(oy+py(a/2,b/2,h)*sc).toFixed(1)}" rx="${(11*sc).toFixed(1)}" ry="${(6.3*sc).toFixed(1)}" fill="#3a4654"/>`;
  } else if(K.k==="pal"&&h>base+1){                     // goods on the pallet, up to the total height
    o+=bx(1,1,base,a-2,b-2,h-base,PAL_LOOK.load);
    if(!simple){ const nz=Math.max(1,Math.round((h-base)/32)), nx=Math.max(1,Math.round(a/40)), ny=Math.max(1,Math.round(b/40));
      for(let i=1;i<nz;i++){ const z=base+(h-base)*i/nz; o+=line(P(1,b-1,z),P(a-1,b-1,z),"pseam")+line(P(a-1,b-1,z),P(a-1,1,z),"pseam"); }
      for(let i=1;i<nx;i++) o+=line(P(1+(a-2)*i/nx,b-1,base),P(1+(a-2)*i/nx,b-1,h),"pseam")+line(P(1+(a-2)*i/nx,b-1,h),P(1+(a-2)*i/nx,1,h),"pseam");
      for(let i=1;i<ny;i++) o+=line(P(a-1,1+(b-2)*i/ny,base),P(a-1,1+(b-2)*i/ny,h),"pseam")+line(P(1,1+(b-2)*i/ny,h),P(a-1,1+(b-2)*i/ny,h),"pseam"); }
  } else if(K.k==="box"){
    o+=bx(0,0,0,a,b,h,C); const t=b*.08; o+=poly([P(0,b/2-t,h),P(a,b/2-t,h),P(a,b/2+t,h),P(0,b/2+t,h)],"rgba(255,255,255,.28)")+poly([P(a,b/2-t,h),P(a,b/2+t,h),P(a,b/2+t,h*.72),P(a,b/2-t,h*.72)],"rgba(255,255,255,.18)");
  }
  if(big){                                             // dimension lines
    const g=9/sc, dim=(p,q,ex,txt,miss)=>{ const m=[(p[0]+q[0])/2+ex[0],(p[1]+q[1])/2+ex[1]]; return `<path class="pdim${miss?" miss":""}" d="M${p.join(" ")}L${q.join(" ")}"/><text class="pdt${miss?" miss":""}" x="${m[0].toFixed(1)}" y="${m[1].toFixed(1)}" text-anchor="${ex[2]}">${txt}</text>`; };
    const Q=(x,y,z)=>P(x,y,z).split(" ").map(Number), t=(v,n)=>v?String(v).replace(".",","):n;
    o+=dim(Q(0,b+g,0),Q(a,b+g,0),[-6,15,"end"],t(L,"dł.?"),!L)+dim(Q(a+g,0,0),Q(a+g,b,0),[6,15,"start"],t(B,"szer.?"),!B);
    const p=Q(0,b,0), q=Q(0,b,Z?h:Math.max(h,a*.3)); o+=dim([p[0]-8,p[1]],[q[0]-8,q[1]],[-5,4,"end"],t(Z,"wys.?"),!Z);
  }
  return svg(o);
}
const brandMark=()=>palletSvg("Paleta EURO","120","80","","pick");

// ---------- preview next to the carrier table ----------
const palSel=new Map();                                 // order -> carrier shown in the preview
const palDims=n=>[n.dl,n.sz,n.wys].map(v=>String(v||"").trim()||"?").join(" × ")+" cm";
function palStage(s){ let i=s.nw.findIndex(n=>n.k===palSel.get(s.k)); if(i<0) i=0; const n=s.nw[i]; return n?palStageHtml(n,i):""; }
const palStageHtml=(n,i)=>`${palletSvg(n.typ,n.dl,n.sz,n.wys,"big")}<div class="pcap"><b>${i+1}. ${esc(n.typ||"Wybierz typ nośnika")}</b><span>${esc(palDims(n))}</span></div>`;
const palRowData=tr=>{ const v=f=>{ const i=tr.querySelector(`[data-nw="${f}"],[data-pnf="${f}"]`); return i?i.value:""; }; return {typ:v("typ"),dl:v("dl"),sz:v("sz"),wys:v("wys")}; };
function palRefresh(tr){ const n=palRowData(tr), m=tr.querySelector("[data-pmini]"); if(m) m.innerHTML=palletSvg(n.typ,n.dl,n.sz,n.wys,"mini");
  const se=tr.closest("[data-ship]"), st=se&&se.querySelector("[data-pstage]"); if(!st||!tr.dataset.row) return;
  palSel.set(se.dataset.ship,tr.dataset.row); const R=[...tr.parentNode.children]; R.forEach(r=>r.classList.toggle("cur",r===tr)); st.innerHTML=palStageHtml(n,R.indexOf(tr)); }
const palTr=el=>el.closest&&el.closest("tr")&&el.closest("tr").querySelector("[data-pmini]")?el.closest("tr"):null;
document.addEventListener("focusin",e=>{ const tr=palTr(e.target); if(tr) palRefresh(tr); });
document.addEventListener("input",e=>{ const tr=palTr(e.target); if(tr) palRefresh(tr); });

// ---------- type picker ----------
let pp=null;                                            // {inp, at}
const ppBox=document.createElement("div"); ppBox.className="ppick"; ppBox.id="ppick"; ppBox.hidden=true; ppBox.setAttribute("role","listbox"); ppBox.setAttribute("aria-label","Typ nośnika"); document.body.append(ppBox);
function ppOpen(inp,all){
  const q=all?"":inp.value.trim().toLowerCase(), T=Object.keys(SEED.types).filter(t=>!q||t.toLowerCase().includes(q)); if(!T.length) return ppClose();
  pp={inp,at:T.indexOf(inp.value)};
  ppBox.innerHTML=T.map((t,i)=>{ const [d,s]=SEED.types[t]; return `<div class="popt" role="option" id="pp${i}" data-t="${esc(t)}" aria-selected="${t===inp.value}">${palletSvg(t,d,s,"","pick")}<b>${esc(t)}</b><span>${d?`${d} × ${s} cm`:"wymiary dowolne"}</span></div>`; }).join("");
  ppBox.hidden=false; inp.setAttribute("aria-expanded","true"); ppPlace(); ppMark(pp.at);
}
function ppPlace(){ if(!pp) return; if(!pp.inp.isConnected) return ppClose(); const r=pp.inp.getBoundingClientRect(), w=ppBox.offsetWidth, h=ppBox.offsetHeight, below=innerHeight-r.bottom-12; if(r.bottom<0||r.top>innerHeight) return ppClose();
  ppBox.style.left=Math.max(8,Math.min(r.left-54,innerWidth-w-8))+"px"; ppBox.style.top=(below>=h||below>r.top?r.bottom+6:Math.max(8,r.top-h-6))+"px"; }
function ppClose(){ if(!pp) return; pp.inp.setAttribute("aria-expanded","false"); pp.inp.removeAttribute("aria-activedescendant"); pp=null; ppBox.hidden=true; }
function ppMark(i){ pp.at=i; [...ppBox.children].forEach((c,j)=>c.classList.toggle("at",j===i)); if(ppBox.children[i]){ pp.inp.setAttribute("aria-activedescendant","pp"+i); ppBox.children[i].scrollIntoView({block:"nearest"}); } }
function ppTake(el){ const inp=pp.inp, t=el.dataset.t; ppClose(); inp.value=t; inp.dispatchEvent(new Event("input",{bubbles:true})); ppClose(); inp.dispatchEvent(new Event("change",{bubbles:true})); if(inp.isConnected) inp.focus(); }
const isTyp=el=>el.matches&&el.matches("input[data-typ]");
document.addEventListener("click",e=>{ const b=e.target.closest("[data-pmini]"); if(b){ const i=b.closest("tr").querySelector("input[data-typ]"); if(pp&&pp.inp===i) ppClose(); else { i.focus(); ppOpen(i,true); } } else if(isTyp(e.target)&&!pp) ppOpen(e.target,true); });
ppBox.addEventListener("pointerdown",e=>e.preventDefault());
ppBox.addEventListener("click",e=>{ const o=e.target.closest(".popt"); if(o&&pp) ppTake(o); });
document.addEventListener("pointerdown",e=>{ if(pp&&!ppBox.contains(e.target)&&e.target!==pp.inp&&!e.target.closest("[data-pmini]")) ppClose(); });
document.addEventListener("focusout",e=>{ if(pp&&e.target===pp.inp) setTimeout(()=>{ if(pp&&document.activeElement!==pp.inp) ppClose(); },0); });
document.addEventListener("input",e=>{ if(!isTyp(e.target)) return; if(SEED.types[e.target.value]) ppClose(); else ppOpen(e.target); });
document.addEventListener("keydown",e=>{ if(!isTyp(e.target)) return;
  if(!pp){ if(e.key==="ArrowDown"){ e.preventDefault(); ppOpen(e.target,true); } return; }
  const n=ppBox.children.length, c=getComputedStyle(ppBox).gridTemplateColumns.split(" ").length, go=d=>{ e.preventDefault(); ppMark(pp.at<0?(d>0?0:n-1):Math.max(0,Math.min(n-1,pp.at+d))); };
  if(e.key==="ArrowDown") go(c); else if(e.key==="ArrowUp") go(-c); else if(e.key==="ArrowRight"&&pp.at>=0) go(1); else if(e.key==="ArrowLeft"&&pp.at>=0) go(-1);
  else if(e.key==="Enter"&&pp.at>=0){ e.preventDefault(); ppTake(ppBox.children[pp.at]); } else if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); ppClose(); } },true);
addEventListener("scroll",e=>{ if(pp&&!ppBox.contains(e.target)) ppPlace(); },true); addEventListener("resize",ppPlace);
document.getElementById("brand").innerHTML=brandMark();
