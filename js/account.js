"use strict";
// ---------- signing in, accounts, "Administracja" ----------
// Firebase identifies people by e-mail, so a user name is turned into an internal address nobody can write to.
// After an admin sets a new password the person gets a fresh internal account (gen 2, 3…); the old one is locked.
const LOGIN_DOMAIN="wz-edytor.example.com";
const normLogin=v=>String(v||"").trim().toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const loginOk=v=>/^[a-z0-9][a-z0-9._-]{2,29}$/.test(v);
const mailFor=(login,gen)=>`${login}${gen>1?"+"+gen:""}@${LOGIN_DOMAIN}`;
let auth=null, USERS=[], unMe=null, busy=false;
const PW_MIN=8;
const newPassword=()=>{ const A="abcdefghijkmnpqrstuvwxyz23456789"; return [0,1,2].map(()=>[...Array(4)].map(()=>A[rnd(0,A.length)]).join("")).join("-"); };

function authScreen(html){ document.body.classList.add("locked"); closeModal(); $("#auth").innerHTML=`<form class="abox" autocomplete="on"><div class="amark">${brandMark()}</div><h1>Edytor przesyłek WZ</h1>${html}<div class="aerr" id="aErr"></div></form>`; const i=$("#auth input"); if(i) i.focus(); }
const authErr=m=>{ const e=$("#aErr"); if(e) e.textContent=m||""; };
function onAuthSubmit(fn){ const f=$("#auth form"); f.onsubmit=async e=>{ e.preventDefault(); if(busy) return; busy=true; authErr(""); const b=f.querySelector(".btn.pri"); b.disabled=true;
  try{ await fn(f.elements); }catch(x){ console.error(x); authErr(errText(x)); } busy=false; b.disabled=false; }; }
const errText=e=>typeof e==="string"?e:({"auth/invalid-credential":"Nieprawidłowy login lub hasło.","auth/wrong-password":"Nieprawidłowe hasło.","auth/user-not-found":"Nieprawidłowy login lub hasło.","auth/too-many-requests":"Za dużo prób. Odczekaj kilka minut i spróbuj ponownie.","auth/network-request-failed":"Brak połączenia z internetem.","auth/weak-password":"Hasło jest za słabe.","auth/operation-not-allowed":"W Firebase nie włączono logowania „E-mail/hasło” (instrukcja, krok 2).","auth/configuration-not-found":"W Firebase nie włączono logowania „E-mail/hasło” (instrukcja, krok 2).","permission-denied":"Baza odmówiła dostępu. Sprawdź, czy opublikowano reguły z pliku firestore.rules (instrukcja, krok 3).","unavailable":"Brak połączenia z bazą danych."}[e.code]||"Coś poszło nie tak ("+(e.code||e.message)+").");
const fld=(name,label,attrs)=>`<label>${label}<input name="${name}" ${attrs||""} required></label>`;

