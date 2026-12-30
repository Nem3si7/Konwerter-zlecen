"use strict";
// Static lists only – senders, recipients and company data live in the database.
const SEED = {"types": {"Paleta jednorazowa": ["120", "80"], "Półpaleta": ["80", "60"], "Paleta EURO": ["120", "80"], "Karton": ["", ""], "DPPL": ["120", "80"], "Paleta CHEP": ["120", "80"], "Paleta MAX": ["120", "120"], "IBC": ["120", "100"], "Paleta przemysłowa": ["120", "100"]}, "adr": [{"nazwa": "MATERIAŁ ZAPALNY CIEKŁY I.N.O.", "un": "1993", "klasa": "3", "kodk": "F1", "grupa": "III", "nalepka": "3", "kat": "3", "tunel": "DE"}, {"nazwa": "EKSTRAKTY SMAKOWE CIEKŁE", "un": "1197", "klasa": "3", "kodk": "F1", "grupa": "III", "nalepka": "3", "kat": "3", "tunel": "DE"}, {"nazwa": "WĘGLOWODORY CIEKŁE I.N.O.", "un": "3295", "klasa": "3", "kodk": "F1", "grupa": "III", "nalepka": "3", "kat": "3", "tunel": "DE"}, {"nazwa": "AMINY ŻRĄCE CIEKŁE I.N.O. lub  POLIAMINY ŻRĄCE CI", "un": "2735", "klasa": "8", "kodk": "C7", "grupa": "III", "nalepka": "8", "kat": "3", "tunel": "E"}]};
const COLS = ["Rodzaj_pozycji","Id_WZ","Nr_WZ","Numer_zamówienia","Data_wystawienia_WZ","Data_realizacji_WZ","Kontrahent_id","Kontrahent_kod","Kontrahent_nazwa","Kontrahent_ulica","Kontrahent_kod_pocztowy","Kontrahent_miasto","Kontrahent_kraj","Kontrahent_kontakt","Kontrahent_email","Kontrahent_telefon","Uwagi","Sposób_dostawy","Data_od","Data_do","Zakres_godzinowy","Priorytet_wysyłki","Piętrowanie","Usługi","NW_numer_nośnika","NW_numer_dodatkowy","NW_opis_towaru","NW_typ","NW_waga_netto","NW_waga_brutto","NW_długość","NW_szerokość","NW_wysokość","NW_zwrotny","ADR_Un","ADR_klasa","ADR_kod_klasyfikacyjny","ADR_grupa","ADR_waga","ADR_punkty","ADR_nalepka","ADR_kategoria_transportowa","ADR_tunel","ADR_LQ","ADR_rodzaj_opakowania","ADR_kod_opakowania","ADR_liczba_opakowań","SENT_nr","SENT_klucz","SENT_data_obowiązywania"];
const NUMCOLS = new Set(["Id_WZ","Kontrahent_id","NW_waga_netto","NW_waga_brutto","NW_długość","NW_szerokość","NW_wysokość","ADR_waga","ADR_punkty"]);
const CI = Object.fromEntries(COLS.map((c,i)=>[c,i]));

const PARTY_COLS = {id:"Kontrahent_id",kod:"Kontrahent_kod",nazwa:"Kontrahent_nazwa",ulica:"Kontrahent_ulica",kp:"Kontrahent_kod_pocztowy",miasto:"Kontrahent_miasto",kraj:"Kontrahent_kraj",kontakt:"Kontrahent_kontakt",email:"Kontrahent_email",tel:"Kontrahent_telefon"};
const PARTY_FIELDS = [["nazwa","Nazwa","n",1],["kod","Kod kontrahenta","k"],["ulica","Ulica","u"],["kp","Kod poczt.","kp"],["miasto","Miasto","m"],["kraj","Kraj","kp"],["id","Kontrahent_id","kp"],["kontakt","Osoba kontaktowa","c"],["email","E-mail","c"],["tel","Telefon","c"]];
// Only columns that are actually filled in the source file are shown; the rest stay in the data model (empty) for export.
const NW_COLS = {nr:"NW_numer_nośnika",nrd:"NW_numer_dodatkowy",opis:"NW_opis_towaru",typ:"NW_typ",netto:"NW_waga_netto",brutto:"NW_waga_brutto",dl:"NW_długość",sz:"NW_szerokość",wys:"NW_wysokość",zwr:"NW_zwrotny"};
const NW_SHOW = [["nr","Nr nośnika (auto)",160,0,1],["nrd","Nr dodatkowy (auto)",140,0,1],["typ","Typ",150],["waga","Waga (kg)",95,1],["dl","Dł.",60,1],["sz","Szer.",60,1],["wys","Wys.",60,1]];
const ADR_COLS = {nazwa:"Kontrahent_nazwa",un:"ADR_Un",klasa:"ADR_klasa",kodk:"ADR_kod_klasyfikacyjny",grupa:"ADR_grupa",waga:"ADR_waga",punkty:"ADR_punkty",nalepka:"ADR_nalepka",kat:"ADR_kategoria_transportowa",tunel:"ADR_tunel",lq:"ADR_LQ",rodzaj:"ADR_rodzaj_opakowania",kodop:"ADR_kod_opakowania",liczba:"ADR_liczba_opakowań"};
const ADR_SHOW = [["nazwa","Nazwa towaru",210],["un","UN",62],["klasa","Klasa",52],["kodk","Kod klas.",62],["grupa","Grupa",56],["waga","Waga",66,1],["punkty","Punkty",66,1],["nalepka","Nalepka",62],["kat","Kat. transp.",62],["tunel","Tunel",56],["rodzaj","Rodzaj opak.",120],["liczba","Liczba opak.",66]];
const HEAD_SHOW = [["nrzam","Numer zamówienia",0,"w2"],["dataWyst","Data wystawienia",0,"",'date'],["dataReal","Data realizacji",0,"",'date'],["sposob","Sposób dostawy",0,"",'','dlSposob'],["dataOd","Data od",0,"",'date'],["dataDo","Data do",0,"",'date'],["priorytet","Priorytet",0,"",'','dlPrio'],["uwagi","Uwagi",0,"w3"]];
const SENDER_FIELDS = [["nazwa","Nazwa","g4"],["kod","Kod kontrahenta","g2"],["id","Kontrahent_id","g2"],["ulica","Ulica","g4"],["kp","Kod poczt.","g2"],["miasto","Miasto","g3"],["kraj","Kraj","g1"],["kontakt","Osoba kontaktowa","g2"],["email","E-mail","g2"],["tel","Telefon","g2"],["last","Ostatni nr WZ","g2"]];

const $ = s=>document.querySelector(s);
const uid = ()=>Math.random().toString(36).slice(2,10);
const esc = v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad = (n,l=2)=>String(n).padStart(l,"0");
const iso = d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const addDays=(s,n)=>{ if(!s) return ""; const d=new Date(s+"T12:00:00"); if(isNaN(d)) return ""; d.setDate(d.getDate()+n); return iso(d); };
const num = v=>{ if(v===""||v==null) return NaN; return parseFloat(String(v).replace(/\s/g,"").replace(",",".")); };
const fmt = n=>(Math.round(n*100)/100).toLocaleString("pl-PL");
const normSkrot = v=>String(v||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,4);

// ---------- random carrier numbers (pattern from source file) ----------
function rndDigits(n){ let s=""; const a=new Uint32Array(n); crypto.getRandomValues(a); for(const x of a) s+=x%10; return s; }
function sscc(){ // 18-digit SSCC, prefix as in the file, valid GS1 check digit
  const body="05907127930"+rndDigits(6);
  let sum=0; for(let i=0;i<17;i++) sum+=(+body[i])*(i%2===0?3:1);
  return body+((10-sum%10)%10);
}
function usedNumbers(){ const a=new Set(),b=new Set(); for(const s of S.ships) for(const n of s.nw){ a.add(n.nr); b.add(n.nrd); } return [a,b]; }
function freshNumbers(n){ const [ua,ub]=usedNumbers(); let x,y; do{ x=sscc(); }while(ua.has(x)); do{ y="SCIN/0000"+rndDigits(6); }while(ub.has(y)); n.nr=x; n.nrd=y; return n; }

// ---------- state ----------
// Working copy of what is in the database; js/cloud.js keeps both in step.
const emptyDefaults=()=>({sposob:"TMS",priorytet:"Normalny",dataMode:"today",dataDoMode:"plus1",tt:{id:"",kod:"",nazwa:"",ulica:"",kp:"",miasto:"",kraj:"PL",kontakt:"",email:"",tel:""}});
let S={defaults:emptyDefaults(),ships:[],senders:[],book:[],bookDel:[],archive:[]};
let userName="", pendingUI=false;
function save(){ scheduleFlush(editingNow()?4000:900); }
const saveNow=()=>scheduleFlush(50);

