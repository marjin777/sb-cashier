# كاشير SB Academy

برنامج كاشير للبار: بيع (كاش / إنستاباي / آجل)، مشتريات، مصروفات، جرد درج وبضاعة، حسابات العملاء، وتقارير الربح والخسارة والعجز.

- الصفحة: `index.html` (شغالة على GitHub Pages).
- البيانات: Firebase Firestore، والدخول بحساب جوجل للإيميلات اللي في `config.js` و `firestore.rules` بس.

## الإعداد مرة واحدة

1. من [Firebase console](https://console.firebase.google.com) اعمل مشروع جديد.
2. Build > Firestore Database > Create database (Production mode).
3. Firestore > Rules: الصق محتوى `firestore.rules` واضغط Publish.
4. Build > Authentication > Get started > Sign-in method > Google > Enable.
5. Authentication > Settings > Authorized domains: ضيف دومين GitHub Pages (مثلًا `marjin777.github.io`).
6. Project settings > Your apps > Web (`</>`): سجّل App واعمل Copy للـ `firebaseConfig`، وحطه مكان `null` في `config.js`.
7. أول دخول: لو مفيش أصناف، دوس "حمّل الأصناف والأسعار الحالية"، وبعدها من الإعدادات اكتب كاش الدرج ورصيد إنستاباي.