function showLogin(msg){
  authScreen(`${fld("login","Nazwa użytkownika",'autocomplete="username" autocapitalize="none" spellcheck="false"')}${fld("pw","Hasło",'type="password" autocomplete="current-password"')}
    <label class="ck"><input type="checkbox" name="stay"> Nie wylogowuj mnie na tym komputerze</label><button class="btn pri big">Zaloguj</button><p class="note">Nie pamiętasz hasła? Nowe ustawi administrator.</p>`);
  authErr(msg);
  onAuthSubmit(async f=>{ const login=normLogin(f.login.value); if(!loginOk(login)) throw "Nieprawidłowy login lub hasło.";
    const sn=await FB.getDoc(ref("logins",login)); if(!sn.exists()) throw "Nieprawidłowy login lub hasło.";
    await FB.setPersistence(auth,f.stay.checked?FB.browserLocalPersistence:FB.browserSessionPersistence);
    await FB.signInWithEmailAndPassword(auth,mailFor(login,sn.data().gen),f.pw.value); });
}
let bootstrapping=false;
function showSetup(){
  authScreen(`<p>Pierwsze uruchomienie. Załóż konto <b>administratora</b> – pozostałe konta utworzysz potem w zakładce Administracja.</p>${fld("name","Imię i nazwisko (widoczne w historii)",'maxlength="60" autocomplete="name"')}${fld("login","Nazwa użytkownika",'autocomplete="username" autocapitalize="none" spellcheck="false"')}${fld("pw",`Hasło (co najmniej ${PW_MIN} znaków)`,'type="password" autocomplete="new-password"')}${fld("pw2","Powtórz hasło",'type="password" autocomplete="new-password"')}<button class="btn pri big">Załóż konto</button>`);
  onAuthSubmit(async f=>{ const login=normLogin(f.login.value), name=f.name.value.trim(); if(!loginOk(login)) throw "Login: 3–30 znaków – litery bez polskich znaków, cyfry, kropka, myślnik."; if(f.pw.value.length<PW_MIN) throw `Hasło musi mieć co najmniej ${PW_MIN} znaków.`; if(f.pw.value!==f.pw2.value) throw "Hasła nie są takie same.";
    bootstrapping=true; try{ let c; try{ c=await FB.createUserWithEmailAndPassword(auth,mailFor(login,1),f.pw.value); }catch(e){ if(e.code!=="auth/email-already-in-use") throw e; c=await FB.signInWithEmailAndPassword(auth,mailFor(login,1),f.pw.value); }
      const w=FB.writeBatch(db), at=FB.serverTimestamp(); w.set(ref("users",c.user.uid),{login,name,role:"admin",active:true,mustChange:false,at}); w.set(ref("logins",login),{gen:1}); w.set(ref("meta","setup"),{uid:c.user.uid,at}); await w.commit();
    }finally{ bootstrapping=false; } enter(auth.currentUser); });
}
// Follow the signed-in person's own record: no record or a locked one = no access.
function enter(u){
  if(unMe){ unMe(); unMe=null; } if(!u) return (!me&&$("#auth [name=login]"))?undefined:leaveApp();
  unMe=FB.onSnapshot(ref("users",u.uid),sn=>{ const x=sn.exists()?sn.data():null;
    if(!x||!x.active){ const m="To konto jest zablokowane. Skontaktuj się z administratorem."; leaveApp(m); FB.signOut(auth); return; }
    if(x.mustChange) return showForced(u,x);
    const first=!me||me.uid!==u.uid||me.role!==x.role; me={uid:u.uid,login:x.login,name:x.name,role:x.role}; userName=me.name;
    $("#bMe").textContent=me.name; document.querySelectorAll("[data-admin]").forEach(e=>e.hidden=me.role!=="admin"); document.body.classList.remove("locked"); $("#auth").innerHTML="";
    if(first){ if(curTab==="admin") curTab="ships"; startData(); showTab(curTab); } },
    e=>{ console.error(e); if(!me) authScreen(`<p>${esc(errText(e))}</p>`); });
}
let leaveMsg="";
function leaveApp(msg){ if(msg) leaveMsg=msg; if(unMe){ unMe(); unMe=null; } if(me||unsub.length){ me=null; stopData(); render(); } me=null; showLogin(leaveMsg); leaveMsg=""; }
async function setOwnPassword(u,x,old,pw,pw2){ if(pw.length<PW_MIN) throw `Hasło musi mieć co najmniej ${PW_MIN} znaków.`; if(pw!==pw2) throw "Nowe hasła nie są takie same."; if(pw===old) throw "Nowe hasło musi być inne niż obecne.";
  await FB.reauthenticateWithCredential(u,FB.EmailAuthProvider.credential(u.email,old)); await FB.updatePassword(u,pw); if(x.mustChange) await FB.updateDoc(ref("users",u.uid),{mustChange:false}); }
