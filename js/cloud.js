"use strict";
// ---------- database (Firebase Firestore) ----------
// orders/{k}          one shipment: d = JSON of its content, status open | archived | deleted, rev, who/when
// history/{k_rev}     immutable copy of every version; written in the same transaction as the order itself
//                     (firestore.rules refuse an order change that has no matching history entry)
// batches/{k}         exported files (Archiwum) with a short summary of their shipments
// senders/{k}, book/{0-15} (recipients), settings/main, issued/{type_value} (numbers that may never repeat)
// users/{uid}, logins/{login}, meta/setup
let db=null, me=null;                                   // me = {uid, login, name, role}
const ref=(...p)=>FB.doc(db,...p), col=c=>FB.collection(db,c);
const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(q=>[q,v[q]])):v);

const CORE=["id","fixedNr","nrwz","nrzam","dataWyst","dataReal","sposob","dataOd","dataDo","zakres","priorytet","pietrowanie","uslugi","sentNr","sentKlucz","sentData","uwagi","senderK","p1","p2","p3fixed","p4","nw","adr"];
// The part of a shipment that is stored. A number that is only a forecast (not yet exported) is not.
function core(s){ const o={}; for(const f of CORE) if(s[f]!=null) o[f]=clone(s[f]); o.fixedNr=!!s.fixedNr; if(!o.fixedNr) delete o.nrwz; return o; }
function fill(s,d){ for(const f of CORE) delete s[f]; Object.assign(s,clone(d)); s.nrwz=s.nrwz||""; s.p1=s.p1||emptyParty(); s.p2=s.p2||emptyParty(); s.p4=s.p4||emptyParty(); s.nw=s.nw||[]; s.adr=s.adr||[]; if(s.senderK===undefined) s.senderK=null; return s; }

// Three-way merge: what I changed since `b` wins, everything else is taken from the database version `r`.
function m3(b,l,r){
  if(canon(l)===canon(b)||canon(l)===canon(r)) return clone(r); if(canon(r)===canon(b)) return clone(l);
  const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
  if(obj(l)&&obj(r)){ const B=obj(b)?b:{}, o={}; for(const k of new Set([...Object.keys(r),...Object.keys(l)])){ const v=m3(B[k],l[k],r[k]); if(v!==undefined) o[k]=v; } return o; }
  if(Array.isArray(l)&&Array.isArray(r)&&[...l,...r].every(x=>x&&x.k)){
    const M=a=>new Map((a||[]).map(x=>[x.k,x])), B=M(b), L=M(l), R=M(r), out=[];
    for(const x of r){ if(L.has(x.k)) out.push(m3(B.get(x.k),L.get(x.k),x)); else if(!B.has(x.k)||canon(B.get(x.k))!==canon(x)) out.push(clone(x)); }
    for(const x of l) if(!R.has(x.k)&&(!B.has(x.k)||canon(B.get(x.k))!==canon(x))) out.push(clone(x));
    return out; }
  return clone(l);
}

