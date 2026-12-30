import { test, before, after } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, writeBatch, serverTimestamp } from "firebase/firestore";

let env; const db = uid => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
before(async () => { env = await initializeTestEnvironment({ projectId: "demo-wz", firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } }); });
after(() => env.cleanup());

const setup = (d, uid, name) => { const w = writeBatch(d); w.set(doc(d, "users", uid), { login: name, name, role: "admin", active: true, mustChange: false, at: serverTimestamp() }); w.set(doc(d, "logins", name), { gen: 1 }); w.set(doc(d, "meta", "setup"), { uid, at: serverTimestamp() }); return w.commit(); };
// One version of an order plus its history entry; `h` breaks the entry on purpose.
const order = (w, d, k, rev, uid, name, content, h = {}, o = {}) => { const at = serverTimestamp();
  w.set(doc(d, "orders", k), { c: 1, cb: "Anna", cbUid: "anna", batch: null, status: "open", d: content, rev, by: name, uid, at, ...o });
  if (h) w.set(doc(d, "history", `${k}_${rev}`), { order: k, rev, action: "edit", d: content, status: o.status || "open", batch: null, name, uid, at, ...h }); };
const put = (uid, name, k, rev, content, h, o) => { const d = db(uid), w = writeBatch(d); order(w, d, k, rev, uid, name, content, h, o); return w.commit(); };

test("pierwsze uruchomienie tworzy jednego administratora", async () => {
  await assertSucceeds(getDoc(doc(db(), "meta", "setup")));
  await assertFails(setDoc(doc(db("x"), "users", "x"), { role: "admin", active: true }));
  await assertSucceeds(setup(db("szef"), "szef", "Szef"));
  await assertFails(setup(db("intruz"), "intruz", "Intruz"));
});
test("konta zakłada tylko administrator", async () => {
  const a = db("szef"), w = writeBatch(a);
  for (const [u, n] of [["anna", "Anna"], ["jan", "Jan"]]) { w.set(doc(a, "users", u), { login: u, name: n, role: "user", active: true, mustChange: true }); w.set(doc(a, "logins", u), { gen: 1 }); }
  await assertSucceeds(w.commit());
  await assertFails(setDoc(doc(db("anna"), "users", "nowy"), { role: "user", active: true }));
  await assertFails(updateDoc(doc(db("anna"), "users", "anna"), { role: "admin" }));
  await assertSucceeds(updateDoc(doc(db("anna"), "users", "anna"), { mustChange: false }));
  await assertFails(updateDoc(doc(a, "users", "szef"), { active: false }));
});
test("bez konta nic nie widać", async () => {
  for (const d of [db(), db("obcy")]) for (const c of ["orders", "history", "senders", "book", "batches", "users", "logins"]) await assertFails(getDocs(collection(d, c)));
  await assertFails(getDoc(doc(db("obcy"), "settings", "main")));
});
test("każda zmiana zlecenia wymaga prawdziwego wpisu w historii", async () => {
  await assertSucceeds(put("anna", "Anna", "z1", 1, "{1}"));
  await assertSucceeds(put("jan", "Jan", "z1", 2, "{2}"));
  await assertSucceeds(getDocs(query(collection(db("anna"), "orders"), where("status", "==", "open"))));
  await assertFails(put("anna", "Anna", "z1", 3, "{3}", null));
  await assertFails(put("anna", "Anna", "z1", 3, "{3}", { d: "{co innego}" }));
  await assertFails(put("anna", "Jan", "z1", 3, "{3}"));
  await assertFails(put("anna", "Anna", "z1", 5, "{5}"));
  await assertFails(put("anna", "Anna", "z1", 3, "{3}", {}, { cb: "Jan" }));
  await assertFails(setDoc(doc(db("anna"), "history", "z1_9"), { order: "z1", rev: 9, d: "{}", uid: "anna", name: "Anna", at: serverTimestamp() }));
});
test("historii, zleceń i użytych numerów nie da się skasować", async () => {
  const d = db("szef");
  for (const p of [["orders", "z1"], ["history", "z1_1"]]) await assertFails(deleteDoc(doc(d, ...p)));
  await assertFails(updateDoc(doc(d, "history", "z1_1"), { name: "Ktoś" }));
  await assertSucceeds(setDoc(doc(d, "issued", "id_1234567"), { o: "z1", uid: "szef" }));
  await assertFails(setDoc(doc(d, "issued", "id_1234567"), { o: "z2", uid: "szef" }));
});
test("eksport pięciu zleceń naraz mieści się w limitach reguł", async () => {
  const d = db("anna"); for (let i = 0; i < 5; i++) await assertSucceeds(put("anna", "Anna", "e" + i, 1, "{}"));
  const w = writeBatch(d); for (let i = 0; i < 5; i++) { order(w, d, "e" + i, 2, "anna", "Anna", "{n}", {}, { status: "archived" }); w.set(doc(d, "issued", "wz_" + i), { o: "e" + i, uid: "anna" }); }
  w.set(doc(d, "batches", "b1"), { name: "x.xls", items: [] }); await assertSucceeds(w.commit());
});
test("zablokowane konto traci dostęp od razu", async () => {
  await assertSucceeds(updateDoc(doc(db("szef"), "users", "jan"), { active: false }));
  await assertFails(getDoc(doc(db("jan"), "orders", "z1")));
  await assertFails(put("jan", "Jan", "z1", 3, "{3}"));
});
