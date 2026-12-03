// Connects the cashier to Firebase: Google sign-in for the allowed emails, and Firestore for the data.
const V = '10.12.2', B = 'https://www.gstatic.com/firebasejs/' + V + '/';
const $ = id => document.getElementById(id);
const msg = t => { $('gateMsg').textContent = t; };
const cfg = window.FIREBASE_CONFIG;
const norm = v => { let d = String(v || '').replace(/\D/g, ''); if (d.startsWith('0020')) d = d.slice(2); if (d.startsWith('0')) d = '2' + d; return d; };
const ALLOW = (window.ALLOWED_PHONES || []).map(norm);
const toEmail = d => d + '@sb-cashier.app';
const ALLOW_EMAILS = (window.ALLOWED_EMAILS || []).map(e => e.toLowerCase());

if (!cfg || !cfg.apiKey) {
  msg('لسه محتاج إعدادات Firebase في ملف config.js.');
} else {
  const { initializeApp } = await import(B + 'firebase-app.js');
  const A = await import(B + 'firebase-auth.js');
  const F = await import(B + 'firebase-firestore.js');
  const app = initializeApp(cfg);
  const auth = A.getAuth(app);
  let fs;
  try { fs = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch (e) { fs = F.getFirestore(app); }

  const err = e => x => e && e({ code: x.code, message: x.message });
  const wrapDoc = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata });
  const wrapQ = s => ({ docs: s.docs.map(wrapDoc), size: s.size, empty: s.empty, metadata: s.metadata });
  const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  const mkDoc = path => ({
    id: path.split('/').pop(), path,
    get: async () => wrapDoc(await F.getDoc(F.doc(fs, path))),
    set: d => F.setDoc(F.doc(fs, path), d),
    update: d => F.updateDoc(F.doc(fs, path), d),
    delete: () => F.deleteDoc(F.doc(fs, path)),
    onSnapshot: (n, e) => F.onSnapshot(F.doc(fs, path), s => n(wrapDoc(s)), err(e)),
  });
  const mkQuery = (path, cons) => {
    const ref = () => cons.length ? F.query(F.collection(fs, path), ...cons) : F.collection(fs, path);
    return {
      path,
      where: (f, o, v) => mkQuery(path, [...cons, F.where(f, o, v)]),
      orderBy: (f, d) => mkQuery(path, [...cons, F.orderBy(f, d || 'asc')]),
      limit: n => mkQuery(path, [...cons, F.limit(n)]),
      get: async () => wrapQ(await F.getDocs(ref())),
      onSnapshot: (n, e) => F.onSnapshot(ref(), s => n(wrapQ(s)), err(e)),
      doc: id => mkDoc(path + '/' + (id || newId())),
      add: async d => { const r = mkDoc(path + '/' + newId()); await r.set(d); return r; },
    };
  };
  const adapter = { doc: mkDoc, collection: p => mkQuery(p, []) };

  const form = $('fLogin'); let signup = false, pendingName = '', unWait = null;
  const setMode = v => { signup = v; $('lPass2Wrap').hidden = !v; $('lNameWrap').hidden = !v; $('lBtn').textContent = v ? 'اعمل كلمة السر وادخل' : 'دخول';
    $('lMode').textContent = v ? 'عندي كلمة سر، دخول' : 'أول مرة؟ اعمل كلمة سر'; $('lPass').autocomplete = v ? 'new-password' : 'current-password'; };
  $('lMode').onclick = () => setMode(!signup);
  const AR = { 'auth/invalid-credential': 'الرقم أو كلمة السر غلط.', 'auth/wrong-password': 'كلمة السر غلط.', 'auth/user-not-found': 'الرقم ده لسه ماعملش كلمة سر. دوس "أول مرة؟".',
    'auth/email-already-in-use': 'الرقم ده عامل كلمة سر قبل كده. ادخل بيها.', 'auth/weak-password': 'كلمة السر لازم 6 حروف أو أرقام على الأقل.', 'auth/too-many-requests': 'محاولات كتير. استنى شوية وجرّب تاني.' };
  form.onsubmit = async ev => { ev.preventDefault();
    const d = norm($('lPhone').value), p = $('lPass').value;
    if (!/^201\d{9}$/.test(d)) { msg('اكتب رقم موبايل مصري صح.'); return; }
    if (signup && p !== $('lPass2').value) { msg('كلمتين السر مش زي بعض.'); return; }
    if (signup && !ALLOW.includes(d) && !$('lName').value.trim()) { msg('اكتب اسمك عشان المدير يعرفك.'); return; }
    if (signup) pendingName = $('lName').value.trim();
    $('lBtn').disabled = true; msg('بيدخل…');
    try { signup ? await A.createUserWithEmailAndPassword(auth, toEmail(d), p) : await A.signInWithEmailAndPassword(auth, toEmail(d), p); }
    catch (e) { msg(AR[e.code] || ('الدخول ما نجحش: ' + (e.code || ''))); }
    $('lBtn').disabled = false; };
  $('gIn').onclick = async () => {
    const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { await A.signInWithPopup(auth, p); }
    catch (e) { if (/popup/.test(e.code || '')) A.signInWithRedirect(auth, p); else msg('الدخول بجوجل ما نجحش: ' + (e.code || '')); }
  };
  window.fbSignOut = () => A.signOut(auth).then(() => location.reload());

  let booted = false;
  A.onAuthStateChanged(auth, async u => {
    if (!u) { form.hidden = false; msg('ادخل برقم الموبايل وكلمة السر.'); return; }
    const em = (u.email || '').toLowerCase(), d = em.endsWith('@sb-cashier.app') ? em.split('@')[0] : '';
    let role = (d ? ALLOW.includes(d) : ALLOW_EMAILS.includes(em)) ? 'admin' : '', cname = '';
    if (!role && d) { try { const c = await F.getDoc(F.doc(fs, 'cashiers/' + d)); if (c.exists()) { role = 'cashier'; cname = c.data().name || ''; } } catch (e) {} }
    if (!role && d) {
      // Not approved yet: file a request (once) and wait here until the admin approves it.
      try { const r = F.doc(fs, 'requests/' + d); if (!(await F.getDoc(r)).exists()) await F.setDoc(r, { name: pendingName, t: Date.now() }); } catch (e) {}
      form.hidden = true; msg('طلبك اتبعت للمدير. أول ما يوافق هتدخل على طول من الصفحة دي.');
      const out = $('lOut') || Object.assign(document.createElement('button'), { id: 'lOut', type: 'button', className: 'x', textContent: 'خروج' });
      out.style.color = 'inherit'; out.onclick = () => window.fbSignOut(); $('gate').appendChild(out);
      if (unWait) unWait();
      unWait = F.onSnapshot(F.doc(fs, 'cashiers/' + d), c => { if (c.exists()) location.reload(); }, () => {});
      return;
    }
    if (!role) { form.hidden = false; msg('الحساب ده مش مسموح له يدخل.'); A.signOut(auth); return; }
    $('gate').hidden = true; $('main').hidden = false; $('tabs').hidden = role !== 'admin'; $('pills').hidden = role !== 'admin';
    const w = $('who'); w.hidden = false; const who = cname || (d ? '0' + d.slice(2) : em.split('@')[0]); w.textContent = 'خروج (' + who + ')';
    if (!booted) { booted = true; window.bootApp(adapter, { role, who, whoId: d || em }); }
  });
}