// ---------- live data ----------
const srv=new Map(), srvS=new Map(), srvB=new Map(); let srvD=null, unsub=[], loaded={}, archiveLimit=60, archiveMore=false;
const pend=new Map();                                   // my save in progress: {start, d}
const gone=new Map();                                   // orders that left the list -> rev at which they did
const shardOf=k=>String([...k].reduce((a,c)=>a+c.charCodeAt(0),0)%16);
function startData(){
  stopData();
  const on=(q,name,fn)=>unsub.push(FB.onSnapshot(q,sn=>{ const first=!loaded[name]; loaded[name]=true; netErr=false; fn(sn,first); status(); if(first) refreshUI(); },e=>{ console.error(name,e); if(me){ netErr=true; status(); } }));
  on(col("senders"),"senders",sn=>{ sn.docChanges().forEach(c=>{ const k=c.doc.id, i=S.senders.findIndex(x=>x.k===k);
      if(c.type==="removed"){ srvS.delete(k); if(i>=0) S.senders.splice(i,1); return; }
      const {by,at,...r}=c.doc.data(); r.k=k; const m=i>=0?m3(srvS.get(k),S.senders[i],r):clone(r); srvS.set(k,r); if(i>=0) S.senders[i]=m; else S.senders.push(m); }); refreshUI(); });
  on(col("book"),"book",sn=>{ sn.docChanges().forEach(c=>{ for(const [k,j] of Object.entries((c.doc.data()||{}).e||{})){ if(srvB.get(k)===j) continue;
      const r=JSON.parse(j), old=srvB.has(k)?JSON.parse(srvB.get(k)):undefined; srvB.set(k,j);
      const cur=S.book.find(x=>x.k===k), i=S.book.indexOf(cur); if(i>=0) S.book.splice(i,1); S.bookDel=S.bookDel.filter(x=>x.k!==k);
      if(r.del) S.bookDel.push(r); else S.book.push(cur?m3(old,cur,r):r); } }); refreshBookList(); if(curTab==="recipients") refreshUI(); });
  on(ref("settings","main"),"settings",sn=>{ const r=sn.exists()?JSON.parse(sn.data().d):emptyDefaults(); S.defaults=srvD?m3(srvD,S.defaults,r):r; srvD=clone(r); if(!editingNow()||!document.activeElement.closest("#defaults")) renderDefaults(); });
  on(FB.query(col("orders"),FB.where("status","==","open")),"orders",(sn,first)=>{ const n=sn.size; sn.docChanges().forEach(c=>{ if(c.type==="removed") drop(c.doc.id); else adopt(c.doc.id,c.doc.data(),!(first&&n===1)); }); refreshUI(); });
  watchArchive();
  if(me.role==="admin") on(col("users"),"users",sn=>{ USERS=sn.docs.map(d=>({uid:d.id,...d.data()})); if(curTab==="admin") refreshUI(); });
}
let unArch=null;
function watchArchive(){ if(unArch) unArch(); unArch=FB.onSnapshot(FB.query(col("batches"),FB.orderBy("date","desc"),FB.limit(archiveLimit)),sn=>{ archiveMore=sn.size>=archiveLimit; S.archive=sn.docs.map(d=>({k:d.id,...d.data()})).filter(b=>(b.items||[]).length);
  archMax={}; for(const b of S.archive) for(const i of b.items){ const p=/^WZ\/+([A-Z0-9]+)\/+(\d+)\/+(\d{2})\/+(\d{4})/.exec(i.nrwz||""); if(p){ const c=p[1]+"m"+p[4]+p[3]; archMax[c]=Math.max(archMax[c]||0,+p[2]); } } refreshNumbersDom(); loaded.archive=true; stats(); if(curTab==="archive") refreshUI(); },e=>console.error(e)); }
function stopData(){ unsub.forEach(f=>f()); unsub=[]; if(unArch){ unArch(); unArch=null; } clearTimeout(flushT); loaded={}; [srv,srvS,srvB,gone].forEach(m=>m.clear()); srvD=null; S={defaults:emptyDefaults(),ships:[],senders:[],book:[],bookDel:[],archive:[]}; }

function adopt(k,x,collapsed){
  if(gone.has(k)){ if(x.rev<=gone.get(k)) return; gone.delete(k); }
  const sv=srv.get(k); if(sv&&x.rev<sv.rev) return;
  let s=S.ships.find(y=>y.k===k); const r=JSON.parse(x.d);
  if(!s){ s={k,collapsed:collapsed!==false}; fill(s,r); S.ships.push(s); } else { const p=pend.get(k); fill(s,m3(p&&p.d===x.d?p.start:sv?JSON.parse(sv.d):null,core(s),r)); }
  srv.set(k,{rev:x.rev,d:x.d}); s.c=x.c; s.cb=x.cb; s.by=x.by; delete s._import;
  S.ships.sort((a,b)=>(a.c||0)-(b.c||0)||(a.k<b.k?-1:1));
}
// The order was exported or deleted (by anyone) – it leaves the list.
function drop(k){ const s=S.ships.find(y=>y.k===k), sv=srv.get(k); if(!sv) return;
  if(s&&!gone.has(k)&&canon(core(s))!==sv.d) toast(`Przesyłka ${s.nrwz||s.p2.nazwa||""} została właśnie wyeksportowana lub usunięta przez inną osobę – Twoje ostatnie zmiany w niej nie zostały zapisane.`);
  if(!gone.has(k)) gone.set(k,sv.rev); srv.delete(k); S.ships=S.ships.filter(y=>y.k!==k); }

