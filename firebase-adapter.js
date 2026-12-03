// Connects the cashier to Firebase: Google sign-in for the allowed emails, and Firestore for the data.
const V = '10.12.2', B = 'https://www.gstatic.com/firebasejs/' + V + '/';
const $ = id => document.getElementById(id);
const msg = t => { $('gateMsg').textContent = t; };
const cfg = window.FIREBASE_CONFIG;
const ALLOW = (window.ALLOWED_EMAILS || []).map(e => e.toLowerCase());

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

  const gIn = $('gIn');
  gIn.onclick = async () => {
    const p = new A.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    try { await A.signInWithPopup(auth, p); }
    catch (e) {
      if (/popup/.test(e.code || '')) A.signInWithRedirect(auth, p);
      else msg('الدخول ما نجحش: ' + (e.code || ''));
    }
  };
  window.fbSignOut = () => A.signOut(auth).then(() => location.reload());

  let booted = false;
  A.onAuthStateChanged(auth, u => {
    if (!u) { gIn.hidden = false; msg('ادخل بحساب جوجل المسموح له.'); return; }
    if (!ALLOW.includes((u.email || '').toLowerCase())) {
      gIn.hidden = false; msg('الحساب ' + u.email + ' مش مسموح له. ادخل بحساب تاني.'); A.signOut(auth); return;
    }
    $('gate').hidden = true; $('main').hidden = false; $('tabs').hidden = false;
    const w = $('who'); w.hidden = false; w.textContent = 'خروج (' + u.email.split('@')[0] + ')';
    if (!booted) { booted = true; window.bootApp(adapter); }
  });
}