function showForced(u,x){ if($("#auth [name=old]")) return;
  authScreen(`<p>Witaj, <b>${esc(x.name)}</b>. Ustaw własne hasło – to od administratora jest jednorazowe.</p>${fld("old","Hasło od administratora",'type="password" autocomplete="current-password"')}${fld("pw",`Nowe hasło (co najmniej ${PW_MIN} znaków)`,'type="password" autocomplete="new-password"')}${fld("pw2","Powtórz nowe hasło",'type="password" autocomplete="new-password"')}<button class="btn pri big">Zapisz i wejdź</button>`);
  onAuthSubmit(f=>setOwnPassword(u,x,f.old.value,f.pw.value,f.pw2.value)); }

$("#bMe").onclick=()=>modal("Twoje konto",`<p><b>${esc(me.name)}</b><br><span class="note">Login: ${esc(me.login)} · ${me.role==="admin"?"administrator":"użytkownik"}</span></p>
  <div class="noblank grid" style="grid-template-columns:1fr"><div class="f"><label>Obecne hasło</label><input id="pOld" type="password" autocomplete="current-password"></div><div class="f"><label>Nowe hasło (co najmniej ${PW_MIN} znaków)</label><input id="pNew" type="password" autocomplete="new-password"></div><div class="f"><label>Powtórz nowe hasło</label><input id="pNew2" type="password" autocomplete="new-password"></div></div><div class="aerr" id="pErr"></div>`,
  [["Wyloguj","",()=>{ signOutSafe(); }],["Zmień hasło","",()=>{ $("#pErr").textContent=""; setOwnPassword(auth.currentUser,{},$("#pOld").value,$("#pNew").value,$("#pNew2").value).then(()=>{ closeModal(); toast("Hasło zmienione"); },e=>{ $("#pErr").textContent=errText(e); }); return false; }],["Zamknij","pri"]]);
async function signOutSafe(){ if(unsaved()&&!await flush()) return modal("Niezapisane zmiany","<p>Ostatnie zmiany nie zostały jeszcze zapisane w bazie. Po wylogowaniu przepadną.</p>",[["Zostań","pri"],["Wyloguj mimo to","",()=>{ FB.signOut(auth); }]]); FB.signOut(auth); }

// ---------- Administracja ----------
// A second, temporary connection creates the account, so the admin stays signed in.
async function makeAccount(login,gen,pw){ const app=FB.initializeApp(window.FIREBASE_CONFIG,"new"+Date.now()), a=FB.getAuth(app);
  try{ await FB.setPersistence(a,FB.inMemoryPersistence); for(;;gen++){ try{ const c=await FB.createUserWithEmailAndPassword(a,mailFor(login,gen),pw); await FB.signOut(a); return {uid:c.user.uid,gen}; }catch(e){ if(e.code!=="auth/email-already-in-use"||gen>200) throw e; } } }
  finally{ FB.deleteApp(app).catch(()=>{}); } }
const fresh=(login,name,role)=>({login,name,role,active:true,mustChange:true,at:FB.serverTimestamp()});
async function addUser(login,name,role,pw){ if((await FB.getDoc(ref("logins",login))).exists()) throw "Taki login już istnieje."; const a=await makeAccount(login,1,pw); const w=FB.writeBatch(db); w.set(ref("users",a.uid),fresh(login,name,role)); w.set(ref("logins",login),{gen:a.gen}); await w.commit(); }
async function resetUser(u,pw){ const g=(await FB.getDoc(ref("logins",u.login))).data().gen, a=await makeAccount(u.login,g+1,pw); const w=FB.writeBatch(db); w.set(ref("users",a.uid),fresh(u.login,u.name,u.role)); w.update(ref("users",u.uid),{active:false,replaced:true}); w.set(ref("logins",u.login),{gen:a.gen}); await w.commit(); }
function renderAdmin(){
  const L=USERS.filter(u=>!u.replaced).sort((a,b)=>a.name.localeCompare(b.name,"pl"));
  $("#uList").innerHTML=`<div class="tw"><table class="roomy"><thead><tr><th>Imię i nazwisko</th><th>Login</th><th>Rola</th><th>Stan</th><th></th></tr></thead><tbody>${L.map(u=>`<tr data-uid="${esc(u.uid)}"><td><b>${esc(u.name)}</b></td><td class="wzbox">${esc(u.login)}</td><td>${u.role==="admin"?"administrator":"użytkownik"}</td><td>${!u.active?'<span class="chip warn">zablokowane</span>':u.mustChange?'<span class="chip">czeka na pierwsze logowanie</span>':"aktywne"}</td>
    <td class="a">${u.uid===me.uid?'<span class="note">to Ty</span>':`<button class="btn sm" data-act="uPw">Nowe hasło</button> <button class="btn sm" data-act="uRole">${u.role==="admin"?"Odbierz administratora":"Zrób administratorem"}</button> <button class="btn sm del" data-act="uLock">${u.active?"Zablokuj":"Odblokuj"}</button>`}</td></tr>`).join("")}</tbody></table></div>`; }
