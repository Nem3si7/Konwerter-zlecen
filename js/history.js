"use strict";
// ---------- history of a shipment ----------
const ACT={create:"utworzył(a) zlecenie",import:"dodał(a) z pliku",edit:"zmienił(a)",export:"wyeksportował(a) do Excela",restore:"przywrócił(a) z archiwum",delete:"usunął/usunęła",undelete:"przywrócił(a) z usuniętych",revert:"przywrócił(a) wcześniejszą wersję"};
const ORDER_LABELS={id:"Id_WZ",nrwz:"Nr WZ",...Object.fromEntries(HEAD_SHOW.map(x=>[x[0],x[1]])),zakres:"Zakres godzinowy",pietrowanie:"Piętrowanie",uslugi:"Usługi",sentNr:"SENT nr",sentKlucz:"SENT klucz",sentData:"SENT data"};
const P_LABELS=Object.fromEntries(PARTY_FIELDS.map(x=>[x[0],x[1]])), PARTIES={p2:"Odbiorca",p1:"Zleceniodawca",p4:"Płatnik"};
const NWL={nr:"nr nośnika",nrd:"nr dodatkowy",typ:"typ",waga:"waga",dl:"długość",sz:"szerokość",wys:"wysokość"}, ADRL=Object.fromEntries(ADR_SHOW.map(x=>[x[0],x[1].toLowerCase()]));
const nwText=n=>[n.typ||"nośnik",nwWaga(n)?nwWaga(n)+" kg":"",[n.dl,n.sz,n.wys].filter(Boolean).join("×")].filter(Boolean).join(", "), adrText=a=>[a.un?"UN "+a.un:"ADR",a.nazwa].filter(Boolean).join(" ");
const senderName=k=>{ if(!k) return ""; const x=senderBy(k); return x?senderLabel(x):"(usunięty nadawca)"; };
// Differences between two stored versions as [label, before, after]
function diffOrder(a,b){
  const D=[], add=(l,x,y)=>{ x=String(x??""); y=String(y??""); if(x!==y) D.push([l,x,y]); };
  add("Nadawca",senderName(a.senderK),senderName(b.senderK)); for(const f in ORDER_LABELS) add(ORDER_LABELS[f],a[f],b[f]);
  for(const p in PARTIES) for(const f in P_LABELS) add(PARTIES[p]+" · "+P_LABELS[f],(a[p]||{})[f],(b[p]||{})[f]);
  for(const [c,L,txt,name] of [["nw",NWL,nwText,"Nośnik"],["adr",ADRL,adrText,"ADR"]]){ const A=a[c]||[], B=b[c]||[], v=(n,f)=>c==="nw"&&f==="waga"?nwWaga(n):n[f];
    A.forEach((n,i)=>{ if(!B.some(m=>m.k===n.k)) D.push([`${name} ${i+1} usunięty`,txt(n),""]); });
    B.forEach((m,i)=>{ const n=A.find(x=>x.k===m.k); if(!n) D.push([`${name} ${i+1} dodany`,"",txt(m)]); else for(const f in L) add(`${name} ${i+1} · ${L[f]}`,v(n,f),v(m,f)); }); }
  return D;
}
const when=t=>t&&t.toDate?t.toDate().toLocaleString("pl-PL",{dateStyle:"short",timeStyle:"short"}):"przed chwilą";
// Saves made by one person within 10 minutes are shown as one entry.
function groupHistory(H){ const G=[]; for(const h of H){ const g=G[G.length-1], ms=x=>x&&x.toMillis?x.toMillis():Date.now(); if(g&&h.action==="edit"&&["edit","create"].includes(g.action)&&g.uid===h.uid&&ms(h.at)-ms(g.at)<6e5){ g.last=h; g.at=h.at; } else G.push({action:h.action,uid:h.uid,name:h.name,at:h.at,prev:g?g.last:null,last:h}); } return G; }
async function openHistory(k){
  modal("Historia zlecenia",`<p class="note">Wczytuję…</p>`,[["Zamknij","pri"]]); $("#modal .box").classList.add("wide");
  if(srv.has(k)) await flush();
  let H; try{ H=(await FB.getDocs(FB.query(col("history"),FB.where("order","==",k)))).docs.map(d=>d.data()).sort((a,b)=>a.rev-b.rev); }catch(e){ console.error(e); $("#mBody").innerHTML="<p>Nie udało się wczytać historii – sprawdź połączenie.</p>"; return; }
  if(!H.length){ $("#mBody").innerHTML="<p>To zlecenie nie ma jeszcze zapisanej historii.</p>"; return; }
  const G=groupHistory(H), end=JSON.parse(H[H.length-1].d), open=srv.has(k); $("#mTitle").textContent="Historia zlecenia"+(end.nrwz?" "+end.nrwz:end.p2.nazwa?" – "+end.p2.nazwa:"");
  $("#mBody").innerHTML=`<div class="hist">${G.map((g,i)=>{ const D=g.prev?diffOrder(JSON.parse(g.prev.d),JSON.parse(g.last.d)):[]; const now=JSON.parse(g.last.d); if(g.action==="edit"&&!D.length) return "";
    return `<div class="hrow"><div class="hh"><b>${esc(g.name)}</b> ${ACT[g.action]||esc(g.action)} <span class="note">${esc(when(g.at))}</span>${open&&i<G.length-1?`<button class="btn sm" data-rev="${g.last.rev}" title="Zlecenie wróci do stanu z tej chwili">Przywróć tę wersję</button>`:""}</div>
      ${D.length?`<table>${D.map(([l,x,y])=>`<tr><td>${esc(l)}</td><td class="old">${esc(x)||"<i>puste</i>"}</td><td>→</td><td class="new">${esc(y)||"<i>puste</i>"}</td></tr>`).join("")}</table>`:!g.prev?`<div class="note">${esc([senderName(now.senderK),now.p2.nazwa&&"do: "+now.p2.nazwa,(now.nw||[]).length+" noś."].filter(Boolean).join(" · "))}</div>`:""}</div>`; }).reverse().join("")}</div>`;
  $("#mBody").onclick=e=>{ const b=e.target.closest("[data-rev]"); if(!b) return; const h=H.find(x=>x.rev===+b.dataset.rev);
    confirmBox("Przywrócić tę wersję?",`<p>Zlecenie wróci do stanu z <b>${esc(when(h.at))}</b> (${esc(h.name)}). Obecna wersja zostanie w historii.</p>`,"Przywróć",()=>{ revert(k,JSON.parse(h.d)); }); };
}
async function revert(k,d){ const s=S.ships.find(x=>x.k===k); if(!s) return toast("Tego zlecenia nie ma już na liście."); const keep={fixedNr:s.fixedNr,nrwz:s.nrwz,p3fixed:s.p3fixed,senderK:s.fixedNr?s.senderK:d.senderK};
  fill(s,{...d,...keep}); if(s.senderK&&!senderBy(s.senderK)) s.senderK=null; try{ await saveOrder(s,"revert"); toast("Przywrócono wcześniejszą wersję"); }catch(e){ console.error(e); scheduleFlush(3000); toast("Brak połączenia – zmiana zapisze się, gdy wróci."); } render(); }