// ---------- senders ----------
const senderBy=k=>S.senders.find(x=>x.k===k);
function senderLabel(x){ return `${x.skrot||"???"} – ${x.nazwa||x.kod||"(bez nazwy)"}`; }
function matchSender(p,list,nrwz){
  if(!p) return null; list=list||S.senders;
  const kod=(p.kod||"").trim(), nm=(p.nazwa||"").trim().toLowerCase();
  let hit = kod && list.find(x=>x.kod===kod && (!nm || (x.nazwa||"").trim().toLowerCase()===nm));
  if(!hit && kod) hit=list.find(x=>x.kod===kod);
  if(!hit && nm) hit=list.find(x=>(x.nazwa||"").trim().toLowerCase()===nm);
  if(!hit && nrwz){ const m=/^WZ\/([A-Z0-9]+)\//.exec(nrwz); if(m) hit=list.find(x=>x.skrot===m[1]); }
  return hit?hit.k:null;
}
function senderParty(s){ const x=senderBy(s.senderK); const p={}; for(const f in PARTY_COLS) p[f]=x?(x[f]||""):""; return p; }

// ---------- WZ numbering: WZ/SKR/00000/MM/RRRR ----------
function wzFor(skrot,n,dateIso){
  const d=(dateIso&&/^\d{4}-\d{2}/.test(dateIso))?dateIso:iso(new Date());
  return `WZ/${skrot}/${pad(n,5)}/${d.slice(5,7)}/${d.slice(0,4)}`;
}
// Every client counts from 1 in each month: x.nums = {m202612: 13, …}. The month is the one of "Data wystawienia".
const monthKey=dateIso=>{ const d=(dateIso&&/^\d{4}-\d{2}/.test(dateIso))?dateIso:iso(new Date()); return "m"+d.slice(0,4)+d.slice(5,7); };
const monthText=m=>m.slice(5,7)+"/"+m.slice(1,5);
let archMax={};                                          // highest number per client and month found in the archive (js/cloud.js)
const lastNum=(x,m)=>{ const v=(x.nums||{})[m]; return v!=null?(parseInt(v,10)||0):(archMax[normSkrot(x.skrot)+m]||0); };
function raiseNum(x,nrwz){ const p=/^WZ\/+[A-Z0-9]+\/+(\d+)\/+(\d{2})\/+(\d{4})/.exec(nrwz||""); if(!p) return; const m="m"+p[3]+p[2]; if(+p[1]>lastNum(x,m)) x.nums={...(x.nums||{}),[m]:+p[1]}; }
let numberFirst=null; // Set of shipment keys numbered first (partial export)
function computeNumbers(){
  const ctr={};
  const order=numberFirst? [...S.ships.filter(s=>numberFirst.has(s.k)),...S.ships.filter(s=>!numberFirst.has(s.k))] : S.ships;
  for(const s of order){
    if(s.fixedNr) continue;
    const x=senderBy(s.senderK);
    if(!x||!normSkrot(x.skrot)){ s.nrwz=""; s._n=null; continue; }
    const c=x.k+monthKey(s.dataWyst); ctr[c]=(ctr[c]??lastNum(x,monthKey(s.dataWyst)))+1; s._n=ctr[c]; s.nrwz=wzFor(normSkrot(x.skrot),ctr[c],s.dataWyst);
  }
}
function refreshNumbersDom(){
  computeNumbers();
  document.querySelectorAll("[data-ship]").forEach(el=>{
    const s=S.ships.find(x=>x.k===el.dataset.ship); if(!s) return;
    el.querySelector("[data-title]").textContent=s.nrwz||"— wybierz nadawcę —";
    const w=el.querySelector("[data-wz]"); if(w) w.value=s.nrwz||"";
  });
}

// ---------- recipients book ----------
function bookAll(){ const m=new Map(); for(const e of (S.book||[])) if((e.nazwa||"").trim()) m.set(bookKey(e),e); return [...m.values()]; }
const bookKey=e=>(e.nazwa||"").trim().toLowerCase()+"|"+(e.ulica||"").trim().toLowerCase();
const bookLabel=e=>{ const addr=[(e.ulica||"").trim(),(e.miasto||"").trim()].filter(Boolean).join(", "); return (e.nazwa||"").trim()+(addr?" — "+addr:""); };
function refreshBookList(){ const all=bookAll(); $("#dlKontr").innerHTML=all.map(e=>`<option value="${esc(bookLabel(e))}"></option>`).join(""); const c=$("#cBook"); if(c) c.textContent=all.length; }
function rememberParty(p,addOnly){
  if(!p||!p.nazwa||!p.nazwa.trim()) return;
  S.book=S.book||[]; const e={}; for(const f in PARTY_COLS) e[f]=p[f]||"";
  let i = e.kod ? S.book.findIndex(x=>x.kod===e.kod) : -1;
  if(i<0) i=S.book.findIndex(x=>bookKey(x)===bookKey(e));
  if(i>=0){ if(addOnly) return; e.k=S.book[i].k||uid(); S.book[i]=e; } else { e.k=uid(); S.book.push(e); }
}

const emptyParty=()=>({id:"",kod:"",nazwa:"",ulica:"",kp:"",miasto:"",kraj:"PL",kontakt:"",email:"",tel:""});
const emptyNw=()=>({k:uid(),nr:"",nrd:"",opis:"",typ:"",netto:"",brutto:"",dl:"",sz:"",wys:"",zwr:""});
const newNw=()=>freshNumbers(emptyNw());
const emptyAdr=()=>({k:uid(),nazwa:"",un:"",klasa:"",kodk:"",grupa:"",waga:"",punkty:"",nalepka:"",kat:"",tunel:"",lq:"",rodzaj:"",kodop:"",liczba:""});

// Random, never-repeating contractor code (client short code + 6 digits, first digit 1-9 so it cannot meet the
// TMS codes such as ABC000051) and Kontrahent_id (6 digits; the TMS uses up to 5).
const allParties=()=>[...S.senders,...S.book,...S.bookDel,...S.ships.flatMap(s=>[s.p1,s.p2,s.p4,s.p3fixed]).filter(Boolean)];
const rnd=(min,span)=>{ const a=new Uint32Array(1); crypto.getRandomValues(a); return min+a[0]%span; };
function newKod(prefix){ prefix=normSkrot(prefix)||"ODB"; const u=new Set(allParties().map(p=>p.kod)); let k; do{ k=prefix+rnd(100000,900000); }while(u.has(k)); return k; }
function newKid(){ const u=new Set(allParties().map(p=>String(p.id||""))); let k; do{ k=String(rnd(100000,900000)); }while(u.has(k)); return k; }
function ensureRecipientKod(s){ let ch=false; if(s.p2 && (s.p2.nazwa||"").trim()){ if(!(s.p2.kod||"").trim()){ const x=senderBy(s.senderK); s.p2.kod=newKod(x?x.skrot:""); ch=true; } if(!String(s.p2.id||"").trim()){ s.p2.id=newKid(); ch=true; } } return ch; }
// Id_WZ: 7 random digits (the TMS uses 6). The database refuses a number that was ever used – see reserve() in cloud.js.
const takeId=()=>String(rnd(1000000,9000000));
function newShip(){
  const D=S.defaults; const today=iso(new Date());
  const od = D.dataMode==="today"?today: D.dataMode==="tomorrow"?addDays(today,1):"";
  const doo = !od?"": D.dataDoMode==="plus1"?addDays(od,1): D.dataDoMode==="same"?od:"";
  const prev=S.ships[S.ships.length-1];
  return {k:uid(),c:Date.now(),cb:userName,collapsed:false,fixedNr:false,nrwz:"",id:takeId(),nrzam:"",dataWyst:today,dataReal:od,sposob:D.sposob||"",dataOd:od,dataDo:doo,zakres:"",priorytet:D.priorytet||"",pietrowanie:"",uslugi:"",sentNr:"",sentKlucz:"",sentData:"",uwagi:"",
    p1:{...D.tt}, p2:emptyParty(), senderK: prev?prev.senderK:null, p4:{...D.tt,email:"",tel:""}, showPayer:false,
    nw:[newNw()], adr:[]};
}

// ---------- rendering: shipments ----------
function partyHtml(s,pk,title,extra){
  const p=s[pk];
  return `<div class="party"><div class="sec"><h3>${title}<span class="acts">${extra||""}</span></h3></div><div class="grid">`+
    PARTY_FIELDS.map(([f,l,c,req])=>{ const auto=pk==="p2"&&(f==="kod"||f==="id"); return `<div class="f ${c}"><label>${auto?(f==="kod"?"Kod kontrahenta (auto)":"Kontrahent_id (auto)"):l}${req?' <span class="req">*</span>':''}</label><input data-p="${pk}" data-f="${f}" value="${esc(p[f])}"${auto?' readonly tabindex="-1" class="wzbox" placeholder="po wpisaniu nazwy"':''} ${f==="nazwa"?'list="dlKontr" autocomplete="off" placeholder="wpisz nazwę…"':''}${f==="kraj"?' list="dlKraj"':''}></div>`; }).join("")+`</div></div>`;
}
function senderPickHtml(s){
  const x=senderBy(s.senderK);
  const opts=`<option value="">— wybierz nadawcę —</option>`+[...S.senders].sort((a,b)=>(a.skrot||"").localeCompare(b.skrot||"")).map(y=>`<option value="${y.k}"${y.k===s.senderK?" selected":""}>${esc(senderLabel(y))}</option>`).join("");
  const card = x? `<div class="sender-card"><div class="nm">${esc(x.nazwa||"(bez nazwy)")}</div><div>${esc([(x.ulica||"").trim(), [x.kp,x.miasto].filter(Boolean).join(" "), x.kraj].filter(Boolean).join(", "))}</div><div class="mut">Kod: ${esc(x.kod||"—")} · Id: ${esc(x.id||"—")}${x.kontakt?" · "+esc(x.kontakt):""}</div></div>` : `<div class="sender-card mut">Nie wybrano nadawcy – numer WZ powstanie po wyborze.</div>`;
  return `<div class="party sender-pick"><div class="sec"><h3>Poz. 3 – Nadawca <span class="req">*</span><span class="acts"><button class="link" data-act="goSenders">Zarządzaj nadawcami</button></span></h3></div>
    <select data-sender>${opts}</select>${card}</div>`;
}
function nwRow(n,i){
  return `<tr data-row="${n.k}"><td class="ix">${i+1}</td>`+NW_SHOW.map(([f,l,w,isn,ro])=>`<td${ro?' class="code"':f==="typ"?' class="typ"':''}>${f==="typ"?`<button type="button" class="pmini" data-pmini tabindex="-1" title="Wybierz typ nośnika">${palletSvg(n.typ,n.dl,n.sz,n.wys,"mini")}</button>`:""}<input data-nw="${f}" value="${esc(f==="waga"?nwWaga(n):n[f])}" style="min-width:${w}px"${isn?' class="num-in" inputmode="decimal"':''}${f==="typ"?' data-typ role="combobox" aria-expanded="false" aria-controls="ppick" autocomplete="off"':''}${ro?' readonly tabindex="-1"':''}></td>`).join("")+
   `<td class="a"><button class="btn icon" data-act="nwDup" title="Duplikuj (nowe numery)">⧉</button> <button class="btn icon del" data-act="nwDel" title="Usuń">✕</button></td></tr>`;
}
function adrRow(a,i){
  return `<tr data-row="${a.k}"><td class="ix">${i+1}</td>`+ADR_SHOW.map(([f,l,w,isn])=>`<td><input data-adr="${f}" value="${esc(a[f])}" style="min-width:${w}px"${isn?' class="num-in" inputmode="decimal"':''}${f==="un"?' list="dlUn"':''}></td>`).join("")+
   `<td class="a"><button class="btn icon" data-act="adrDup" title="Duplikuj">⧉</button> <button class="btn icon del" data-act="adrDel" title="Usuń">✕</button></td></tr>`;
}
const nwWaga=n=>(n.brutto!==""&&n.brutto!=null)?n.brutto:(n.netto||"");
function shipTotals(s){ let n=0,b=0; for(const x of s.nw){ const v=num(x.netto),w=num(x.brutto); if(!isNaN(v)) n+=v; if(!isNaN(w)) b+=w; } return {n,b}; }
const metaText=(s,t)=>{ const x=senderBy(s.senderK); const who=s.cb?`dodał(a): ${s.cb}`+(s.by&&s.by!==s.cb?`, zmienił(a): ${s.by}`:""):(s.by?`zmienił(a): ${s.by}`:""); return [x?`od: ${x.skrot}`:"", s.p2.nazwa?`do: ${s.p2.nazwa}`:"", s.p2.miasto, `${s.nw.length} noś.`, t.b?fmt(t.b)+" kg":"", who].filter(Boolean).join(" · "); };
const totText=(s,t)=>`Razem: <b>${s.nw.length}</b> noś. · waga <b>${fmt(t.b)}</b> kg`;
function shipHtml(s,i){
  const t=shipTotals(s);
  const head = `<div class="f w2"><label>Nr WZ${s.fixedNr?' (nadany)':' (automatycznie)'}</label><input data-wz readonly tabindex="-1" class="wzbox" value="${esc(s.nrwz)}" placeholder="wybierz nadawcę"></div><div class="f"><label>Id_WZ (losowe)</label><input readonly tabindex="-1" class="wzbox num-in" value="${esc(s.id)}"></div>`+
    HEAD_SHOW.map(([f,l,req,cls,type,list,isnum])=>`<div class="f ${cls}"><label>${l}${req?' <span class="req">*</span>':''}</label>${f==="uwagi"?`<textarea data-h="uwagi" rows="1">${esc(s.uwagi)}</textarea>`:`<input data-h="${f}" value="${esc(s[f])}"${type?` type="${type}"`:''}${list?` list="${list}"`:''}${isnum?' class="num-in" inputmode="numeric"':''}>`}</div>`).join("");
  return `<section class="ship${s.collapsed?' collapsed':''}" data-ship="${s.k}">
  <div class="shead">
    <span class="num">${i+1}</span>
    <span class="title" data-title>${esc(s.nrwz||"— wybierz nadawcę —")}</span>
    <span class="meta" data-meta>${esc(metaText(s,t))}</span>
    ${s.adr.length?'<span class="chip adr">ADR</span>':''}
    <span class="sp"></span>
    <button class="btn sm" data-act="paste" title="Wklej treść maila – rozpoznane dane trafią do tej przesyłki">Wklej z maila</button>
    <button class="btn sm" data-act="toggle">${s.collapsed?"Rozwiń":"Zwiń"}</button>
    <button class="btn sm" data-act="history" title="Kto i kiedy zmieniał to zlecenie">Historia</button>
    <button class="btn sm" data-act="dupShip" title="Utwórz kopię tej przesyłki">Duplikuj</button>
    <button class="btn sm del" data-act="delShip">Usuń</button>
  </div>
  <div class="sbody">
    <div class="sec"><h3>Dane przesyłki</h3><div class="grid">${head}</div></div>
    <div class="two">
      ${senderPickHtml(s)}
      ${partyHtml(s,"p2","Poz. 2 – Odbiorca")}
    </div>
    <details class="payer" ${s.showPayer?'open':''} data-payer><summary class="note" style="cursor:pointer">Poz. 1 i 4 – zleceniodawca / płatnik: <b>${esc(s.p1.nazwa||"—")}</b> (kliknij, żeby zmienić tylko dla tej przesyłki)</summary>
      <div class="two" style="margin-top:8px">${partyHtml(s,"p1","Poz. 1 – Zleceniodawca")}${partyHtml(s,"p4","Poz. 4 – Płatnik")}</div>
    </details>
    <div class="sec"><h3>Poz. 5 – Nośniki<span class="acts"><button class="btn sm" data-act="nwAdd">+ Nośnik</button><button class="btn sm" data-act="nwAddN">+ Kilka takich samych…</button></span></h3>
      <div class="nwwrap"><div class="tw"><table><thead><tr><th>#</th>${NW_SHOW.map(x=>`<th>${x[1]}</th>`).join("")}<th></th></tr></thead>
      <tbody>${s.nw.map(nwRow).join("")}</tbody>
      <tfoot><tr><td colspan="${NW_SHOW.length+2}" data-tot>${totText(s,t)}</td></tr></tfoot></table></div><div class="pstage" data-pstage>${palStage(s)}</div></div>
    </div>
    <div class="sec adr"><h3>Poz. 6 – Towary ADR <span class="opt">(opcjonalnie)</span><span class="acts"><button class="btn sm" data-act="adrAdd">+ Pozycja ADR</button></span></h3>
      ${s.adr.length?`<div class="tw"><table><thead><tr><th>#</th>${ADR_SHOW.map(x=>`<th>${x[1]}</th>`).join("")}<th></th></tr></thead><tbody>${s.adr.map(adrRow).join("")}</tbody></table></div><div class="note" style="margin-top:4px">Wpisz numer UN – znane pozycje uzupełnią się same.</div>`:''}
    </div>
  </div></section>`;
}
function render(){
  computeNumbers();
  const L=$("#list");
  if(!S.ships.length){ L.innerHTML=`<div class="empty">Brak przesyłek. Dodaj pierwszą albo wczytaj istniejący plik.<br><button class="btn pri" data-act="addFirst">+ Nowa przesyłka</button> <button class="btn" data-act="pasteFirst">+ Z maila…</button></div>`; $("#addbar").style.display="none"; }
  else { L.innerHTML=S.ships.map(shipHtml).join(""); $("#addbar").style.display=""; }
  stats();
}
function rerenderShip(k){
  computeNumbers();
  const i=S.ships.findIndex(x=>x.k===k); const el=document.querySelector(`[data-ship="${k}"]`);
  if(i<0||!el) return render();
  const tmp=document.createElement("div"); tmp.innerHTML=shipHtml(S.ships[i],i); el.replaceWith(tmp.firstElementChild);
  refreshNumbersDom(); stats();
}
function updateShipLight(s,el){
  const t=shipTotals(s);
  el.querySelector("[data-meta]").textContent=metaText(s,t);
  const tot=el.querySelector("[data-tot]"); if(tot) tot.innerHTML=totText(s,t);
  stats();
}
function stats(){
  let n=0,b=0; for(const s of S.ships){ n+=s.nw.length; b+=shipTotals(s).b; }
  $("#cS").textContent=S.ships.length; $("#cN").textContent=S.senders.length; $("#cR").textContent=(S.book||[]).length; $("#cA").textContent=S.archive.reduce((a,b)=>a+(b.items||[]).length,0)+(archiveMore?"+":""); $("#stN").textContent=n; $("#stW").textContent=fmt(b);
}

// ---------- rendering: senders tab ----------
function senderCard(x){
  const sk=normSkrot(x.skrot);
  const dup = sk && S.senders.filter(y=>normSkrot(y.skrot)===sk).length>1;
  const next = sk? wzFor(sk,lastNum(x,monthKey())+1) : "";
  const used = S.ships.filter(s=>s.senderK===x.k).length;
  return `<div class="scard" data-sk="${x.k}">
    <div class="top">
      <input class="skrot${(!sk||dup)?' bad':''}" data-sf="skrot" value="${esc(x.skrot)}" maxlength="4" placeholder="SKR" title="Skrót do numeru WZ (3 litery)">
      <span class="nm" data-snm>${esc(x.nazwa||"(bez nazwy)")}</span>
      <span class="next" data-snext>${dup?'<span class="chip warn">skrót się powtarza</span> ':''}${sk?`Następny WZ: <b>${esc(next)}</b>`:'<span class="chip warn">nadaj skrót</span>'}</span>
      ${used?`<span class="chip">${used} w bieżących przesyłkach</span>`:''}
      <button class="btn sm del" data-act="delSender">Usuń</button>
    </div>
    <div class="grid">${SENDER_FIELDS.map(([f,l,c])=>`<div class="f ${c}"><label>${f==="last"?l+" w "+monthText(monthKey()):l}</label><input data-sf="${f}" value="${esc(f==="last"?lastNum(x,monthKey()):x[f])}"${f==="kraj"?' list="dlKraj"':''}${f==="last"?' class="num-in" inputmode="numeric"':''}></div>`).join("")}</div>
  </div>`;
}
function renderSenders(){
  const q=$("#sFilter").value.trim().toLowerCase();
  const list=[...S.senders].sort((a,b)=>(a.skrot||"~").localeCompare(b.skrot||"~")).filter(x=>!q||[x.skrot,x.nazwa,x.miasto,x.kod].join(" ").toLowerCase().includes(q));
  $("#sList").innerHTML = list.length? list.map(senderCard).join("") : `<div class="empty">${q?"Brak wyników.":"Brak nadawców. Dodaj pierwszego."}</div>`;
  stats();
}
$("#sFilter").addEventListener("input",renderSenders);
$("#bAddSender").onclick=()=>{
  const x={k:uid(),skrot:"",...emptyParty(),kodAuto:true}; x.kod=newKod("NAD"); x.id=newKid(); S.senders.push(x); $("#sFilter").value=""; renderSenders(); save();
  const el=document.querySelector(`[data-sk="${x.k}"]`); el.scrollIntoView({behavior:"smooth",block:"center"}); el.querySelector('[data-sf="skrot"]').focus();
};
$("#sList").addEventListener("input",e=>{
  const t=e.target; const card=t.closest("[data-sk]"); if(!card||!t.dataset.sf) return;
  const x=senderBy(card.dataset.sk); const f=t.dataset.sf;
  if(f==="skrot"){ const pos=t.selectionStart; t.value=normSkrot(t.value); x.skrot=t.value; try{t.setSelectionRange(pos,pos);}catch(_){}
    if(x.kodAuto && x.skrot.length>=3){ x.kod=""; x.kod=newKod(x.skrot); const ki=card.querySelector('[data-sf="kod"]'); if(ki) ki.value=x.kod; } }
  else if(f==="kod"){ x.kod=t.value; x.kodAuto=false; }
  else if(f==="last"){ const v=t.value.replace(/\D/g,"").slice(0,5); if(t.value!==v) t.value=v; x.nums={...(x.nums||{}),[monthKey()]:+v||0}; }
  else x[f]=t.value;
  if(f==="nazwa") card.querySelector("[data-snm]").textContent=x.nazwa||"(bez nazwy)";
  if(f==="skrot"||f==="last"){
    // refresh "next" labels and duplicate markers on all cards
    document.querySelectorAll("#sList [data-sk]").forEach(c=>{ const y=senderBy(c.dataset.sk); const sk=normSkrot(y.skrot); const dup=sk&&S.senders.filter(z=>normSkrot(z.skrot)===sk).length>1;
      c.querySelector('[data-sf="skrot"]').classList.toggle("bad",!sk||dup);
      c.querySelector("[data-snext]").innerHTML=(dup?'<span class="chip warn">skrót się powtarza</span> ':'')+(sk?`Następny WZ: <b>${esc(wzFor(sk,lastNum(y,monthKey())+1))}</b>`:'<span class="chip warn">nadaj skrót</span>'); });
  }
  save();
});
$("#sList").addEventListener("click",e=>{
  const b=e.target.closest('[data-act="delSender"]'); if(!b) return;
  const x=senderBy(b.closest("[data-sk]").dataset.sk); const used=S.ships.filter(s=>s.senderK===x.k).length;
  confirmBox("Usunąć nadawcę?",`<p><b>${esc(senderLabel(x))}</b></p>${used?`<p class="note">Jest wybrany w ${used} bieżących przesyłkach – tam trzeba będzie wybrać innego.</p>`:""}`,"Usuń",()=>{ S.senders=S.senders.filter(y=>y.k!==x.k); S.ships.forEach(s=>{ if(s.senderK===x.k) s.senderK=null; }); renderSenders(); save(); });
});

// ---------- rendering: recipients tab ----------
const R_FIELDS=[["nazwa","Nazwa",170],["ulica","Ulica",130],["kp","Kod poczt.",66],["miasto","Miasto",105],["kraj","Kraj",40],["kontakt","Osoba kontaktowa",110],["tel","Telefon",100],["email","E-mail",130],["kod","Kod kontrahenta",98,1],["id","Kontrahent_id",66,1]];
function normBook(){ S.book=S.book||[]; for(const e of S.book){ if(!e.k) e.k=uid(); if((e.nazwa||"").trim()){ if(!e.kod) e.kod=newKod("ODB"); if(!String(e.id||"").trim()) e.id=newKid(); } } }
function recipientUses(e){ return S.ships.filter(s=>(e.kod&&s.p2.kod===e.kod)||(!e.kod&&bookKey(s.p2)===bookKey(e))).length; }
function renderRecipients(){
  normBook();
  const q=$("#rFilter").value.trim().toLowerCase();
  const list=[...S.book].sort((a,b)=>(a.nazwa||"~").localeCompare(b.nazwa||"~","pl")).filter(e=>!q||[e.nazwa,e.ulica,e.kp,e.miasto,e.kod,e.id,e.kontakt,e.tel,e.email].join(" ").toLowerCase().includes(q));
  $("#rList").innerHTML = !S.book.length ? `<div class="empty">Nie ma jeszcze żadnych odbiorców. Pojawią się tu po wpisaniu odbiorcy w przesyłce albo po kliknięciu „+ Dodaj odbiorcę”.</div>`
   : !list.length ? `<div class="empty">Brak wyników.</div>`
   : `<div class="tw rtable"><table><thead><tr><th>#</th>${R_FIELDS.map(f=>`<th>${f[1]}</th>`).join("")}<th></th></tr></thead><tbody>${list.map((e,i)=>{ const u=recipientUses(e); return `<tr data-rk="${e.k}"><td class="ix">${i+1}</td>${R_FIELDS.map(([f,l,w,ro])=>`<td${ro?' class="code"':''}><input data-rf="${f}" value="${esc(e[f])}" style="min-width:${w}px"${f==="kraj"?' list="dlKraj"':''}${ro?' readonly tabindex="-1"':''}></td>`).join("")}
      <td class="a">${u?`<span class="chip" title="Liczba bieżących przesyłek do tego odbiorcy">${u}</span> `:""}<button class="btn sm" data-act="rUse" title="Utwórz nową przesyłkę do tego odbiorcy">+ Przesyłka</button> <button class="btn icon del" data-act="rDel" title="Usuń z listy">✕</button></td></tr>`; }).join("")}</tbody></table></div>
      <div class="note" style="margin-top:6px">Zmiany zapisują się od razu i będą używane w nowych przesyłkach. Przesyłki już wpisane nie zmieniają się.</div>`;
  stats();
}
$("#rFilter").addEventListener("input",renderRecipients);
$("#bAddRecipient").onclick=()=>{
  normBook(); const e={...emptyParty(),k:uid(),kod:newKod("ODB"),id:newKid()}; S.book.push(e); $("#rFilter").value=""; renderRecipients(); save();
  const row=document.querySelector(`[data-rk="${e.k}"]`); if(row){ row.scrollIntoView({behavior:"smooth",block:"center"}); row.querySelector('[data-rf="nazwa"]').focus(); }
};
$("#rList").addEventListener("input",e=>{ const t=e.target; const row=t.closest("[data-rk]"); if(!row||!t.dataset.rf) return; const x=S.book.find(b=>b.k===row.dataset.rk); if(!x) return; x[t.dataset.rf]=t.value; refreshBookList(); save(); });
$("#rList").addEventListener("click",e=>{
  const b=e.target.closest("[data-act]"); if(!b) return; const row=b.closest("[data-rk]"); const x=row&&S.book.find(y=>y.k===row.dataset.rk); if(!x) return;
  if(b.dataset.act==="rDel") confirmBox("Usunąć odbiorcę z listy?",`<p><b>${esc(x.nazwa||"(bez nazwy)")}</b>${x.miasto?" – "+esc(x.miasto):""}</p><p class="note">Przestanie się podpowiadać. Przesyłki już wpisane zostaną bez zmian, a jego kod i Kontrahent_id nie zostaną nadane nikomu innemu.</p>`,"Usuń",()=>{ S.bookDel.push(x); S.book=S.book.filter(y=>y.k!==x.k); refreshBookList(); renderRecipients(); save(); });
  if(b.dataset.act==="rUse"){ const s=newShip(); s.p2={...emptyParty()}; for(const f in PARTY_COLS) s.p2[f]=x[f]||""; if(!s.p2.kraj) s.p2.kraj="PL";
    const blank=S.ships.length===1&&(y=>!y.p2.nazwa&&!y.senderK&&!y.nrzam&&y.nw.every(n=>!n.typ&&!n.netto&&!n.brutto))(S.ships[0]);
    if(blank){ S.ships[0].p2=s.p2; showTab("ships"); focusShip(S.ships[0].k); } else { S.ships.push(s); showTab("ships"); focusShip(s.k); }
    save(); toast("Utworzono przesyłkę do: "+(x.nazwa||"odbiorcy")); }
});

// ---------- tabs ----------
let curTab="ships";
function showTab(name,keepScroll){
  curTab=name;
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("on",t.dataset.tab===name));
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("on",v.id==="v"+name[0].toUpperCase()+name.slice(1)));
  ({senders:renderSenders,recipients:renderRecipients,archive:renderArchive,history:renderHistoryTab,admin:renderAdmin}[name]||render)();
  if(!keepScroll) window.scrollTo(0,0);
}
document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>showTab(t.dataset.tab));