const showPw=(login,pw)=>modal("Przekaż te dane tej osobie",`<p>Hasło jest jednorazowe – przy pierwszym logowaniu trzeba ustawić własne. <b>Po zamknięciu okna nie zobaczysz go ponownie.</b></p><p class="cred">Adres: ${esc(location.origin+location.pathname)}<br>Login: <b>${esc(login)}</b><br>Hasło: <b>${esc(pw)}</b></p>`,[["Kopiuj","",()=>{ navigator.clipboard.writeText(`Edytor przesyłek WZ\n${location.origin+location.pathname}\nLogin: ${login}\nHasło: ${pw}`).then(()=>toast("Skopiowano"),()=>toast("Nie udało się skopiować – zaznacz tekst ręcznie")); return false; }],["Gotowe","pri"]],true);
$("#bAddUser").onclick=()=>modal("Nowy użytkownik",`<div class="noblank grid" style="grid-template-columns:1fr"><div class="f"><label>Imię i nazwisko (widoczne w historii)</label><input id="uName" maxlength="60"></div><div class="f"><label>Login</label><input id="uLogin" maxlength="30" autocapitalize="none" spellcheck="false" autocomplete="off"></div><div class="f"><label>Rola</label><select id="uRole"><option value="user">Użytkownik</option><option value="admin">Administrator – zarządza kontami</option></select></div></div><div class="aerr" id="uErr"></div>`,
  [["Anuluj"],["Utwórz konto","pri",()=>{ const name=$("#uName").value.trim(), login=normLogin($("#uLogin").value), role=$("#uRole").value, pw=newPassword(), e=$("#uErr"); if(!name){ e.textContent="Podaj imię i nazwisko."; return false; } if(!loginOk(login)){ e.textContent="Login: 3–30 znaków – litery, cyfry, kropka, myślnik."; return false; }
    if(busy) return false; busy=true; e.textContent="Tworzę konto…"; addUser(login,name,role,pw).then(()=>showPw(login,pw),x=>{ console.error(x); e.textContent=errText(x); }).finally(()=>busy=false); return false; }]]);
$("#uList").addEventListener("click",e=>{ const b=e.target.closest("[data-act]"); if(!b) return; const u=USERS.find(x=>x.uid===b.closest("[data-uid]").dataset.uid), run=(p,ok)=>p.then(ok,x=>{ console.error(x); toast(errText(x)); });
  if(b.dataset.act==="uPw") confirmBox("Ustawić nowe hasło?",`<p><b>${esc(u.name)}</b> zostanie od razu wylogowany(a), a obecne hasło przestanie działać.</p>`,"Ustaw nowe hasło",()=>{ const pw=newPassword(); run(resetUser(u,pw),()=>showPw(u.login,pw)); });
  if(b.dataset.act==="uRole") confirmBox("Zmienić rolę?",`<p><b>${esc(u.name)}</b> ${u.role==="admin"?"straci dostęp do zarządzania kontami.":"będzie mógł/mogła zakładać i blokować konta oraz czyścić listę przesyłek."}</p>`,"Zmień",()=>{ run(FB.updateDoc(ref("users",u.uid),{role:u.role==="admin"?"user":"admin"}),()=>toast("Zmieniono rolę")); });
  if(b.dataset.act==="uLock") confirmBox(u.active?"Zablokować konto?":"Odblokować konto?",`<p><b>${esc(u.name)}</b>${u.active?" natychmiast straci dostęp. Zlecenia i wpisy w historii zostaną.":" znów będzie mógł/mogła się zalogować."}</p>`,u.active?"Zablokuj":"Odblokuj",()=>{ run(FB.updateDoc(ref("users",u.uid),{active:!u.active}),()=>toast("Zapisano")); }); });