// ---------- writing ----------
const typeKey=(t,v)=>t+"_"+String(v).replace(/\//g,"|");
const numbersOf=d=>d?[["id",d.id],...(d.fixedNr&&d.nrwz?[["wz",d.nrwz]]:[]),...(d.nw||[]).flatMap(n=>[["nr",n.nr],["nrd",n.nrd]])].filter(x=>x[1]).map(([t,v])=>typeKey(t,v)):[];
// Reserve the order's new numbers. One that was ever used elsewhere is replaced with a fresh one
// (numbers read from a file are kept as they are). Reads only; returns the reservations to write.
async function reserve(tx,k,d,old,keep){
  const had=new Set(numbersOf(old)), take=[];
  const free=async(t,v)=>{ const id=typeKey(t,v); if(had.has(id)||take.includes(id)) return had.has(id); const sn=await tx.get(ref("issued",id)); if(sn.exists()) return keep||sn.data().o===k; take.push(id); return true; };
  if(d.id) while(!await free("id",d.id)) d.id=takeId();
  if(d.fixedNr&&d.nrwz) await free("wz",d.nrwz);
  await Promise.all((d.nw||[]).map(async n=>{ if(n.nr) while(!await free("nr",n.nr)) n.nr=sscc(); if(n.nrd) while(!await free("nrd",n.nrd)) n.nrd="SCIN/0000"+rndDigits(6); }));
  return take;
}
function putOrder(tx,k,prev,d,action,extra){
  const j=canon(d), rev=(prev?prev.rev:0)+1, at=FB.serverTimestamp();
  const x={c:prev?prev.c:Date.now(),cb:prev?prev.cb:me.name,cbUid:prev?prev.cbUid:me.uid,batch:prev?(prev.batch||null):null,status:prev?prev.status:"open",...(extra||{}),d:j,rev,by:me.name,uid:me.uid,at};
  tx.set(ref("orders",k),x);
  tx.set(ref("history",k+"_"+rev),{order:k,rev,action,d:j,status:x.status,batch:x.batch,name:me.name,uid:me.uid,at});
  return x;
}
const putIssued=(tx,k,ids)=>ids.forEach(id=>tx.set(ref("issued",id),{o:k,uid:me.uid}));

async function saveOrder(s,action){
  const k=s.k, sv=srv.get(k), base=sv?JSON.parse(sv.d):null, start=core(s), imp=!!s._import;
  let res; try{ res=await FB.runTransaction(db,async tx=>{
    const sn=await tx.get(ref("orders",k)), prev=sn.exists()?sn.data():null;
    if(prev&&prev.status!=="open") return {gone:prev};
    const old=prev?JSON.parse(prev.d):null, d=prev?m3(base,start,old):clone(start);
    if(prev&&canon(d)===prev.d) return {x:prev};
    const ids=await reserve(tx,k,d,old,imp);
    const x=putOrder(tx,k,prev,d,action||(prev?"edit":imp?"import":"create"),prev?null:{c:s.c||Date.now(),cb:s.cb||me.name}); putIssued(tx,k,ids); pend.set(k,{start,d:x.d}); return {x};
  }); }finally{ setTimeout(()=>pend.delete(k),0); }
  if(res.gone){ srv.set(k,{rev:res.gone.rev,d:res.gone.d}); drop(k); refreshUI(); return; }
  if(!S.ships.includes(s)) return;
  const cur=srv.get(k); if(cur&&cur.rev>=res.x.rev) return;
  fill(s,m3(start,core(s),JSON.parse(res.x.d))); srv.set(k,{rev:res.x.rev,d:res.x.d}); s.cb=res.x.cb; s.c=res.x.c; s.by=res.x.by; delete s._import;
}
const dirtyShips=()=>loaded.orders?S.ships.filter(s=>!srv.has(s.k)||canon(core(s))!==srv.get(s.k).d):[];
async function saveSmall(){
  const mark={by:me.name,at:FB.serverTimestamp()};
  if(loaded.senders){
    for(const s of S.senders){ const o=srvS.get(s.k), now=clone(s); if(!o){ srvS.set(s.k,now); try{ await FB.setDoc(ref("senders",s.k),{...now,...mark}); }catch(e){ srvS.delete(s.k); throw e; } continue; }
      const ch={}, own={}; for(const f of Object.keys(now)) if(canon(now[f])!==canon(o[f])){ own[f]=now[f];       // only changed fields – counters may be moving meanwhile
        if(f==="nums") for(const m in now.nums){ if(now.nums[m]!==(o.nums||{})[m]) ch["nums."+m]=now.nums[m]; } else ch[f]=now[f]; }
      if(Object.keys(ch).length){ await FB.updateDoc(ref("senders",s.k),{...ch,...mark}); { const c=srvS.get(s.k)||{}; srvS.set(s.k,{...c,...own,...(own.nums?{nums:{...(c.nums||{}),...own.nums}}:{})}); } } }
    for(const k of [...srvS.keys()]) if(!S.senders.some(x=>x.k===k)){ await FB.deleteDoc(ref("senders",k)); srvS.delete(k); }
  }
  if(loaded.book){ const sh={}; for(const [list,del] of [[S.book,false],[S.bookDel,true]]) for(const e of list){ const {del:_,...r}=e, j=canon(del?{...r,del:true}:r); if(srvB.get(e.k)!==j&&(del||(e.nazwa||"").trim())) (sh[shardOf(e.k)]=sh[shardOf(e.k)]||{})[e.k]=j; }
    for(const [n,e] of Object.entries(sh)){ await FB.setDoc(ref("book",n),{e,...mark},{merge:true}); for(const k in e) srvB.set(k,e[k]); } }
  if(loaded.settings&&canon(S.defaults)!==canon(srvD)){ const d=clone(S.defaults); await FB.setDoc(ref("settings","main"),{d:canon(d),...mark}); srvD=d; }
}
const smallDirty=()=>!!me&&((loaded.senders&&(S.senders.some(s=>canon(s)!==canon(srvS.get(s.k)))||srvS.size!==S.senders.length))||(loaded.settings&&canon(S.defaults)!==canon(srvD))||(loaded.book&&(S.book.some(e=>(e.nazwa||"").trim()&&srvB.get(e.k)!==canon(e))||S.bookDel.some(e=>srvB.get(e.k)!==canon({...e,del:true})))));

let flushT=null, flushing=null, saving=false, saveErr="", netErr=false;
function scheduleFlush(ms){ if(!me) return; clearTimeout(flushT); flushT=setTimeout(flush,ms); status(); }
// Write everything that differs from the database. Resolves to true when all of it is stored.
function flush(){
  clearTimeout(flushT); if(!me) return Promise.resolve(false);
  if(flushing) return flushing.then(()=>flush());
  return flushing=(async()=>{ saving=true; status(); let ok=true;
    try{ for(const s of dirtyShips()){ if(S.ships.includes(s)) await saveOrder(s); } await saveSmall(); saveErr=""; }
    catch(e){ console.error(e); ok=false; saveErr=e.code==="permission-denied"?"brak uprawnień do zapisu":"brak połączenia – ponawiam"; clearTimeout(flushT); flushT=setTimeout(flush,8000); }
    saving=false; flushing=null; status(); if(!editingNow()) refreshUI(); return ok; })();
}
const unsaved=()=>!!me&&(saving||dirtyShips().length>0||smallDirty());
document.addEventListener("focusout",e=>{ const c=e.target.closest&&e.target.closest("[data-ship],[data-sk],#defaults,#rList"); if(c&&!(e.relatedTarget&&c.contains(e.relatedTarget))&&unsaved()) scheduleFlush(300); });
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden"&&unsaved()) flush(); });
window.addEventListener("beforeunload",e=>{ if(unsaved()){ flush(); e.preventDefault(); e.returnValue=""; } });
window.addEventListener("online",()=>scheduleFlush(300)); window.addEventListener("offline",()=>status());
function status(){ const b=$("#bSync"); if(!b||!me) return; const off=navigator.onLine===false, un=unsaved();
  const [c,t]= off||netErr||saveErr ? ["warn",off?"Brak internetu":saveErr||"Brak połączenia z bazą"] : saving ? ["on","Zapisuję…"] : un ? ["","Niezapisane zmiany"] : ["on","Zapisane"];
  b.className="syncchip "+c; b.innerHTML=`<i></i>${esc(t)}`; }

// ---------- moving orders between the list, the archive and "Usunięte" ----------
const chunks=(a,n)=>a.length?[a.slice(0,n),...chunks(a.slice(n),n)]:[];   // 5 orders per transaction: limit of checks in the rules
const summary=(k,d,skr)=>({k,nrwz:d.nrwz||"",nrzam:d.nrzam||"",nad:skr||(d.p3fixed||{}).nazwa||"",odb:d.p2.nazwa||"",miasto:d.p2.miasto||"",n:(d.nw||[]).length,kg:shipTotals(d).b});
function leave(k,rev){ gone.set(k,rev); srv.delete(k); S.ships=S.ships.filter(s=>s.k!==k); }
// Export: the database assigns final WZ numbers and archives the orders first, then the file is made from the result.
async function exportOrders(list){
  const name=fileStamp()+".xls", bid=uid()+uid(), date=new Date().toISOString(), out=[]; let skipped=0, err=null;
  for(const part of chunks(list,5)){
    try{ const r=await FB.runTransaction(db,async tx=>{
        const os=await Promise.all(part.map(s=>tx.get(ref("orders",s.k)))), ds=os.map(o=>o.exists()?JSON.parse(o.data().d):null);
        const sks=[...new Set(ds.map(d=>d&&d.senderK).filter(Boolean))], sn={}; for(const k of sks){ const x=await tx.get(ref("senders",k)); if(x.exists()) sn[k]={...x.data(),k}; }
        const bs=await tx.get(ref("batches",bid)), items=bs.exists()?bs.data().items:[], done=[], w=[], last={}, taken=new Set(); let skip=0;
        for(let i=0;i<part.length;i++){ const prev=os[i].exists()?os[i].data():null, d=ds[i]; if(!prev||prev.status!=="open"){ skip++; continue; }
          const x=sn[d.senderK], sk=x&&normSkrot(x.skrot); const ids=[];
          if(!d.fixedNr&&sk){ const c=x.k+" "+monthKey(d.dataWyst); let n=last[c]??lastNum(x,monthKey(d.dataWyst)), id; do{ n++; d.nrwz=wzFor(sk,n,d.dataWyst); id=typeKey("wz",d.nrwz); }while(taken.has(id)||(await tx.get(ref("issued",id))).exists());
            taken.add(id); ids.push(id); last[c]=n; d.fixedNr=true; d.p3fixed={}; for(const f in PARTY_COLS) d.p3fixed[f]=x[f]||""; }
          items.push(summary(part[i].k,d,sk)); w.push([part[i].k,prev,d,ids]); done.push({k:part[i].k,d,rev:prev.rev+1}); }
        for(const [k,prev,d,ids] of w){ putOrder(tx,k,prev,d,"export",{status:"archived",batch:bid}); putIssued(tx,k,ids); }
        const upd={}; for(const c in last){ const [k,m]=c.split(" "); (upd[k]=upd[k]||{})["nums."+m]=last[c]; } for(const k in upd) tx.update(ref("senders",k),{...upd[k],by:me.name,at:FB.serverTimestamp()});
        if(done.length) tx.set(ref("batches",bid),{name,date,by:me.name,uid:me.uid,items});
        return {done,skip}; });
      skipped+=r.skip; for(const o of r.done){ out.push(fill({k:o.k},o.d)); leave(o.k,o.rev); }
    }catch(e){ console.error(e); err=e; break; }
  }
  if(out.length) saveExcel(out,name);
  render(); return {name,n:out.length,skipped,err};
}
async function doExport(list){
  modal("Eksport do Excela",`<p>Nadaję numery WZ i przenoszę przesyłki do Archiwum…</p>`,[],true);
  if(!await flush()){ closeModal(); toast("Nie udało się zapisać zmian w bazie – eksport przerwany, nic się nie zmieniło."); return; }
  const r=await exportOrders(list.map(s=>S.ships.find(x=>x.k===s.k)||s)); closeModal(); const left=list.length-r.n-r.skipped;
  if(r.err) modal("Eksport nie został dokończony",r.n?`<p>Plik <b>${esc(r.name)}</b> zawiera ${r.n} przesyłek. Pozostałe (${left}) zostały na liście – połączenie z bazą zostało przerwane. Wyeksportuj je jeszcze raz, trafią do osobnego pliku.</p>`:`<p>Nie udało się połączyć z bazą. Przesyłki zostały na liście, a plik nie powstał. Spróbuj ponownie.</p>`,[["OK","pri"]]);
  else if(!r.n) toast("Te przesyłki zostały już wyeksportowane lub usunięte przez inną osobę.");
  else toast(`Zapisano ${r.name} – ${r.n} ${plural(r.n,"przesyłkę","przesyłki","przesyłek")} przeniesiono do Archiwum`+(r.skipped?` (${r.skipped} pominięto – ktoś zrobił to wcześniej)`:""));
}
const plural=(n,a,b,c)=>n===1?a:(n%10>=2&&n%10<=4&&(n%100<12||n%100>14))?b:c;
// Change the status of orders; every move is an entry in their history.
async function moveOrders(keys,to,action){
  let n=0; for(const part of chunks(keys,5)) n+=await FB.runTransaction(db,async tx=>{
    const os=await Promise.all(part.map(k=>tx.get(ref("orders",k)))), prev=os.map(o=>o.exists()?o.data():null);
    const bk=[...new Set(prev.map(p=>p&&p.status==="archived"&&p.batch).filter(Boolean))], bs=await Promise.all(bk.map(b=>tx.get(ref("batches",b)))); let c=0;
    part.forEach((k,i)=>{ const p=prev[i]; if(!p||p.status===to) return; putOrder(tx,k,p,JSON.parse(p.d),action,{status:to,batch:to==="open"?null:p.batch||null}); c++; });
    bs.forEach((b,i)=>{ if(b.exists()) tx.update(ref("batches",bk[i]),{items:b.data().items.filter(x=>!part.includes(x.k))}); });
    return c; });
  return n;
}
async function deleteOrders(list){
  const inDb=list.filter(s=>srv.has(s.k)); list.filter(s=>!srv.has(s.k)).forEach(s=>leave(s.k,0));
  try{ if(inDb.length&&!await flush()) throw new Error("offline"); await moveOrders(inDb.map(s=>s.k),"deleted","delete"); inDb.forEach(s=>{ if(srv.has(s.k)) leave(s.k,srv.get(s.k).rev); }); toast("Usunięto"); }
  catch(e){ console.error(e); toast("Nie udało się usunąć – sprawdź połączenie."); }
  render();
}
async function loadOrders(q){ const sn=await FB.getDocs(q); return sn.docs.map(d=>({x:d.data(),s:fill({k:d.id},JSON.parse(d.data().d))})); }