async function renderHistoryTab(){
  const L=$("#hList"); if(!L.innerHTML) L.innerHTML=`<div class="empty">Wczytuję…</div>`;
  try{ const H=(await FB.getDocs(FB.query(col("history"),FB.orderBy("at","desc"),FB.limit(150)))).docs.map(d=>d.data()), R=[];
    for(const h of H){ const p=R[R.length-1]; if(p&&p.order===h.order&&p.uid===h.uid&&h.action==="edit"&&p.action==="edit") continue; if(p&&p.order===h.order&&p.uid===h.uid&&h.action==="create"&&p.action==="edit") p.action="create"; else R.push({...h}); }
    L.innerHTML=R.length?`<div class="tw"><table class="roomy"><thead><tr><th>Kiedy</th><th>Kto</th><th>Co</th><th>Nr WZ</th><th>Nadawca</th><th>Odbiorca</th><th></th></tr></thead><tbody>${R.map(h=>{ const d=JSON.parse(h.d), x=senderBy(d.senderK); return `<tr><td>${esc(when(h.at))}</td><td><b>${esc(h.name)}</b></td><td>${ACT[h.action]||esc(h.action)}</td><td class="wzbox">${esc(d.nrwz||"—")}</td><td>${esc(x?x.skrot:"")}</td><td>${esc(d.p2.nazwa||"")}</td><td class="a"><button class="btn sm" data-ho="${esc(h.order)}">Szczegóły</button></td></tr>`; }).join("")}</tbody></table></div>`:`<div class="empty">Nie ma jeszcze żadnych zmian.</div>`;
  }catch(e){ console.error(e); L.innerHTML=`<div class="empty">Nie udało się wczytać historii – sprawdź połączenie.</div>`; }
}
$("#hList").addEventListener("click",e=>{ const b=e.target.closest("[data-ho]"); if(b) openHistory(b.dataset.ho); });
$("#bHistRefresh").onclick=renderHistoryTab;