// ---------- defaults panel ----------
function renderDefaults(){
  $("#ttGrid").innerHTML = PARTY_FIELDS.map(([f,l])=>`<div class="f"><label>${l}</label><input data-tt="${f}" value="${esc(S.defaults.tt[f])}"></div>`).join("");
  syncDefaultsInputs();
}
function syncDefaultsInputs(){ document.querySelectorAll("[data-d]").forEach(el=>{ el.value=S.defaults[el.dataset.d]??""; }); }
$("#defaults").addEventListener("input",e=>{ const t=e.target; if(t.dataset.d){ S.defaults[t.dataset.d]=t.value; save(); } if(t.dataset.tt){ S.defaults.tt[t.dataset.tt]=t.value; save(); } });
$("#defaults").addEventListener("change",e=>{ const t=e.target; if(t.dataset.d){ S.defaults[t.dataset.d]=t.value; save(); } });

// ---------- events on shipment list ----------
function ctx(el){ const se=el.closest("[data-ship]"); if(!se) return {}; const s=S.ships.find(x=>x.k===se.dataset.ship); const re=el.closest("[data-row]"); return {se,s,rk:re&&re.dataset.row}; }
$("#list").addEventListener("input",e=>{
  const t=e.target; const {se,s,rk}=ctx(t); if(!s) return;
  if(t.dataset.h){ s[t.dataset.h]=t.value;
    if(t.dataset.h==="uwagi") for(const o of [s.p1,s.p2,s.p4,...s.nw]) delete o._uw;
    if(t.dataset.h==="dataOd" && S.defaults.dataDoMode!=="none"){ const nv= S.defaults.dataDoMode==="plus1"?addDays(t.value,1):t.value; if(nv){ s.dataDo=nv; se.querySelector('[data-h="dataDo"]').value=nv; } }
    if(t.dataset.h==="dataWyst") refreshNumbersDom();
  }
  else if(t.dataset.p){
    const p=s[t.dataset.p]; const f=t.dataset.f;
    if(f==="nazwa"){
      const hit=bookAll().find(x=>bookLabel(x)===t.value);
      if(hit){ for(const k in PARTY_COLS) p[k]=hit[k]||""; if(!p.kraj) p.kraj="PL"; t.closest(".party").querySelectorAll("[data-f]").forEach(i=>i.value=p[i.dataset.f]||""); }
      else p.nazwa=t.value;
      if(t.dataset.p==="p2" && ensureRecipientKod(s)){ const box=t.closest(".party"); for(const ff of ["kod","id"]){ const ki=box.querySelector(`[data-f="${ff}"]`); if(ki){ ki.value=s.p2[ff]; markBlank(ki); } } }
    } else p[f]=t.value;
  }
  else if(t.dataset.nw){
    const n=s.nw.find(x=>x.k===rk); const f=t.dataset.nw; if(f==="waga"){ n.netto=t.value; n.brutto=t.value; } else n[f]=t.value;
    if(f==="typ" && SEED.types[t.value]){ const [dl,sz]=SEED.types[t.value]; const row=t.closest("tr");
      if(dl){ n.dl=dl; row.querySelector('[data-nw="dl"]').value=dl; }
      if(sz){ n.sz=sz; row.querySelector('[data-nw="sz"]').value=sz; } }
  }
  else if(t.dataset.adr){
    const a=s.adr.find(x=>x.k===rk); const f=t.dataset.adr; a[f]=t.value;
    if(f==="un"){ const hit=SEED.adr.find(x=>x.un===t.value.trim()); if(hit){ const row=t.closest("tr"); for(const k of ["nazwa","klasa","kodk","grupa","nalepka","kat","tunel"]){ if(!a[k]){ a[k]=hit[k]; row.querySelector(`[data-adr="${k}"]`).value=hit[k]; } } } }
    if(f==="waga" && !a._ptsTouched){ a.punkty=t.value; t.closest("tr").querySelector('[data-adr="punkty"]').value=t.value; }
    if(f==="punkty") a._ptsTouched=true;
  }
  updateShipLight(s,se); markAll(se); save();
});
$("#list").addEventListener("change",e=>{
  const t=e.target; const {s}=ctx(t); if(!s) return;
  if(t.matches("[data-sender]")){ s.senderK=t.value||null; s.fixedNr=false; delete s.p3fixed; rerenderShip(s.k); save(); return; }
  if(t.dataset.p){ rememberParty(s[t.dataset.p]); refreshBookList(); save(); }
});
$("#list").addEventListener("toggle",e=>{ if(e.target.matches("[data-payer]")){ const {s}=ctx(e.target); if(s){ s.showPayer=e.target.open; save(); } } },true);
$("#list").addEventListener("click",e=>{
  const b=e.target.closest("[data-act]"); if(!b) return;
  const act=b.dataset.act;
  if(act==="addFirst"){ addShip(); return; }
  if(act==="pasteFirst"){ openPaste(null); return; }
  if(act==="goSenders"){ showTab("senders"); return; }
  const {s,rk}=ctx(b); if(!s) return;
  const i=S.ships.indexOf(s);
  switch(act){
    case "paste": openPaste(s.k); return;
    case "history": openHistory(s.k); return;
    case "toggle": s.collapsed=!s.collapsed; rerenderShip(s.k); break;
    case "delShip": confirmBox("Usunąć przesyłkę?",`<p>${esc(s.nrwz||"Przesyłka "+(i+1))} – ${s.nw.length} noś.</p><p class="note">Zniknie u wszystkich. Można ją przywrócić w zakładce Archiwum → Usunięte.</p>`,"Usuń",()=>{ deleteOrders([s]); }); return;
    case "dupShip": { const c=JSON.parse(JSON.stringify(s)); c.k=uid(); c.c=Date.now(); c.cb=userName; c.by=""; c.dataWyst=iso(new Date()); delete c._import; delete c.p3fixed; c.fixedNr=false; c.collapsed=false; c.id=takeId(); c.nw.forEach(n=>{ n.k=uid(); }); c.adr.forEach(a=>a.k=uid());
      S.ships.push(c); c.nw.forEach(n=>freshNumbers(n)); render(); focusShip(c.k); toast("Utworzono kopię – z nowym numerem WZ i nowymi numerami nośników"); break; }
    case "nwAdd": { const last=s.nw[s.nw.length-1]; const n=newNw(); if(last){ n.typ=last.typ; n.dl=last.dl; n.sz=last.sz; n.wys=last.wys; } s.nw.push(n); rerenderShip(s.k); focusRow(s.k,n.k,"typ"); break; }
    case "nwAddN": askNumber("Ile takich samych nośników dodać?","Skopiowany zostanie ostatni nośnik (typ, wagi, wymiary) – z nowymi, losowymi numerami.",4,(cnt)=>{ const last=s.nw[s.nw.length-1]||emptyNw(); for(let j=0;j<cnt;j++){ const n=freshNumbers({...last,k:uid()}); s.nw.push(n);} rerenderShip(s.k); save(); }); return;
    case "nwDup": { const j=s.nw.findIndex(x=>x.k===rk); const n=freshNumbers({...s.nw[j],k:uid()}); s.nw.splice(j+1,0,n); rerenderShip(s.k); break; }
    case "nwDel": { const j=s.nw.findIndex(x=>x.k===rk); s.nw.splice(j,1); rerenderShip(s.k); break; }
    case "adrAdd": { const a=emptyAdr(); s.adr.push(a); rerenderShip(s.k); focusRow(s.k,a.k,"un"); break; }
    case "adrDup": { const j=s.adr.findIndex(x=>x.k===rk); s.adr.splice(j+1,0,{...s.adr[j],k:uid()}); rerenderShip(s.k); break; }
    case "adrDel": { const j=s.adr.findIndex(x=>x.k===rk); s.adr.splice(j,1); rerenderShip(s.k); break; }
  }
  save();
});
function focusShip(k){ const el=document.querySelector(`[data-ship="${k}"]`); if(el){ el.scrollIntoView({behavior:"smooth",block:"start"}); const i=el.querySelector('[data-sender]'); if(i) setTimeout(()=>i.focus({preventScroll:true}),250); } }
function focusRow(sk,rk,f){ const el=document.querySelector(`[data-ship="${sk}"] [data-row="${rk}"] [data-nw="${f}"], [data-ship="${sk}"] [data-row="${rk}"] [data-adr="${f}"]`); if(el) el.focus(); }
function addShip(){ const s=newShip(); S.ships.push(s); render(); focusShip(s.k); save(); }
$("#bAdd").onclick=addShip;
$("#bClear").onclick=()=>confirmBox("Wyczyścić wszystkie przesyłki?",`<p>Usunięte zostaną <b>wszystkie bieżące przesyłki wszystkich osób</b> (${S.ships.length}). Można je przywrócić w zakładce Archiwum → Usunięte.</p>`,"Wyczyść",()=>{ deleteOrders(S.ships.slice()); });