// ---------- moving data over from the shared-drive version (edytor-wz-dane.json) ----------
$("#bMigrate").onclick=()=>$("#fMigrate").click();
$("#fMigrate").onchange=async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; let J; try{ J=JSON.parse(await f.text()); if(!Array.isArray(J.ships)||!Array.isArray(J.senders)) throw 0; }catch(x){ return modal("To nie jest plik danych","<p>Wybierz plik <b>edytor-wz-dane.json</b> z folderu na wspólnym dysku.</p>",[["OK","pri"]]); }
  const na=(J.archive||[]).reduce((a,b)=>a+(b.ships||[]).length,0);
  confirmBox("Przenieść dane ze starej wersji?",`<ul><li>przesyłki na liście: ${J.ships.length}</li><li>archiwum: ${(J.archive||[]).length} plików (${na} przesyłek)</li><li>nadawcy: ${J.senders.length}</li><li>odbiorcy: ${(J.book||[]).length}</li><li>ustawienia domyślne i lista użytych numerów</li></ul><p class="note">Najpierw poproś wszystkich o zamknięcie starej wersji. Plik na dysku nie zmieni się. Operację można bezpiecznie powtórzyć – to, co już przeniesiono, zostanie pominięte.</p>`,"Przenieś",()=>{ migrate(J); }); };