// ---------- Archiwum ----------
const aOpen=new Set(); let trash=null;
const itemRow=(i,b)=>`<tr data-as="${esc(i.k)}"><td class="wzbox">${esc(i.nrwz||"—")}</td><td>${esc(i.nrzam)}</td><td>${esc(i.nad)}</td><td>${esc(i.odb)}</td><td>${esc(i.miasto)}</td><td>${esc(i.n)}</td><td>${fmt(i.kg||0)} kg</td><td class="a"><button class="btn sm" data-act="aHist">Historia</button> <button class="btn sm" data-act="${b?"aRestore":"tRestore"}">Przywróć</button></td></tr>`;
const itemTable=(L,b)=>`<div class="tw"><table class="roomy"><thead><tr><th>Nr WZ</th><th>Nr zamówienia</th><th>Nadawca</th><th>Odbiorca</th><th>Miasto</th><th>Nośniki</th><th>Waga</th><th></th></tr></thead><tbody>${L.map(i=>itemRow(i,b)).join("")}</tbody></table></div>`;
function renderArchive(){
  $("#bTrash").textContent=trash?"← Wróć do archiwum":"Usunięte"; const L=$("#aList"), q=$("#aFilter").value.trim().toLowerCase(), hit=i=>[i.nrwz,i.nrzam,i.nad,i.odb,i.miasto].join(" ").toLowerCase().includes(q);
  if(trash){ const T=trash.filter(hit); L.innerHTML=T.length?itemTable(T,false):`<div class="empty">${trash.length?"Brak wyników.":"Nie ma usuniętych przesyłek."}</div>`; return; }
  const B=S.archive.map(b=>({b,items:!q||b.name.toLowerCase().includes(q)?b.items:b.items.filter(hit)})).filter(x=>x.items.length);
  L.innerHTML=(B.length?B.map(({b,items})=>{ const open=aOpen.has(b.k)||!!q, n=b.items.reduce((a,i)=>a+i.n,0), kg=b.items.reduce((a,i)=>a+(i.kg||0),0);
    return `<div class="abatch" data-ab="${esc(b.k)}"><div class="ahead"><button class="btn icon" data-act="aToggle" title="Pokaż / ukryj przesyłki">${open?"▾":"▸"}</button><span class="aname">${esc(b.name)}</span><span class="meta">${esc(new Date(b.date).toLocaleString("pl-PL",{dateStyle:"short",timeStyle:"short"}))} · ${esc(b.by)} · ${b.items.length} przes. · ${n} noś. · ${fmt(kg)} kg</span><span class="sp"></span>
      <button class="btn sm" data-act="aDownload">Pobierz ponownie</button> <button class="btn sm" data-act="aRestoreAll">Przywróć wszystkie</button> <button class="btn sm del" data-act="aDel">Usuń</button></div>${open?itemTable(items,true):""}</div>`; }).join("")
    :`<div class="empty">${S.archive.length?"Brak wyników"+(archiveMore?" wśród wczytanych plików.":"."):"Archiwum jest puste. Przesyłki trafią tu po wygenerowaniu pliku Excel."}</div>`)+(archiveMore?`<div class="addbar"><button class="btn" data-act="aMore">Wczytaj starsze pliki</button></div>`:""); stats();
}
$("#aFilter").addEventListener("input",renderArchive);
async function loadTrash(){ trash=(await loadOrders(FB.query(col("orders"),FB.where("status","==","deleted")))).sort((a,b)=>((b.x.at&&b.x.at.toMillis())||0)-((a.x.at&&a.x.at.toMillis())||0)).map(({s})=>summary(s.k,s,normSkrot((senderBy(s.senderK)||{}).skrot))); }
$("#bTrash").onclick=async()=>{ if(trash) trash=null; else try{ await loadTrash(); }catch(e){ console.error(e); toast("Nie udało się wczytać – sprawdź połączenie."); } renderArchive(); };
$("#aList").addEventListener("click",async e=>{ const btn=e.target.closest("[data-act]"); if(!btn) return; const act=btn.dataset.act, k=(btn.closest("[data-as]")||{dataset:{}}).dataset.as, be=btn.closest("[data-ab]"), b=be&&S.archive.find(x=>x.k===be.dataset.ab);
  const go=async(keys,to,a,msg)=>{ try{ const n=await moveOrders(keys,to,a); toast(n?msg:"Ktoś zrobił to już wcześniej."); if(trash) await loadTrash(); renderArchive(); }catch(x){ console.error(x); toast("Nie udało się – sprawdź połączenie."); } };
  if(act==="aMore"){ archiveLimit+=100; watchArchive(); }
  if(act==="aHist") openHistory(k);
  if(act==="tRestore") go([k],"open","undelete","Przywrócono do zakładki Przesyłki");
  if(!b) return; const keys=b.items.map(i=>i.k);
  if(act==="aToggle"){ aOpen.has(b.k)?aOpen.delete(b.k):aOpen.add(b.k); renderArchive(); }
  if(act==="aRestore") go([k],"open","restore","Przywrócono do zakładki Przesyłki (numer WZ bez zmian)");
  if(act==="aRestoreAll") confirmBox("Przywrócić wszystkie przesyłki z tego pliku?",`<p>${esc(b.name)} – ${keys.length} przes.</p><p class="note">Wrócą do zakładki Przesyłki z tymi samymi numerami WZ.</p>`,"Przywróć",()=>{ go(keys,"open","restore","Przywrócono przesyłki do zakładki Przesyłki"); });
  if(act==="aDel") confirmBox("Usunąć ten plik z archiwum?",`<p><b>${esc(b.name)}</b> – ${keys.length} przes.</p><p class="note">Przesyłki przejdą do „Usunięte” i będzie można je stamtąd przywrócić. Ich numery nie zostaną użyte ponownie.</p>`,"Usuń",()=>{ go(keys,"deleted","delete","Usunięto"); });
  if(act==="aDownload") try{ const L=await loadOrders(FB.query(col("orders"),FB.where("batch","==",b.k))), M=new Map(L.filter(o=>o.x.status==="archived").map(o=>[o.s.k,o.s])); saveExcel(keys.map(x=>M.get(x)).filter(Boolean),b.name); toast("Pobrano ponownie "+b.name); }catch(x){ console.error(x); toast("Nie udało się pobrać – sprawdź połączenie."); }
});