// ---------- dialogs ----------
let modalSticky=false;
function closeModal(){ $("#modal").classList.remove("on"); modalSticky=false; }
function modal(title,body,buttons,sticky){
  modalSticky=!!sticky;
  $("#modal .box").classList.remove("wide"); $("#mTitle").textContent=title; $("#mBody").innerHTML=body; const row=$("#mRow"); row.innerHTML="";
  buttons.forEach(([label,cls,fn])=>{ const b=document.createElement("button"); b.className="btn "+(cls||""); b.textContent=label; b.onclick=()=>{ if(fn&&fn()===false) return; closeModal(); }; row.appendChild(b); });
  $("#modal").classList.add("on");
}
function confirmBox(title,body,okLabel,ok){ modal(title,body,[["Anuluj"],[okLabel,"pri",ok]]); }
function askNumber(title,hint,def,ok){
  modal(title,`<p class="note">${esc(hint)}</p><input id="mNum" type="number" min="1" max="500" value="${def}" style="max-width:120px">`,[["Anuluj"],["Dodaj","pri",()=>{ const v=parseInt($("#mNum").value,10); if(!(v>0&&v<=500)) return false; ok(v); }]]);
  setTimeout(()=>{ const i=$("#mNum"); i.focus(); i.select(); i.onkeydown=e=>{ if(e.key==="Enter") $("#mRow .pri").click(); }; },30);
}
$("#modal").addEventListener("click",e=>{ if(e.target.id==="modal" && !modalSticky) closeModal(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape" && !modalSticky) closeModal(); });
let toastT; function toast(m){ const t=$("#toast"); t.textContent=m; t.classList.add("on"); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove("on"),3400); }

// ---------- build rows ----------
// All exported text is upper-case (column headers and carrier types stay as they are).
// Carrier types (NW_typ) keep their original spelling – the TMS only recognises them that way.
function canonTyp(s){ const k=Object.keys(SEED.types).find(x=>x.toLocaleLowerCase("pl-PL")===s.trim().toLocaleLowerCase("pl-PL")); return k||s; }
function cellVal(col,v){ if(v==null) return null; const s=String(v); if(s==="") return null; if(col==="NW_typ") return canonTyp(s); if(NUMCOLS.has(col)){ const n=num(s); return isNaN(n)?s.toLocaleUpperCase("pl-PL"):n; } return s.toLocaleUpperCase("pl-PL"); }
function buildRows(list){
  computeNumbers(); list=list||S.ships;
  const mk=()=>new Array(COLS.length).fill(null); const out=[COLS.slice(), mk()]; // empty row under the headers
  const set=(r,col,v)=>{ r[CI[col]]=cellVal(col,v); };
  for(const s of list){
    const common=(r,typ)=>{ set(r,"Rodzaj_pozycji",typ); set(r,"Id_WZ",s.id); set(r,"Nr_WZ",s.nrwz); set(r,"Numer_zamówienia",s.nrzam); set(r,"Data_wystawienia_WZ",s.dataWyst); set(r,"Sposób_dostawy",s.sposob); };
    const p3 = s.p3fixed || senderParty(s);
    for(const [typ,p] of [["1",s.p1],["2",s.p2],["3",p3],["4",s.p4]]){
      const r=mk(); common(r,typ);
      set(r,"Data_realizacji_WZ",s.dataReal);
      for(const f in PARTY_COLS) set(r,PARTY_COLS[f],p[f]);
      set(r,"Uwagi",p._uw!=null?p._uw:s.uwagi); set(r,"Data_od",s.dataOd); set(r,"Data_do",s.dataDo); set(r,"Zakres_godzinowy",s.zakres);
      set(r,"Priorytet_wysyłki",s.priorytet); set(r,"Piętrowanie",s.pietrowanie); set(r,"Usługi",s.uslugi);
      set(r,"SENT_nr",s.sentNr); set(r,"SENT_klucz",s.sentKlucz); set(r,"SENT_data_obowiązywania",s.sentData);
      out.push(r);
    }
    for(const n of s.nw){ const r=mk(); common(r,"5"); set(r,"Uwagi",n._uw!=null?n._uw:s.uwagi); for(const f in NW_COLS) set(r,NW_COLS[f],n[f]); out.push(r); }
    for(const a of s.adr){ const r=mk(); common(r,"6"); for(const f in ADR_COLS) set(r,ADR_COLS[f],a[f]); out.push(r); }
  }
  return out;
}
function validate(list){
  list=list||S.ships; computeNumbers(); const issues=[];
  list.forEach((s,i)=>{
    const nm=s.nrwz||`Przesyłka ${i+1}`;
    if(!s.fixedNr){ const x=senderBy(s.senderK); if(!x) issues.push(`Przesyłka ${i+1}: nie wybrano nadawcy (brak numeru WZ)`); else if(!normSkrot(x.skrot)) issues.push(`Przesyłka ${i+1}: nadawca „${x.nazwa}” nie ma skrótu`); }
    if(!s.p2.nazwa.trim()) issues.push(`${nm}: brak nazwy odbiorcy`);
    if(!s.nw.length) issues.push(`${nm}: brak nośników`);
    s.nw.forEach((n,j)=>{ for(const f of ["netto","brutto","dl","sz","wys"]) if(n[f]!==""&&isNaN(num(n[f]))) issues.push(`${nm}, nośnik ${j+1}: „${n[f]}” nie jest liczbą`); });
  });
  const seen=new Map(); for(const s of list){ if(s.nrwz){ if(seen.has(s.nrwz)) issues.push(`Numer ${s.nrwz} występuje więcej niż raz`); seen.set(s.nrwz,1); } }
  return issues;
}

// ---------- own .xls (BIFF8) writer ----------
// Builds the file the same way as the TMS's own export and the file the TMS accepts:
// shared string table (SST + LABELSST), a ROW record for every row, NUMBER cells,
// Arial fonts / standard XF set, and an OLE container holding only the "Workbook" stream.
function writeXls(aoa, opts){
  opts=opts||{}; const sheetName=opts.sheetName||"Sheet"; const colW=opts.colWidths||[];
  const parts=[]; let len=0;
  const u8=a=>a instanceof Uint8Array?a:new Uint8Array(a);
  const hex=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16)));
  function rec(type,data){ data=u8(data||[]); const h=new Uint8Array(4); h[0]=type&255; h[1]=type>>8; h[2]=data.length&255; h[3]=data.length>>8; parts.push(h,data); len+=4+data.length; }
  function le(n,b){ const a=new Uint8Array(b); for(let i=0;i<b;i++){ a[i]=n&255; n=Math.floor(n/256); } return a; }
  function cat(...xs){ let n=0; for(const x of xs) n+=x.length; const a=new Uint8Array(n); let o=0; for(const x of xs){ a.set(x,o); o+=x.length; } return a; }
  function utf16(s){ const a=new Uint8Array(s.length*2); for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a[2*i]=c&255; a[2*i+1]=c>>8; } return a; }
  function f64(v){ const b=new ArrayBuffer(8); new DataView(b).setFloat64(0,v,true); return new Uint8Array(b); }

  // shared strings
  const sst=[], sstIdx=new Map(); let sstTotal=0;
  const nrows=aoa.length, ncols=Math.max(0,...aoa.map(r=>r.length));
  for(const r of aoa) for(const v of r) if(typeof v==="string"){ sstTotal++; if(!sstIdx.has(v)){ sstIdx.set(v,sst.length); sst.push(v); } }

  // ---- workbook globals ----
  rec(0x0809,hex("00060500bb0dcc070000000006000000"));           // BOF (workbook)
  rec(0x0042,le(1200,2));                                         // CODEPAGE: UTF-16
  rec(0x0022,le(0,2));                                            // DATEMODE 1900
  rec(0x000E,le(1,2));                                            // PRECISION
  rec(0x003D,hex("00000000005f003a38000000000001005802"));        // WINDOW1
  for(let i=0;i<4;i++) rec(0x0031,hex("c8000000ff7f90010000000000000500417269616c")); // FONT Arial 10
  for(let i=0;i<15;i++) rec(0x00E0,hex("00000000f5ff000000f80000000000000000c020"));   // style XFs
  rec(0x00E0,hex("000000000000000000fc0000000000000000c020"));                         // cell XF (15)
  rec(0x0293,hex("008000ff"));                                    // STYLE Normal
  const bsPos=len; rec(0x0085,cat(le(0,4),new Uint8Array([0,0,sheetName.length,0]),new TextEncoder().encode(sheetName))); // BOUNDSHEET (offset patched below)
  // SST, split into CONTINUE records (max 8224 bytes of data each)
  { const MAX=8224; let cur=[cat(le(sstTotal,4),le(sst.length,4))], curLen=8; const recs=[];
    const flush=()=>{ recs.push(cat(...cur)); cur=[]; curLen=0; };
    for(const s of sst){
      const body=utf16(s); let off=0; const head=cat(le(s.length,2),new Uint8Array([1]));
      if(curLen+head.length+Math.min(2,body.length)>MAX) flush();
      cur.push(head); curLen+=head.length;
      while(true){
        const room=Math.floor((MAX-curLen)/2)*2, take=Math.min(room,body.length-off);
        if(take>0){ cur.push(body.subarray(off,off+take)); curLen+=take; off+=take; }
        if(off>=body.length) break;
        flush(); cur.push(new Uint8Array([1])); curLen=1;           // continued string: new option byte
      }
    }
    flush(); recs.forEach((r,i)=>rec(i?0x003C:0x00FC,r)); }
  rec(0x000A);                                                    // EOF (globals)

  // ---- worksheet ----
  const sheetPos=len;
  rec(0x0809,hex("00061000bb0dcc070000000006000000"));            // BOF (worksheet)
  rec(0x0055,le(8,2));                                            // DEFCOLWIDTH
  for(let c=0;c<ncols;c++) rec(0x007D,cat(le(c,2),le(c,2),le(colW[c]||3584,2),le(15,2),le(0,2),le(0,2))); // COLINFO
  rec(0x0200,cat(le(0,4),le(nrows,4),le(0,2),le(ncols,2),le(0,2)));                                      // DIMENSIONS
  for(let r=0;r<nrows;r++) rec(0x0208,cat(le(r,2),le(0,2),le(ncols,2),hex("ff000000000000010000")));      // ROW
  for(let r=0;r<nrows;r++){ const row=aoa[r]||[]; for(let c=0;c<row.length;c++){ const v=row[c];
    if(v==null||v==="") continue;
    if(typeof v==="number") rec(0x0203,cat(le(r,2),le(c,2),le(15,2),f64(v)));                            // NUMBER
    else rec(0x00FD,cat(le(r,2),le(c,2),le(15,2),le(sstIdx.get(String(v)),4)));                          // LABELSST
  } }
  rec(0x023E,hex("b60600000000400000000000000000000000"));        // WINDOW2
  rec(0x000A);                                                    // EOF

  let wb=cat(...parts);
  wb.set(le(sheetPos,4),bsPos+4);                                 // patch BOUNDSHEET -> sheet BOF offset
  if(wb.length<4096) wb=cat(wb,new Uint8Array(4096-wb.length));   // keep it out of the mini stream (as the working file does)
  return cfbWrap("Workbook",wb);
}
// Minimal OLE2 / CFB v3 container with a single stream (no mini stream; stream >= 4096 bytes).
function cfbWrap(name,data){
  const SS=512, ENDC=0xFFFFFFFE, FREE=0xFFFFFFFF, FATS=0xFFFFFFFD, NOS=0xFFFFFFFF;
  const nData=Math.ceil(data.length/SS), nDir=1;
  let nFat=1; while(nFat*128 < nData+nDir+nFat) nFat++;
  if(nFat>109) throw new Error("Plik jest za duży");
  const total=nData+nDir+nFat, out=new Uint8Array(SS*(1+total)), dv=new DataView(out.buffer);
  // header
  out.set([0xD0,0xCF,0x11,0xE0,0xA1,0xB1,0x1A,0xE1],0);
  dv.setUint16(24,0x003E,true); dv.setUint16(26,0x0003,true); dv.setUint16(28,0xFFFE,true); dv.setUint16(30,9,true); dv.setUint16(32,6,true);
  dv.setUint32(44,nFat,true); dv.setUint32(48,nData,true); dv.setUint32(52,0,true); dv.setUint32(56,4096,true);
  dv.setUint32(60,ENDC,true); dv.setUint32(64,0,true); dv.setUint32(68,ENDC,true); dv.setUint32(72,0,true);
  for(let i=0;i<109;i++) dv.setUint32(76+4*i, i<nFat? nData+nDir+i : FREE, true);
  // data
  out.set(data,SS);
  // directory
  const dirOff=SS*(1+nData);
  const entry=(idx,nm,type,child,start,size)=>{ const o=dirOff+128*idx; for(let i=0;i<nm.length;i++) dv.setUint16(o+2*i,nm.charCodeAt(i),true);
    dv.setUint16(o+64,nm?(nm.length+1)*2:0,true); out[o+66]=type; out[o+67]=1; dv.setUint32(o+68,NOS,true); dv.setUint32(o+72,NOS,true); dv.setUint32(o+76,child,true);
    dv.setUint32(o+116,start,true); dv.setUint32(o+120,size,true); dv.setUint32(o+124,0,true); };
  entry(0,"Root Entry",5,1,ENDC,0);
  entry(1,name,2,NOS,0,data.length);
  for(let i=2;i<4;i++){ const o=dirOff+128*i; dv.setUint32(o+68,NOS,true); dv.setUint32(o+72,NOS,true); dv.setUint32(o+76,NOS,true); }
  // FAT
  const fatOff=SS*(1+nData+nDir);
  for(let i=0;i<nFat*128;i++){ let v=FREE;
    if(i<nData) v= i===nData-1? ENDC : i+1; else if(i===nData) v=ENDC; else if(i<total) v=FATS;
    dv.setUint32(fatOff+4*i,v,true); }
  return out;
}