async function migrate(J){
  modal("Przenoszę dane…",`<p id="mgT">Zaczynam…</p><p class="note">Nie zamykaj karty.</p>`,[],true); const say=t=>{ const e=$("#mgT"); if(e) e.textContent=t; }; let done=0, skipped=0;
  try{
    if(!await flush()) throw new Error("unavailable");
    const map={}; for(const x of J.senders){ const {upd,by,...r}=x; r.k=r.k||uid(); const sk=normSkrot(r.skrot), cur=S.senders.find(y=>sk&&normSkrot(y.skrot)===sk); delete r.last; if(cur) map[r.k]=cur.k; else { map[r.k]=r.k; S.senders.push(r); } }
    for(const s of [...J.ships,...(J.archive||[]).flatMap(b=>b.ships||[])]) if(s.fixedNr){ const x=S.senders.find(y=>y.k===map[s.senderK]); if(x) raiseNum(x,s.nrwz); }   // counters per month from the numbers really used
    const codes=new Set(), kids=new Set(); for(const x of J.book||[]){ const {upd,by,...r}=x; r.k=r.k||uid(); codes.add(r.kod); kids.add(String(r.id)); if(!S.book.some(y=>y.k===r.k||(r.kod&&y.kod===r.kod))) S.book.push(r); }
    (J.usedKody||[]).forEach(v=>{ if(!codes.has(v)) S.bookDel.push({k:"u"+v.replace(/[^A-Za-z0-9]/g,""),kod:v,nazwa:""}); }); (J.usedKids||[]).forEach(v=>{ if(!kids.has(String(v))) S.bookDel.push({k:"i"+v,id:String(v),nazwa:""}); });
    if(J.defaults&&canon(S.defaults)===canon(emptyDefaults())) S.defaults={...emptyDefaults(),...J.defaults,tt:{...emptyDefaults().tt,...(J.defaults.tt||{})}};
    say("Nadawcy, odbiorcy, ustawienia…"); renderDefaults(); refreshBookList(); if(!await flush()) throw new Error("unavailable");
    const all=[...J.ships.map(s=>({s,b:null})),...(J.archive||[]).flatMap(b=>(b.ships||[]).map(s=>({s,b})))];
    for(const part of chunks(all,5)){ const r=await FB.runTransaction(db,async tx=>{ let n=0; const os=await Promise.all(part.map(p=>tx.get(ref("orders",p.s.k)))), w=[], bs={};
        for(const b of new Set(part.map(p=>p.b).filter(Boolean))) bs[b.k]=await tx.get(ref("batches",b.k));
        const items={}; for(const [i,p] of part.entries()){ if(os[i].exists()) continue; const d=core(fill({k:p.s.k},{...core(p.s),senderK:map[p.s.senderK]||null})); const ids=await reserve(tx,p.s.k,d,null,true); w.push([p,d,ids]); n++; }
        const seen=new Set(); for(const [p,d,ids] of w){ putOrder(tx,p.s.k,null,d,"import",{c:p.s.c||Date.parse((p.b||{}).date)||Date.now(),cb:p.s.cb||"autor nieznany",...(p.b?{status:"archived",batch:p.b.k}:{})}); putIssued(tx,p.s.k,ids.filter(x=>!seen.has(x)&&seen.add(x)));
          if(p.b){ const B=p.b.k; items[B]=items[B]||(bs[B].exists()?bs[B].data().items.slice():[]); const x=S.senders.find(y=>y.k===d.senderK); items[B].push(summary(p.s.k,d,x?normSkrot(x.skrot):"")); } }
        for(const b of new Set(part.map(p=>p.b).filter(Boolean))) if(items[b.k]) tx.set(ref("batches",b.k),{name:b.name,date:b.date,by:b.by||me.name,uid:me.uid,items:items[b.k]});
        return n; }); done+=r; skipped+=part.length-r; say(`Przesyłki: ${done+skipped} z ${all.length}`); }
    const own=new Set(all.map(a=>String(a.s.id))), left=(J.usedIds||[]).filter(v=>/^\d{7}$/.test(v)&&!own.has(String(v)));
    for(const part of chunks(left,100)) await FB.runTransaction(db,async tx=>{ const ids=part.map(v=>typeKey("id",v)), sn=await Promise.all(ids.map(i=>tx.get(ref("issued",i)))); putIssued(tx,"stara wersja",ids.filter((_,i)=>!sn[i].exists())); });
    modal("Dane przeniesione",`<p>Przeniesiono przesyłek: <b>${done}</b>${skipped?`, pominięto (już były w bazie): ${skipped}`:""}.</p><p>Od teraz pracujcie tylko w tej wersji. Starą usuń ze wspólnego dysku, a plik <b>edytor-wz-dane.json</b> zachowaj jako kopię.</p>`,[["OK","pri"]]);
  }catch(x){ console.error(x); modal("Przenoszenie przerwane",`<p>Przeniesiono ${done} przesyłek, potem połączenie z bazą zostało przerwane. Uruchom przenoszenie jeszcze raz – dokończy od tego miejsca.</p><p class="note">${esc(errText(x))}</p>`,[["OK","pri"]]); }
}

// ---------- start ----------
async function boot(){
  const cfg=window.FIREBASE_CONFIG; $("#auth").innerHTML="";
  if(!cfg||!cfg.apiKey||/WKLEJ/.test(cfg.apiKey)) return authScreen(`<p><b>Aplikacja nie jest jeszcze połączona z bazą.</b></p><p>Wklej dane swojego projektu Firebase do pliku <b>config.js</b> w repozytorium. Kolejne kroki opisuje plik README.md.</p>`);
  authScreen(`<p class="note">Łączę z bazą…</p>`);
  const app=FB.initializeApp(cfg); auth=FB.getAuth(app); db=FB.getFirestore(app);
  try{ if(!(await FB.getDoc(ref("meta","setup"))).exists()&&!auth.currentUser) return showSetup(FB.onAuthStateChanged(auth,u=>{ if(!bootstrapping&&!u&&me) leaveApp(); })); }
  catch(e){ console.error(e); authScreen(`<p>${esc(errText(e))}</p><button class="btn pri big" type="button" id="bRetry">Spróbuj ponownie</button>`); $("#bRetry").onclick=()=>location.reload(); return; }
  FB.onAuthStateChanged(auth,u=>{ if(!bootstrapping) enter(u); });
}
render(); boot();