// ---------- export ----------
function fileStamp(){ const d=new Date(); return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}_${pad(d.getHours())}.${pad(d.getMinutes())}`; }
// Build the .xls for a list of shipments (own writer – same structure as the file the TMS accepts) and download it.
function saveExcel(ships,name){
  const wch=COLS.map(c=>Math.max(10,Math.min(28,c.length+2)));
  const buf=writeXls(buildRows(ships),{sheetName:"Sheet",colWidths:wch.map(w=>w*256)});
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([buf],{type:"application/vnd.ms-excel"})); a.download=name; document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1000);
}
function exportChecked(list){
  if(list.map(ensureRecipientKod).some(Boolean)){ list.forEach(s=>rememberParty(s.p2)); render(); save(); }
  numberFirst=new Set(list.map(s=>s.k)); const iss=validate(list); numberFirst=null;
  if(iss.length) modal("Niektóre pola są puste lub błędne",`<p class="note">Możesz je uzupełnić albo wyeksportować tabelę mimo to.</p><ul>${iss.slice(0,60).map(x=>`<li>${esc(x)}</li>`).join("")}${iss.length>60?`<li>…i ${iss.length-60} więcej</li>`:""}</ul>`,[["Wróć i popraw"],["Eksportuj mimo to","pri",()=>{ doExport(list); }]]);
  else doExport(list);
}
$("#bExport").onclick=async()=>{
  if(!await flush()){ toast("Nie udało się zapisać zmian w bazie – sprawdź internet i spróbuj ponownie."); return; }
  if(!S.ships.length){ toast("Brak przesyłek do eksportu"); return; }
  // with shared data several people may be entering shipments – choose which ones go into this file
  if(S.ships.length>1){
    computeNumbers();
    modal("Które przesyłki wyeksportować?",`<p class="note">Wyeksportowane przesyłki trafią do Archiwum u wszystkich. Odznacz te, które ktoś jeszcze uzupełnia.</p>
      <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="eAll" checked style="width:auto"> <b>Zaznacz wszystkie</b></label>
      <div class="tw" style="max-height:340px;overflow:auto"><table><tbody>${S.ships.map(s=>`<tr><td style="width:28px"><input type="checkbox" data-ek="${s.k}" checked style="width:auto"></td><td class="wzbox">${esc(s.nrwz||"—")}</td><td>${esc(s.p2.nazwa||"(bez odbiorcy)")}</td><td class="note">${esc(s.cb||s.by||"")}</td></tr>`).join("")}</tbody></table></div>`,
      [["Anuluj"],["Eksportuj zaznaczone","pri",()=>{ const ks=new Set([...document.querySelectorAll("[data-ek]:checked")].map(i=>i.dataset.ek)); const list=S.ships.filter(s=>ks.has(s.k)); if(!list.length){ toast("Nie zaznaczono żadnej przesyłki"); return false; } setTimeout(()=>exportChecked(list),30); }]]);
    $("#eAll").onchange=e=>document.querySelectorAll("[data-ek]").forEach(i=>i.checked=e.target.checked);
    return;
  }
  exportChecked(S.ships.slice());
};

$("#bClearBook").onclick=()=>confirmBox("Wyczyścić zapamiętanych odbiorców?","<p>Znikną wszystkie podpowiedzi w polu „Nazwa” odbiorcy. Dane już wpisane w przesyłkach zostaną.</p>","Wyczyść",()=>{ S.bookDel.push(...S.book); S.book=[]; refreshBookList(); save(); toast("Wyczyszczono podpowiedzi odbiorców"); });

// ---------- recognise shipment data from a pasted e-mail ----------
// words that identify our own company in an e-mail (never the recipient) – taken from the default payer
function ownMarks(){ const p=S.defaults.tt||{}, m=[]; const n=(p.nazwa||"").toLowerCase().split(/\s+/)[0]||""; if(n.length>=5) m.push(n,n.replace(/-/g,""));
  for(const w of (p.ulica||"").toLowerCase().split(/[\s,]+/)) if(w.length>=7) m.push(w);
  const t=(p.tel||"").replace(/\D/g,""); if(t.length>=9) m.push(t,t.replace(/(\d{3})(?=\d)/g,"$1 ")); const d=(p.email||"").split("@")[1]; if(d) m.push(d.toLowerCase()); return m; }
const PL_UP="A-ZĄĆĘŁŃÓŚŹŻ", PL_LO="a-ząćęłńóśźż";
function cleanLine(l){ return l.replace(/ /g," ").replace(/^[>\s*•\-–—]+/,"").replace(/\s+/g," ").trim(); }
function isoFromParts(d,m,y){ d=+d; m=+m; if(!(d>=1&&d<=31&&m>=1&&m<=12)) return ""; let Y=y?+y:new Date().getFullYear(); if(Y<100) Y+=2000; return `${Y}-${pad(m)}-${pad(d)}`; }
const reEmail=/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
const rePost=/\b(\d{2})[-‐–](\d{3})\b/;
const reStreetStart=new RegExp(`^(ul\\.?|ulica|al\\.?|aleja|aleje|os\\.?|osiedle|pl\\.?|plac|rondo|droga|szosa|trakt)\\s`,"i");
const reCompany=/(sp\.?\s*z\s*o\.?\s*o\.?|spółka|s\.\s?a\.|\bS\.A\b|sp\.\s?j\.|sp\.\s?k\.|s\.c\.|\bp\.?p\.?h\.?u\b|\bf\.?h\.?u\b|\bp\.?h\.?u\b|przedsiębiorstwo|firma|zakład|hurtownia|sklep|market|gmbh|s\.r\.o\.)/i;
const reLabelAddr=/^(odbiorca|adres\s+dostawy|adres\s+rozładunku|miejsce\s+dostawy|miejsce\s+rozładunku|rozładunek|dostawa\s+do|dostarczyć\s+do|adres\s+odbiorcy|klient|nabywca|wysyłka\s+do|adres)\b\s*[:\-–]?\s*(.*)$/i;
const reNoise=/^(tel|telefon|kom|e-?mail|mail|nip|regon|krs|www|http|pozdrawiam|z\s+poważaniem|dzień\s+dobry|witam|from|od:|to:|do:|sent|wysłano|temat|subject|dw:|cc:)/i;

function streetLike(l){ return reStreetStart.test(l) || (/\d+[a-zA-Z]?(\s*[\/m.]\s*\d+[a-zA-Z]?)?\s*$/.test(l) && /[a-ząćęłńóśźż]{3}/i.test(l) && !rePost.test(l) && !/kg|pal|szt|tel|zł/i.test(l)); }
function isTT(s){ const x=s.toLowerCase(); return ownMarks().some(m=>x.includes(m)); }
function senderAddrMatch(street,kp){ const st=(street||"").toLowerCase().replace(/\s+/g," ").trim(); return S.senders.find(x=>x.kp&&x.kp===kp && st && (x.ulica||"").toLowerCase().replace(/\s+/g," ").trim().split(" ")[0]===st.replace(/^(ul\.?|al\.?)\s*/,"").split(" ")[0]); }

function parseMail(text){
  const R={p2:{nazwa:"",ulica:"",kp:"",miasto:"",kraj:"",kontakt:"",email:"",tel:""},nrzam:"",senderK:null,dataDo:"",uwagi:"",nw:[],adr:[],notes:[]};
  if(!text||!text.trim()) return R;
  const raw=text.replace(/\r/g,"");
  const lines=raw.split("\n").map(cleanLine).filter(Boolean);
  const flat=lines.join("\n");

  // --- address block candidates (around each postal code) ---
  let labelIdx=-1, labelRest="";
  lines.forEach((l,i)=>{ const m=reLabelAddr.exec(l); if(m && labelIdx<0 && !/^adres\s*e-?mail/i.test(l)){ labelIdx=i; labelRest=m[2]||""; } });
  const cands=[];
  lines.forEach((l,i)=>{
    const pm=rePost.exec(l); if(!pm) return;
    if(/nip|regon|krs|konto|\bbank/i.test(l)) return;
    const kp=`${pm[1]}-${pm[2]}`;
    let city=l.slice(pm.index+pm[0].length).replace(/^[\s,]+/,"").replace(/[,;].*$/,"").replace(/\b(tel|kom|nip)\b.*$/i,"").trim();
    let before=l.slice(0,pm.index).replace(/[\s,]+$/,"").trim();
    let name="", street="";
    // inline "Name, ul. X 5, 00-000 City"
    if(before){ const parts=before.split(/\s*,\s*/).filter(Boolean); const si=parts.findIndex(p=>streetLike(p)); if(si>=0){ street=parts[si]; name=parts.slice(0,si).join(", "); } else if(parts.length>1){ street=parts[parts.length-1]; name=parts.slice(0,-1).join(", "); } else street=before; }
    // look upwards for street and name lines
    let j=i-1;
    if(!street && j>=0 && streetLike(lines[j]) ){ street=lines[j]; j--; }
    if(!name){ for(let k=j;k>=Math.max(0,i-4);k--){ const isLbl=reLabelAddr.test(lines[k]); const L=lines[k].replace(reLabelAddr,(m0,a,b)=>b||""); if(isLbl&&!L.trim()) break; if(!L||reNoise.test(L)||rePost.test(L)||(streetLike(L)&&!reCompany.test(L))||reEmail.test(L)){ reEmail.lastIndex=0; continue; } if(/\d{3}[\s-]?\d{3}[\s-]?\d{3}/.test(L)) continue; name=L; if(isLbl) break; break; } }
    reEmail.lastIndex=0;
    name=name.replace(reLabelAddr,(m0,a,b)=>b||"").replace(/^[:\-–\s]+/,"").trim();
    if(name.includes(":")) name=name.split(":").pop().trim();
    let score=0;
    if(labelIdx>=0 && i>=labelIdx && i-labelIdx<=5) score+=10;
    if(reCompany.test(name)) score+=2;
    const blob=[name,street,city,l].join(" ");
    if(isTT(blob)) score-=20;
    if(senderAddrMatch(street,kp)) score-=8;
    if(/pozdrawiam|z poważaniem|regards/i.test(lines.slice(Math.max(0,i-6),i).join(" "))) score-=6;
    cands.push({i,kp,city,street,name,score});
  });
  cands.sort((a,b)=>b.score-a.score||a.i-b.i);
  const best=cands[0];
  if(best){ Object.assign(R.p2,{nazwa:best.name,ulica:best.street,kp:best.kp,miasto:best.city,kraj:"PL"}); }
  if(!R.p2.nazwa && labelRest && !rePost.test(labelRest)) R.p2.nazwa=labelRest;
  if(!R.p2.nazwa){ const c=lines.find(l=>reCompany.test(l)&&!isTT(l)&&!reNoise.test(l)&&!S.senders.some(x=>x.nazwa&&l.toLowerCase().includes(x.nazwa.toLowerCase().slice(0,8)))); if(c) R.p2.nazwa=c.replace(reLabelAddr,(m0,a,b)=>b||c); }
  // CZ style postal code "150 00"
  if(!R.p2.kp){ const m=/\b(\d{3}\s\d{2})\s+([A-ZĚŠČŘŽÝÁÍÉ][^\n,]+)/.exec(flat); if(m&&/cz|czech|česk|praha|brno/i.test(flat)){ R.p2.kp=m[1].replace(" ",""); R.p2.miasto=m[2].trim(); R.p2.kraj="CZ"; } }

  // --- contact data ---
  const emails=(flat.match(reEmail)||[]).filter(e=>!isTT(e));
  const lblMail=/(e-?mail|mail)\s*[:\-]?\s*([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})/i.exec(flat);
  R.p2.email = (lblMail&&!isTT(lblMail[2]))?lblMail[2]:"";
  if(!R.p2.email && best){ const near=lines.slice(Math.max(0,best.i-4),best.i+5).join(" ").match(reEmail); if(near){ const e=near.find(x=>!isTT(x)); if(e) R.p2.email=e; } }
  const phoneRe=/(?:\+?48[ -]?)?(?:\(?\d{2}\)?[ -]?\d{3}[ -]?\d{2}[ -]?\d{2}|\d{3}[ -]?\d{3}[ -]?\d{3})\b/g;
  const lblTel=/(tel\.?|telefon|tel\.\s*kom\.?|kom\.?|komórka|nr\s*tel\.?|phone|mobile)\s*[:.\-]?\s*((?:\+?\d[\d \t\-()]{7,}\d))/ig;
  let m, tels=[];
  while((m=lblTel.exec(flat))){ if(!isTT(m[2])) tels.push({v:m[2].trim(),i:flat.slice(0,m.index).split("\n").length-1}); }
  if(!tels.length){ while((m=phoneRe.exec(flat))){ const v=m[0].trim(); const ctx=flat.slice(Math.max(0,m.index-12),m.index+v.length+4); if(isTT(v)||/^\d{2}-\d{3}$/.test(v)||/nip|regon|krs|konto|nr\s*zam|zam[óo]wien|\d{10,}/i.test(ctx)) continue; tels.push({v,i:flat.slice(0,m.index).split("\n").length-1}); } }
  if(tels.length){ const t=best? tels.slice().sort((a,b)=>Math.abs(a.i-best.i)-Math.abs(b.i-best.i))[0] : tels[0]; R.p2.tel=t.v.replace(/\s{2,}/g," "); }
  const NAME=`[${PL_UP}][${PL_LO}]+(?:-[${PL_UP}][${PL_LO}]+)?`;
  const cRe=new RegExp(`(osoba\\s+(?:do\\s+)?kontakt(?:owa|u)?|os\\.\\s*kontaktowa|kontakt|odbiera|odbierze|odbiór\\s+osobisty|pan(?:i)?)\\s*[:\\-–]?\\s*(${NAME}(?:\\s+${NAME}){1,2})`,"i");
  m=cRe.exec(flat); if(m && !isTT(m[2])) R.p2.kontakt=m[2].replace(/^pan(i)?\s+/i,"").trim();

  // --- order number ---
  m=/(?:nr\.?\s*|numer\s*)?(?:zamówieni[aeu]|zamowieni[aeu]|zam\.|zlecenia|zlecenie|PO|order)\s*(?:nr\.?|no\.?|numer|#)?\s*[:#]?\s*([A-Z0-9][A-Z0-9\/\-_.]{2,}[A-Z0-9])/i.exec(flat);
  if(m && /\d/.test(m[1]) && !/^(transportowe|nr)$/i.test(m[1])) R.nrzam=m[1];

  // --- delivery date ---
  m=/(dostaw[a-ząęy]*|termin(?:\s+dostawy)?|na\s+dzień|rozładun[a-z]*|dowieźć|dowóz|dostarczyć)[^\d\n]{0,25}(\d{1,2})[.\-/](\d{1,2})(?:[.\-/](\d{2,4}))?/i.exec(flat);
  if(m) R.dataDo=isoFromParts(m[2],m[3],m[4]);

  // --- sender (known client) ---
  const low=flat.toLowerCase();
  const stop=new Set(["sp.","z","o.o.","polska","poland","sp","spółka","s.a.","oo","biuro","group","grupa"]);
  let bestS=null;
  for(const x of S.senders){
    const toks=(x.nazwa||"").toLowerCase().split(/[\s,\-]+/).filter(t=>t.length>=4&&!stop.has(t));
    const hit=(toks.length&&low.includes(toks[0])) || (x.kod&&x.kod.length>=5&&low.includes(x.kod.toLowerCase()));
    if(hit && !(R.p2.nazwa&&toks.length&&R.p2.nazwa.toLowerCase().includes(toks[0]))){ bestS=x; break; }
  }
  if(bestS) R.senderK=bestS.k;

  // --- carriers ---
  const typeOf=(word,after)=>{ const w=word.toLowerCase(); const a=after.toLowerCase().split(/\d/)[0];
    if(/półpal|polpal/.test(w)) return "Półpaleta";
    if(/karton|paczk|paczek/.test(w)) return "Karton";
    if(/ibc|mauzer/.test(w)) return "IBC";
    if(/dppl/.test(w)) return "DPPL";
    const q=w+" "+a;
    if(/jednoraz/.test(q)) return "Paleta jednorazowa";
    if(/\bmax\b/.test(q)) return "Paleta MAX";
    if(/chep/.test(q)) return "Paleta CHEP";
    if(/przemysł|przemysl/.test(q)) return "Paleta przemysłowa";
    if(/półpal|polpal|pół\s*pal/.test(q)) return "Półpaleta";
    return "Paleta EURO"; };
  const cRe2=/(\d{1,3})\s*(?:x\s*)?(półpalet[a-zy]*|polpalet[a-zy]*|palet[a-zyę]*|pal\.?(?![a-ząćęłńóśźż])|plt|eur(?:o)?(?:\s*palet[a-zy]*)?(?![a-z])|kartony?|kartonów|paczk[a-zi]*|paczek|ibc|mauzer[a-zyów]*|dppl)/gi;
  const groups=[];
  while((m=cRe2.exec(flat))){
    const n=+m[1]; if(!n||n>99) continue;
    const pre=flat.slice(Math.max(0,m.index-12),m.index);
    if(/\d[.,]$|kg\s*$|nr\s*$|wz\s*$/i.test(pre)) continue;
    const after=flat.slice(m.index+m[0].length,m.index+m[0].length+28).split("\n")[0];
    groups.push({n,typ:typeOf(m[2],after),i:m.index,end:m.index+m[0].length});
  }
  // dimensions
  let dims=null; m=/(\d{2,3})\s*[x×*]\s*(\d{2,3})(?:\s*[x×*]\s*(\d{2,3}))?\s*(?:cm)?/i.exec(flat);
  if(m) dims={dl:m[1],sz:m[2],wys:m[3]||""};
  // weights (with position, so they can be tied to the carrier mentioned just before them)
  const wRe=/(\d{1,6}(?:[.,]\d{1,3})?)\s*kg(\s*\/\s*pal\w*|\s*na\s+palet\w*|\s*każd\w*|\s*\/\s*szt\w*|\s*\/\s*karton\w*)?/gi;
  const W=[];
  while((m=wRe.exec(flat))){
    const b=flat.slice(Math.max(0,m.index-25),m.index).toLowerCase(), a=flat.slice(m.index+m[0].length,m.index+m[0].length+10).toLowerCase(), all=b+m[0].toLowerCase();
    W.push({v:num(m[1]),i:m.index,netto:/netto/.test(b+a)&&!/brutto/.test(b.slice(-12)+a),per:/\bpo\s*$|\/\s*(pal|szt|karton)|na\s+palet|każd/.test(all)||/\bpo\s+$/.test(b),total:/łącznie|razem|suma|total|całość|całkowit/.test(b)});
  }
  if(!groups.length && W.some(w=>!w.netto)) groups.push({n:1,typ:"Paleta EURO",i:0,end:0});
  const used=new Set();
  const per=groups.map(()=>({b:[],n:[]}));
  // 1) weights right after a group mention (before the next group) belong to that group
  groups.forEach((g,gi)=>{
    const lim=gi+1<groups.length?groups[gi+1].i:g.end+60;
    W.forEach((w,wi)=>{ if(used.has(wi)||w.total||w.i<g.end||w.i>lim||w.i-g.end>60) return; used.add(wi);
      const arr=w.netto?per[gi].n:per[gi].b;
      if(w.per||g.n===1) for(let k=0;k<g.n;k++) arr.push(w.v);
      else { for(let k=0;k<g.n;k++) arr.push(Math.round(w.v/g.n*100)/100); R.notes.push(`Waga ${fmt(w.v)} kg podzielona równo na ${g.n} szt. (${g.typ}) – sprawdź.`); }
    });
  });
  // 2) remaining weights apply to all carriers
  const rest=W.filter((w,wi)=>!used.has(wi));
  const count=groups.reduce((a,g)=>a+g.n,0);
  const fillAll=(arr,key,label)=>{
    if(!arr.length||!count) return;
    let vals=[];
    if(arr.length===count && count>1 && !arr.some(w=>w.total)) vals=arr.map(w=>w.v);
    else { const pw=arr.find(w=>w.per); if(pw) vals=Array(count).fill(pw.v); else { const tot=arr.find(w=>w.total)||arr[0]; vals=Array(count).fill(Math.round(tot.v/count*100)/100); if(count>1) R.notes.push(`Waga ${label} ${fmt(tot.v)} kg podzielona równo na ${count} nośniki – sprawdź.`); } }
    let k=0; groups.forEach((g,gi)=>{ for(let c=0;c<g.n;c++,k++){ if(per[gi][key].length<g.n) per[gi][key].push(vals[k]); } });
  };
  fillAll(rest.filter(w=>!w.netto),"b","brutto"); fillAll(rest.filter(w=>w.netto),"n","netto");
  groups.forEach((g,gi)=>{ const d=SEED.types[g.typ]||["",""]; for(let c=0;c<g.n;c++){
    const useDims=dims&&g.typ!=="Karton";
    const wv=per[gi].b[c]!=null?String(per[gi].b[c]):(per[gi].n[c]!=null?String(per[gi].n[c]):"");
    R.nw.push({typ:g.typ,netto:wv,brutto:wv,dl:useDims?dims.dl:d[0],sz:useDims?dims.sz:d[1],wys:useDims?dims.wys:""});
  } });
  // --- ADR ---
  const unRe=/\bUN\s*[:\-]?\s*(\d{4})\b/gi; const seenUn=new Set();
  while((m=unRe.exec(flat))){ if(seenUn.has(m[1])) continue; seenUn.add(m[1]); const a=emptyAdr(); a.un=m[1]; const hit=SEED.adr.find(x=>x.un===m[1]); if(hit) for(const f of ["nazwa","klasa","kodk","grupa","nalepka","kat","tunel"]) a[f]=hit[f]; R.adr.push(a); }
  if(!R.adr.length && /\bADR\b/.test(flat)) R.notes.push("W treści jest mowa o ADR – uzupełnij pozycje ADR ręcznie.");

  // --- remarks ---
  const rem=[]; const cutSig=s=>s.replace(/\s*(pozdrawiam|z\s+poważaniem|dziękuję|dzięki|regards)\b.*$/i,"").trim();
  m=/uwagi\s*[:\-–]\s*(.+)/i.exec(flat); if(m){ const u=cutSig(m[1]); if(u) rem.push(u); }
  const units=flat.split(/\n|(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ])/).map(s=>cutSig(s.trim())).filter(Boolean);
  for(const l of units){ if(/awiz|winda|rampa|\bhds\b|wózek|paleciak|dzwonić|zadzwonić|telefon przed|godz(in)?\.?\s*(od|do|pracy|otwarcia)|\bod\s*\d{1,2}[:.]?\d{0,2}\s*do\s*\d{1,2}|\bdo\s+\d{1,2}[:.]\d{2}|odbi[oó]r\s+pustych|zwrot\s+palet|wymiana\s+palet/i.test(l) && !rem.some(r=>r.includes(l)||l.includes(r)) && l.length<160) rem.push(l); }
  R.uwagi=rem.join("; ");

  // --- fill from saved recipients ---
  if(R.p2.nazwa){ const b=bookAll().find(e=>(e.nazwa||"").trim().toLowerCase()===R.p2.nazwa.trim().toLowerCase()); if(b){ for(const f in PARTY_COLS) if(!R.p2[f]&&b[f]) R.p2[f]=b[f]; R.notes.push("Odbiorca jest na liście zapamiętanych – uzupełniono brakujące dane."); } }
  return R;
}

// ---------- paste dialog ----------
const PF=[["nazwa","Nazwa odbiorcy","w2"],["ulica","Ulica","w2"],["kp","Kod poczt.",""],["miasto","Miasto",""],["kraj","Kraj",""],["kontakt","Osoba kontaktowa",""],["tel","Telefon",""],["email","E-mail","w2"]];
let pasteTarget=null, pasteRes=null;
function pastePreviewHtml(R){
  const sOpts=`<option value="">— bez zmian / nie rozpoznano —</option>`+[...S.senders].sort((a,b)=>(a.skrot||"").localeCompare(b.skrot||"")).map(y=>`<option value="${y.k}"${y.k===R.senderK?" selected":""}>${esc(senderLabel(y))}</option>`).join("");
  return `<div class="grid pgrid">`+PF.map(([f,l,c])=>`<div class="f ${c}"><label>${l}</label><input data-pf="${f}" value="${esc(R.p2[f])}"${f==="kraj"?' list="dlKraj"':''}></div>`).join("")+
    `<div class="f"><label>Numer zamówienia</label><input data-pr="nrzam" value="${esc(R.nrzam)}"></div>
     <div class="f"><label>Data do (dostawa)</label><input data-pr="dataDo" type="date" value="${esc(R.dataDo)}"></div>
     <div class="f w2"><label>Nadawca (klient)</label><select data-pr="senderK">${sOpts}</select></div>
     <div class="f w4"><label>Uwagi</label><input data-pr="uwagi" value="${esc(R.uwagi)}"></div></div>
    <div class="sec" style="margin-top:10px"><h3>Nośniki (${R.nw.length})${R.adr.length?` · <span style="color:var(--adr)">ADR: ${R.adr.map(a=>esc(a.un)).join(", ")}</span>`:""}</h3>
    ${R.nw.length?`<div class="tw"><table><thead><tr><th>#</th><th>Typ</th><th>Waga (kg)</th><th>Dł.</th><th>Szer.</th><th>Wys.</th></tr></thead><tbody>${R.nw.map((n,i)=>`<tr data-pn="${i}"><td class="ix">${i+1}</td>${["typ","waga","dl","sz","wys"].map(f=>`<td${f==="typ"?' class="typ"':""}>${f==="typ"?`<button type="button" class="pmini" data-pmini tabindex="-1" title="Wybierz typ nośnika">${palletSvg(n.typ,n.dl,n.sz,n.wys,"mini")}</button>`:""}<input data-pnf="${f}" value="${esc(f==="waga"?nwWaga(n):n[f])}"${f==="typ"?' data-typ role="combobox" aria-expanded="false" aria-controls="ppick" autocomplete="off" style="min-width:140px"':' class="num-in" style="min-width:60px"'}></td>`).join("")}</tr>`).join("")}</tbody></table></div>`:`<div class="note">Nie znaleziono liczby palet/kartonów – nośniki zostaną bez zmian.</div>`}</div>
    ${R.notes.length?`<ul class="pnotes">${R.notes.map(n=>`<li>${esc(n)}</li>`).join("")}</ul>`:""}`;
}
function openPaste(target){
  pasteTarget=target; pasteRes=parseMail("");
  const s=target&&S.ships.find(x=>x.k===target);
  modal(s?`Wklej z maila – ${s.nrwz||"przesyłka"}`:"Nowa przesyłka z maila",
    `<div class="paste">
      <div><label class="note">Wklej treść maila ze zleceniem</label><textarea id="pText" placeholder="Wklej tutaj treść maila (Ctrl+V)…"></textarea></div>
      <div><div class="note" style="margin-bottom:6px">Rozpoznane dane – popraw, jeśli trzeba. Złote pola nie zostały rozpoznane.</div><div id="pPrev">${pastePreviewHtml(pasteRes)}</div></div>
    </div>`,
    [["Anuluj"],[s?"Wstaw do przesyłki":"Utwórz przesyłkę","pri",()=>{ const t=$("#pText").value.trim(); if(!t){ toast("Najpierw wklej treść maila"); return false; } applyPaste(); }]]);
  $("#modal .box").classList.add("wide");
  const ta=$("#pText"); let tm=null;
  ta.addEventListener("input",()=>{ clearTimeout(tm); tm=setTimeout(()=>{ pasteRes=parseMail(ta.value); $("#pPrev").innerHTML=pastePreviewHtml(pasteRes); markAll($("#pPrev")); },150); });
  setTimeout(()=>ta.focus(),30);
}
function readPreview(){
  const R=pasteRes;
  document.querySelectorAll("#pPrev [data-pf]").forEach(i=>R.p2[i.dataset.pf]=i.value.trim());
  document.querySelectorAll("#pPrev [data-pr]").forEach(i=>R[i.dataset.pr]=i.value.trim());
  document.querySelectorAll("#pPrev [data-pn]").forEach(tr=>{ const n=R.nw[+tr.dataset.pn]; tr.querySelectorAll("[data-pnf]").forEach(i=>{ const v=i.value.trim(); if(i.dataset.pnf==="waga"){ n.netto=v; n.brutto=v; } else n[i.dataset.pnf]=v; }); });
  return R;
}
function applyPaste(){
  const R=readPreview();
  let s=pasteTarget&&S.ships.find(x=>x.k===pasteTarget), isNew=false;
  if(!s){ const blank=S.ships.length===1&&(x=>!x.p2.nazwa&&!x.senderK&&!x.nrzam&&x.nw.every(n=>!n.typ&&!n.netto&&!n.brutto))(S.ships[0]);
    if(blank){ s=S.ships[0]; s.nw=[]; } else { s=newShip(); s.nw=[]; S.ships.push(s); } isNew=true; }
  for(const f in R.p2) if(R.p2[f]) s.p2[f]=R.p2[f];
  if(!s.p2.kraj) s.p2.kraj="PL";
  if(R.nrzam) s.nrzam=R.nrzam;
  if(R.dataDo) s.dataDo=R.dataDo;
  if(R.uwagi) s.uwagi = s.uwagi&&!s.uwagi.includes(R.uwagi) ? s.uwagi+"; "+R.uwagi : R.uwagi;
  if(R.senderK){ s.senderK=R.senderK; s.fixedNr=false; delete s.p3fixed; }
  if(R.nw.length){
    const blankOnly = s.nw.length && s.nw.every(n=>!n.typ&&!n.netto&&!n.brutto);
    if(blankOnly) s.nw=[];
    for(const n of R.nw) s.nw.push(freshNumbers({...emptyNw(),...n,k:uid()}));
  }
  if(!s.nw.length) s.nw.push(newNw());
  for(const a of R.adr) s.adr.push({...a,k:uid()});
  ensureRecipientKod(s); rememberParty(s.p2); refreshBookList();
  showTab("ships"); render(); focusShip(s.k); save();
  toast(isNew?"Utworzono przesyłkę z maila – sprawdź podświetlone pola":"Wstawiono dane z maila – sprawdź podświetlone pola");
}
$("#bPaste").onclick=()=>openPaste(null);

// ---------- import ----------
// Some .xls writers store WINDOW2 under record id 0x0023 instead of 0x023E, which makes SheetJS fail.
// On failure, fix such records in the Workbook stream and try again.
function readWorkbookSafe(ab){
  try{ return XLSX.read(ab,{type:"array"}); }
  catch(err){
    const cfb=XLSX.CFB.read(new Uint8Array(ab),{type:"array"}); const e=XLSX.CFB.find(cfb,"Workbook")||XLSX.CFB.find(cfb,"Book"); if(!e) throw err;
    const d=e.content; let i=0;
    while(i+4<=d.length){ const t=d[i]|d[i+1]<<8, l=d[i+2]|d[i+3]<<8; if(t===0x0023&&l===18){ d[i]=0x3E; d[i+1]=0x02; } if(t===0&&l===0) break; i+=4+l; }
    return XLSX.read(XLSX.CFB.write(cfb,{type:"array"}),{type:"array"});
  }
}
$("#bImport").onclick=()=>$("#fImport").click();
$("#fImport").onchange=async e=>{
  const f=e.target.files[0]; e.target.value=""; if(!f) return;
  if(typeof XLSX==="undefined"){ toast("Brak biblioteki Excela – sprawdź internet."); return; }
  try{
    const wb=readWorkbookSafe(await f.arrayBuffer());
    const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:""});
    const ships=parseRows(aoa);
    if(!ships.length){ toast("Nie znaleziono przesyłek w pliku"); return; }
    modal("Dopisać przesyłki z pliku?",`<p>W pliku jest <b>${ships.length}</b> przesyłek. Zostaną dopisane do bieżącej listy i zobaczą je wszyscy.</p>`,[["Anuluj"],["Dopisz","pri",()=>{
      ships.forEach((s,i)=>{ s._import=true; s.c=Date.now()+i; s.cb=userName; rememberParty(s.p2); }); S.ships.push(...ships); refreshBookList(); addSendersFrom(ships);
      showTab("ships"); save(); toast(`Dopisano ${ships.length} przesyłek`); }]]);
  }catch(err){ console.error(err); toast("Nie udało się odczytać pliku"); }
};
function parseRows(aoa){
  if(!aoa.length) return [];
  const H=aoa[0].map(x=>String(x).trim()); const ix=c=>H.indexOf(c);
  if(ix("Rodzaj_pozycji")<0||ix("Nr_WZ")<0) return [];
  const g=(r,c)=>{ const i=ix(c); if(i<0) return ""; let v=r[i]; if(v==null) return ""; if(typeof v==="number") return String(Math.round(v*1e6)/1e6); return String(v); };
  const ships=[]; let cur=null, curKey=null;
  for(const r of aoa.slice(1)){
    const typ=g(r,"Rodzaj_pozycji").trim(); if(!typ) continue;
    const key=g(r,"Id_WZ")+"|"+g(r,"Nr_WZ");
    if(key!==curKey){
      curKey=key;
      cur={k:uid(),collapsed:true,fixedNr:true,nrwz:g(r,"Nr_WZ"),id:g(r,"Id_WZ"),nrzam:g(r,"Numer_zamówienia"),dataWyst:g(r,"Data_wystawienia_WZ"),dataReal:"",sposob:g(r,"Sposób_dostawy"),dataOd:"",dataDo:"",zakres:"",priorytet:"",pietrowanie:"",uslugi:"",sentNr:"",sentKlucz:"",sentData:"",uwagi:g(r,"Uwagi"),
        p1:emptyParty(),p2:emptyParty(),p3fixed:emptyParty(),p4:emptyParty(),senderK:null,showPayer:false,nw:[],adr:[]};
      for(const p of [cur.p1,cur.p2,cur.p3fixed,cur.p4]) p.kraj="";
      ships.push(cur);
    }
    if(["1","2","3","4"].includes(typ)){
      const p= typ==="3"?cur.p3fixed:cur["p"+typ]; for(const f in PARTY_COLS) p[f]=g(r,PARTY_COLS[f]); p._uwRaw=g(r,"Uwagi");
      if(typ==="1"){ cur.dataReal=g(r,"Data_realizacji_WZ"); cur.dataOd=g(r,"Data_od"); cur.dataDo=g(r,"Data_do"); cur.zakres=g(r,"Zakres_godzinowy"); cur.priorytet=g(r,"Priorytet_wysyłki"); cur.pietrowanie=g(r,"Piętrowanie"); cur.uslugi=g(r,"Usługi"); cur.sentNr=g(r,"SENT_nr"); cur.sentKlucz=g(r,"SENT_klucz"); cur.sentData=g(r,"SENT_data_obowiązywania"); cur.uwagi=g(r,"Uwagi"); }
    } else if(typ==="5"){ const n=emptyNw(); for(const f in NW_COLS) n[f]=g(r,NW_COLS[f]); n._uwRaw=g(r,"Uwagi"); cur.nw.push(n); }
    else if(typ==="6"){ const a=emptyAdr(); for(const f in ADR_COLS) a[f]=g(r,ADR_COLS[f]); a._ptsTouched=true; cur.adr.push(a); }
  }
  for(const s of ships){
    for(const o of [s.p1,s.p2,s.p3fixed,s.p4,...s.nw]){ if(o._uwRaw!==undefined && o._uwRaw!==s.uwagi) o._uw=o._uwRaw; delete o._uwRaw; }
    // link to a known sender (or add one, using the prefix of its WZ number as the short code)
    s.senderK=matchSender(s.p3fixed,S.senders,s.nrwz);
  }
  return ships;
}
function addSendersFrom(ships){
  for(const s of ships){
    let k=matchSender(s.p3fixed,S.senders,s.nrwz);
    const m=/^WZ\/+([A-Z0-9]+)\/+(\d+)\//.exec(s.nrwz);
    if(!k && (s.p3fixed.nazwa||s.p3fixed.kod)){ const x={k:uid(),skrot:m?normSkrot(m[1]):"",...s.p3fixed}; delete x._uw; S.senders.push(x); k=x.k; }
    s.senderK=k;
    if(k) raiseNum(senderBy(k),s.nrwz);
  }
}


// ---------- highlight empty (still-to-fill) fields ----------
function markBlank(el){ if(!el||el.readOnly||el.type==="checkbox"||el.type==="file"||el.id==="sFilter"||el.id==="rFilter"||el.id==="aFilter"||el.id==="mNum"||el.closest("#auth,.noblank")) return; el.classList.toggle("blank", !String(el.value||"").trim()); }
function markAll(root){ (root||document).querySelectorAll("input,select,textarea").forEach(markBlank); }
document.addEventListener("input",e=>markBlank(e.target),true);
document.addEventListener("change",e=>markBlank(e.target),true);
new MutationObserver(ms=>{ for(const m of ms) for(const n of m.addedNodes) if(n.nodeType===1) markAll(n); }).observe(document.body,{childList:true,subtree:true});
// re-render after changes from other people, but never under the cursor of someone typing
function editingNow(){ const a=document.activeElement; return a && a!==document.body && a.matches && a.matches("input,textarea,select") && !a.closest("#modal"); }
function refreshUI(){
  if($("#modal").classList.contains("on")){ pendingUI=true; return; }
  const a=editingNow()?document.activeElement:null;
  if(curTab==="ships"){
    const card=a&&a.closest("[data-ship]");
    if(card && S.ships.some(s=>s.k===card.dataset.ship)){ reconcileShips(card); pendingUI=true; return; }
    pendingUI=false; render(); return;
  }
  if(a && a.closest("#sList,#rList")){ pendingUI=true; return; }
  pendingUI=false; showTab(curTab,true);
}
// Re-draw every shipment card except the one being edited (moving or replacing it would drop the cursor).
function reconcileShips(card){
  computeNumbers();
  const tmp=document.createElement("div"); tmp.innerHTML=S.ships.map(shipHtml).join("");
  const L=$("#list"); [...L.children].forEach(ch=>{ if(ch!==card) ch.remove(); });
  let before=true;
  for(const n of [...tmp.children]){ if(n.dataset.ship===card.dataset.ship){ before=false; continue; } if(before) L.insertBefore(n,card); else L.appendChild(n); }
  const now=S.ships.find(s=>s.k===card.dataset.ship), t2=document.createElement("div"); t2.innerHTML=shipHtml(now,0);
  const A=[...card.querySelectorAll("input,select,textarea")], B=[...t2.querySelectorAll("input,select,textarea")];
  if(A.length===B.length) A.forEach((el,i)=>{ if(el!==document.activeElement && el.value!==B[i].value) el.value=B[i].value; });
  updateShipLight(now,card); markAll(card);
  const i=S.ships.findIndex(s=>s.k===card.dataset.ship); const num=card.querySelector(".shead .num"); if(num) num.textContent=i+1;
  $("#addbar").style.display=""; refreshNumbersDom(); stats();
}
document.addEventListener("focusout",()=>setTimeout(()=>{ if(pendingUI && !editingNow() && !$("#modal").classList.contains("on")) refreshUI(); },150));

// ---------- init ----------
$("#dlUn").innerHTML=SEED.adr.map(a=>`<option value="${esc(a.un)}">${esc(a.nazwa)}</option>`).join("");
