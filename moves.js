// Calisthenics coach: every move in the plan, drawn as a looping animated person.
// Used by index.html (coach) and exercises.html (animations page).
// A pose gives the hip, torso angle, feet (f1 near, f2 far) and hands (w1 near, w2 far);
// knees and elbows are worked out by two-bone inverse kinematics.
window.CCMoves = (() => {
  const BASE = { T: 38, TH: 26, SH: 26, UA: 19, FA: 19 };
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = u => 0.5 - Math.cos(Math.PI * u) / 2;
  const dir = a => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)];
  function ik(a, b, l1, l2, s) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.001, ux = dx / d, uy = dy / d;
    const dd = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
    const al = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(l1 * l1 - al * al, 0));
    const j = [a[0] + ux * al - uy * h * s, a[1] + uy * al + ux * h * s];
    const ex = b[0] - j[0], ey = b[1] - j[1], ed = Math.hypot(ex, ey) || 0.001;
    return [j, [j[0] + ex / ed * l2, j[1] + ey / ed * l2]];
  }
  function pose(p, q, u, L) {
    const P = k => [lerp(p[k][0], q[k][0], u), lerp(p[k][1], q[k][1], u)];
    let hip = P('hip');
    // piv: the body pivots on the toes (push-up, plank), so the hip moves on an arc and the legs stay straight.
    if (p.piv && q.piv) { const f = P('f1'), ap = Math.atan2(p.hip[1] - p.f1[1], p.hip[0] - p.f1[0]), aq = Math.atan2(q.hip[1] - q.f1[1], q.hip[0] - q.f1[0]);
      const r = lerp(Math.hypot(p.hip[0] - p.f1[0], p.hip[1] - p.f1[1]), Math.hypot(q.hip[0] - q.f1[0], q.hip[1] - q.f1[1]), u), a = lerp(ap, aq, u);
      hip = [f[0] + Math.cos(a) * r, f[1] + Math.sin(a) * r] }
    const t = lerp(p.t, q.t, u), dv = dir(t);
    const neck = [hip[0] + dv[0] * L.T, hip[1] + dv[1] * L.T], head = [neck[0] + dv[0] * 10, neck[1] + dv[1] * 10];
    // Each keyframe says which way its knees and elbows bend. In between, take the bend whose joint is
    // nearest the blend of the two keyframes' joints, so a limb never snaps to the wrong side.
    const ends = k => { const d = dir(k.t), n = [k.hip[0] + d[0] * L.T, k.hip[1] + d[1] * L.T];
      const kb = k.kb ?? -1, eb = k.eb ?? 1, kb2 = k.kb2 ?? kb, eb2 = k.eb2 ?? eb;
      return { l1: ik(k.hip, k.f1, L.TH, L.SH, kb)[0], l2: ik(k.hip, k.f2, L.TH, L.SH, kb2)[0], a1: ik(n, k.w1, L.UA, L.FA, eb)[0], a2: ik(n, k.w2, L.UA, L.FA, eb2)[0] } };
    const ep = ends(p), eq = ends(q);
    // A hand or foot that moves while its limb is nearly straight at both ends swings in an arc around
    // the shoulder or hip, so the limb stays straight instead of folding on the way.
    const swing = (key, rootK, len) => {
      const rp = rootK(p), rq = rootK(q), vp = [p[key][0] - rp[0], p[key][1] - rp[1]], vq = [q[key][0] - rq[0], q[key][1] - rq[1]];
      const dp = Math.hypot(...vp), dq = Math.hypot(...vq), moved = Math.hypot(p[key][0] - q[key][0], p[key][1] - q[key][1]);
      if (dp < 0.9 * len || dq < 0.9 * len || moved < 3) return P(key);
      let ap = Math.atan2(vp[1], vp[0]), aq = Math.atan2(vq[1], vq[0]);
      if (aq - ap > Math.PI) aq -= 2 * Math.PI; else if (ap - aq > Math.PI) aq += 2 * Math.PI;
      const a = lerp(ap, aq, u), r = lerp(dp, dq, u), root = rootK === hipOf ? hip : neck;
      return [root[0] + Math.cos(a) * r, root[1] + Math.sin(a) * r] };
    const hipOf = k => k.hip, neckOf = k => { const d = dir(k.t); return [k.hip[0] + d[0] * L.T, k.hip[1] + d[1] * L.T] };
    const limb = (name, root, tip, l1, l2) => {
      const pole = [lerp(ep[name][0], eq[name][0], u), lerp(ep[name][1], eq[name][1], u)];
      const A = ik(root, tip, l1, l2, 1), B = ik(root, tip, l1, l2, -1);
      const da = Math.hypot(A[0][0] - pole[0], A[0][1] - pole[1]), db = Math.hypot(B[0][0] - pole[0], B[0][1] - pole[1]);
      return da <= db ? A : B };
    return { hip, neck, head,
      l1: limb('l1', hip, swing('f1', hipOf, L.TH + L.SH), L.TH, L.SH), l2: limb('l2', hip, swing('f2', hipOf, L.TH + L.SH), L.TH, L.SH),
      a1: limb('a1', neck, swing('w1', neckOf, L.UA + L.FA), L.UA, L.FA), a2: limb('a2', neck, swing('w2', neckOf, L.UA + L.FA), L.UA, L.FA) };
  }
  // Mirror a front-view pose across x = c (for "other side").
  const mx = (v, c) => [2 * c - v[0], v[1]];
  // In a front view each index is a side (1 = viewer's left), so the mirror swaps them: the legs stay put and do not cross.
  function mirror(k, c, p) {
    const kb = k.kb ?? -1, kb2 = k.kb2 ?? kb, eb = k.eb ?? 1, eb2 = k.eb2 ?? eb;
    const o = Object.assign({}, k, { hip: mx(k.hip, c), f1: mx(k.f2, c), f2: mx(k.f1, c), w1: mx(k.w2, c), w2: mx(k.w1, c), t: -180 - k.t,
      kb: -kb2, kb2: -kb, eb: -eb2, eb2: -eb });
    if (p) o.p = p;
    return o;
  }

  // ---------- poses ----------
  const STAND_HH = { hip: [99, 68], t: -90, f1: [98, 120], f2: [100, 120], w1: [103, 66], w2: [101, 66] }; // hands on hips
  const F = { hip: [95, 70], t: -90, f1: [82, 120], f2: [108, 120], kb: 1, kb2: -1 }; // front view, feet apart
  const wmStart = Object.assign({}, F, { w1: [57, 32], w2: [133, 32], eb: 1, eb2: -1, d: 900, p: ['Arms out to the sides', 'Χέρια στα πλάγια'] });
  const wmLeft = Object.assign({}, F, { hip: [95, 86], t: -155, w1: [44, 34], w2: [76, 120], eb: 1, eb2: -1, d: 1600, p: ['Bend the knees, turn, reach to the opposite foot', 'Λυγίστε τα γόνατα, στρίψτε, φτάστε το αντίθετο πόδι'] });
  const oaStart = Object.assign({}, F, { w1: [86, 70], w2: [104, 70], eb: 1, eb2: -1, d: 900, p: ['Hands on hips', 'Χέρια στη μέση'] });
  const oaPull = Object.assign({}, F, { t: -75, w1: [96, 14], w2: [118, 17], eb: 1, eb2: 1, d: 1400, p: ['Raise one arm, pull the elbow, lean to the side', 'Σηκώστε το χέρι, τραβήξτε τον αγκώνα, γείρετε στο πλάι'] });
  const oaHold = Object.assign({}, oaPull, { d: 2600, p: ['Hold 20–30 seconds', 'Κρατήστε 20–30 δευτερόλεπτα'] });

  // ---------- moves ----------
  const M = {
    // Warm-up
    mr: { g: 'warm', en: { n: 'March in place', a: 'Βάδισμα επί τόπου', c: ['2 minutes at an easy pace', 'Lift the knees, swing the arms', 'Stand tall, breathe normally'] },
      gr: { n: 'Βάδισμα επί τόπου', a: 'March in place', c: ['2 λεπτά με άνετο ρυθμό', 'Σηκώστε τα γόνατα, κουνήστε τα χέρια', 'Όρθιος κορμός, κανονική αναπνοή'] },
      k: [{ hip: [100, 68], t: -90, f1: [121, 108.5], f2: [101, 120], w1: [89, 63], w2: [116, 58], d: 450, p: ['Knee up, opposite arm forward', 'Γόνατο πάνω, αντίθετο χέρι μπροστά'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [100, 68], w2: [101, 68], d: 450, p: ['Foot down', 'Πόδι κάτω'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [121, 108.5], w1: [116, 58], w2: [89, 63], d: 450, p: ['Other knee up', 'Το άλλο γόνατο πάνω'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [100, 68], w2: [101, 68], d: 450, p: ['Foot down', 'Πόδι κάτω'] }] },
    br: { g: 'warm', tall: 1, en: { n: 'Bend and reach', a: 'Κάμψη και τέντωμα', c: ['Feet wide, arms overhead', 'Bend the knees a little, round the back and reach between the legs', 'Only as far as is comfortable; 5 slow reps'] },
      gr: { n: 'Κάμψη και τέντωμα', a: 'Bend and reach', c: ['Πόδια ανοιχτά, χέρια ψηλά', 'Λυγίστε λίγο τα γόνατα, καμπουριάστε και φτάστε ανάμεσα στα πόδια', 'Μόνο όσο είναι άνετο· 5 αργές επαναλήψεις'] },
      k: [{ hip: [100, 68], t: -90, f1: [100, 120], f2: [102, 120], w1: [100, -8], w2: [102, -8], d: 900, p: ['Arms overhead', 'Χέρια ψηλά'] },
          { hip: [86, 72], t: 58, f1: [100, 120], f2: [102, 120], w1: [84, 112], w2: [86, 112], d: 1800, p: ['Reach between the legs, look back', 'Φτάστε ανάμεσα στα πόδια, κοιτάξτε πίσω'] },
          { hip: [86, 72], t: 58, f1: [100, 120], f2: [102, 120], w1: [84, 112], w2: [86, 112], d: 400, p: ['Reach between the legs, look back', 'Φτάστε ανάμεσα στα πόδια, κοιτάξτε πίσω'] },
          { hip: [100, 68], t: -90, f1: [100, 120], f2: [102, 120], w1: [100, -8], w2: [102, -8], d: 1500, p: ['Back up slowly', 'Ανεβείτε αργά'] }] },
    sb: { g: 'warm', en: { n: 'Squat bender', a: 'Κάθισμα και κάμψη', c: ['Squat partway, arms forward, head up', 'Stand, then hinge forward with a flat back, knees soft', 'Stop where you feel the back of the thighs; 5 slow reps'] },
      gr: { n: 'Κάθισμα και κάμψη', a: 'Squat bender', c: ['Κάθισμα ως τη μέση, χέρια μπροστά, κεφάλι ψηλά', 'Σηκωθείτε, μετά σκύψτε μπροστά με ίσια πλάτη, γόνατα χαλαρά', 'Σταματήστε όταν νιώσετε το πίσω μέρος των μηρών· 5 αργές επαναλήψεις'] },
      k: [{ hip: [100, 68], t: -90, f1: [100, 120], f2: [103, 120], w1: [104, 66], w2: [102, 66], d: 900, p: ['Hands on hips', 'Χέρια στη μέση'] },
          { hip: [88, 96], t: -65, f1: [100, 120], f2: [103, 120], w1: [142, 61], w2: [144, 61], d: 1500, p: ['Squat, arms forward', 'Κάθισμα, χέρια μπροστά'] },
          { hip: [100, 68], t: -90, f1: [100, 120], f2: [103, 120], w1: [104, 66], w2: [102, 66], d: 1300, p: ['Stand up', 'Σηκωθείτε'] },
          { hip: [94, 70], t: 0, f1: [100, 120], f2: [103, 120], w1: [132, 108], w2: [134, 108], d: 1600, p: ['Hinge forward, flat back', 'Σκύψτε μπροστά, ίσια πλάτη'] }] },
    wm: { g: 'warm', view: 'front', en: { n: 'Windmill', a: 'Ανεμόμυλος', c: ['Feet wide, arms straight out', 'Bend the knees, turn and reach one hand toward the opposite foot', 'Other arm goes back; alternate sides, 5 slow reps'] },
      gr: { n: 'Ανεμόμυλος', a: 'Windmill', c: ['Πόδια ανοιχτά, χέρια τεντωμένα στα πλάγια', 'Λυγίστε τα γόνατα, στρίψτε και φτάστε με το ένα χέρι το αντίθετο πόδι', 'Το άλλο χέρι πάει πίσω· εναλλάξ, 5 αργές επαναλήψεις'] },
      k: [wmStart, wmLeft, Object.assign({}, wmLeft, { d: 400 }), Object.assign({}, wmStart, { d: 1300, p: ['Back to the start', 'Πίσω στην αρχή'] }),
          mirror(wmLeft, 95, ['Other side', 'Η άλλη πλευρά']), Object.assign(mirror(wmLeft, 95), { d: 400, p: ['Other side', 'Η άλλη πλευρά'] }), Object.assign({}, wmStart, { d: 1300, p: ['Back to the start', 'Πίσω στην αρχή'] })] },

    // Workout
    pu: { g: 'main', en: { n: 'Push-up', a: 'Κάμψεις', c: ['Body straight from head to heels', 'Elbows angled back about 45 degrees', 'Lower in 2 seconds, push up in 1'], e: 'hands on a wall or counter, or from the knees', h: 'pause 2 seconds just above the floor' },
      gr: { n: 'Κάμψεις', a: 'Push-up', c: ['Σώμα ίσιο από το κεφάλι ως τις φτέρνες', 'Αγκώνες προς τα πίσω, περίπου 45 μοίρες', 'Κατεβείτε σε 2 δευτερόλεπτα, ανεβείτε σε 1'], e: 'χέρια σε τοίχο ή πάγκο, ή από τα γόνατα', h: 'παύση 2 δευτερολέπτων λίγο πάνω από το πάτωμα' },
      k: [{ hip: [87.3, 98.4], t: -24.6, kb: 1, piv: 1, f1: [40, 120], f2: [40, 120], w1: [122, 120], w2: [124, 120], d: 700, p: ['Top: body straight', 'Πάνω: σώμα ίσιο'] },
          { hip: [91.8, 115.4], t: -5.1, kb: 1, piv: 1, f1: [40, 120], f2: [40, 120], w1: [122, 120], w2: [124, 120], d: 2000, p: ['Lower slowly', 'Κατεβείτε αργά'] },
          { hip: [91.8, 115.4], t: -5.1, kb: 1, piv: 1, f1: [40, 120], f2: [40, 120], w1: [122, 120], w2: [124, 120], d: 300, p: ['Chest just above the floor', 'Στήθος λίγο πάνω από το πάτωμα'] },
          { hip: [87.3, 98.4], t: -24.6, kb: 1, piv: 1, f1: [40, 120], f2: [40, 120], w1: [122, 120], w2: [124, 120], d: 1000, p: ['Push up', 'Σπρώξτε πάνω'] }] },
    sq: { g: 'main', prop: 'chairL', en: { n: 'Squat', a: 'Καθίσματα', c: ['Weight in the heels, chest up', 'Knees point the same way as the toes', 'Touch the chair lightly, then stand'], e: 'sit fully on the chair, hands on thighs', h: '3 seconds down, no chair' },
      gr: { n: 'Καθίσματα', a: 'Squat', c: ['Βάρος στις φτέρνες, στήθος ψηλά', 'Γόνατα στην ίδια κατεύθυνση με τα δάχτυλα', 'Ακουμπήστε ελαφρά την καρέκλα και σηκωθείτε'], e: 'καθίστε κανονικά στην καρέκλα, χέρια στους μηρούς', h: '3 δευτερόλεπτα κάτω, χωρίς καρέκλα' },
      k: [{ hip: [100, 68], t: -90, f1: [100, 120], f2: [103, 120], w1: [101, 68], w2: [103, 68], d: 700, p: ['Stand tall', 'Όρθιοι'] },
          { hip: [86, 99], t: -60, f1: [100, 120], f2: [103, 120], w1: [143, 66], w2: [145, 66], d: 2000, p: ['Hips back and down', 'Λεκάνη πίσω και κάτω'] },
          { hip: [86, 99], t: -60, f1: [100, 120], f2: [103, 120], w1: [143, 66], w2: [145, 66], d: 300, p: ['Touch the chair', 'Ακουμπήστε την καρέκλα'] },
          { hip: [100, 68], t: -90, f1: [100, 120], f2: [103, 120], w1: [101, 68], w2: [103, 68], d: 1100, p: ['Stand up through the heels', 'Σηκωθείτε από τις φτέρνες'] }] },
    lu: { g: 'main', en: { n: 'Rear lunge', a: 'Πίσω προβολή', c: ['Step back, front knee stays over the ankle', 'Torso tall, hands on hips', 'Back knee stops just above the floor'], e: 'hold a chair or wall, short step', h: 'pause 2 seconds at the bottom' },
      gr: { n: 'Πίσω προβολή', a: 'Rear lunge', c: ['Βήμα πίσω, το μπροστινό γόνατο πάνω από τον αστράγαλο', 'Κορμός όρθιος, χέρια στη μέση', 'Το πίσω γόνατο σταματά λίγο πριν το πάτωμα'], e: 'κρατηθείτε από καρέκλα ή τοίχο, μικρό βήμα', h: 'παύση 2 δευτερολέπτων κάτω' },
      k: [Object.assign({}, STAND_HH, { d: 700, p: ['Stand tall', 'Όρθιοι'] }),
          { hip: [88, 78], t: -88, f1: [70, 112], f2: [100, 120], w1: [92, 76], w2: [90, 76], d: 700, p: ['Step back', 'Βήμα πίσω'] },
          { hip: [74, 92], t: -86, f1: [48, 120], f2: [100, 120], w1: [78, 90], w2: [76, 90], d: 1300, p: ['Lower straight down', 'Κατεβείτε κάθετα'] },
          { hip: [74, 92], t: -86, f1: [48, 120], f2: [100, 120], w1: [78, 90], w2: [76, 90], d: 400, p: ['Knee just above the floor', 'Γόνατο λίγο πάνω από το πάτωμα'] },
          { hip: [88, 78], t: -88, f1: [70, 112], f2: [100, 120], w1: [92, 76], w2: [90, 76], d: 1000, p: ['Push up through the front heel', 'Σπρώξτε από τη μπροστινή φτέρνα'] }] },
    pl: { g: 'main', guide: [[38, 118], [140, 96]], en: { n: 'Plank', a: 'Σανίδα', c: ['Elbows under the shoulders', 'Straight line from head to heels', 'Tighten stomach and seat; keep breathing'], e: 'forearms on a desk or counter, or from the knees', h: 'straight arms, slow shoulder taps' },
      gr: { n: 'Σανίδα', a: 'Plank', c: ['Αγκώνες κάτω από τους ώμους', 'Ευθεία γραμμή από το κεφάλι ως τις φτέρνες', 'Σφίξτε κοιλιά και γλουτούς· αναπνέετε κανονικά'], e: 'πήχεις σε γραφείο ή πάγκο, ή από τα γόνατα', h: 'τεντωμένα χέρια, αργά αγγίγματα στον ώμο' },
      k: [{ hip: [90.8, 109], t: -12.2, kb: 1, piv: 1, f1: [40, 120], f2: [40, 120], w1: [147, 120], w2: [149, 120], d: 1600, p: ['Hold: breathe in', 'Κρατήστε: εισπνοή'] },
          { hip: [90.8, 108.4], t: -12.6, kb: 1, piv: 1, f1: [40, 120], f2: [40, 120], w1: [147, 120], w2: [149, 120], d: 1600, p: ['Hold: breathe out', 'Κρατήστε: εκπνοή'] }] },
    fk: { g: 'main', face: -1, en: { n: 'Flutter kick', a: 'Ψαλιδάκι', c: ['On your back, hands under the hips', 'Small kicks a few inches off the floor', 'Lower back stays pressed to the floor'], e: 'knees bent, march one foot at a time', h: 'shoulders lifted off the floor' },
      gr: { n: 'Ψαλιδάκι', a: 'Flutter kick', c: ['Ανάσκελα, χέρια κάτω από τη λεκάνη', 'Μικρά κτυπήματα λίγο πάνω από το πάτωμα', 'Η μέση μένει κολλημένη στο πάτωμα'], e: 'γόνατα λυγισμένα, ένα πόδι τη φορά', h: 'ώμοι σηκωμένοι από το πάτωμα' },
      k: [{ hip: [85, 113], t: 0, f1: [34.2, 102.2], f2: [33.2, 110.3], w1: [86, 115], w2: [88, 115], eb: -1, d: 550, p: ['Left, right…', 'Αριστερό, δεξί…'] },
          { hip: [85, 113], t: 0, f1: [33.2, 110.3], f2: [34.2, 102.2], w1: [86, 115], w2: [88, 115], eb: -1, d: 550, p: ['Left, right…', 'Αριστερό, δεξί…'] }] },
    yr: { g: 'main', en: { n: 'Prone Y raise', a: 'Άρσεις Y μπρούμυτα', c: ['Face down, arms forward in a Y shape, thumbs up', 'Lift the arms, squeeze the shoulder blades', 'Forehead stays down; don’t arch the neck'], e: 'lift the arms only an inch', h: 'Y raise, then T raise, as one rep' },
      gr: { n: 'Άρσεις Y μπρούμυτα', a: 'Prone Y raise', c: ['Μπρούμυτα, χέρια μπροστά σε σχήμα Y, αντίχειρες πάνω', 'Σηκώστε τα χέρια, σφίξτε τις ωμοπλάτες', 'Το μέτωπο μένει κάτω· μη γέρνετε τον αυχένα πίσω'], e: 'σηκώστε τα χέρια μόνο λίγο', h: 'άρση Y και μετά άρση T, ως μία επανάληψη' },
      k: [{ hip: [80, 113], t: 0, kb: 1, f1: [28, 118], f2: [28, 118], w1: [156, 117], w2: [158, 118], eb: -1, d: 700, p: ['Arms resting forward', 'Χέρια μπροστά στο πάτωμα'] },
          { hip: [80, 113], t: 0, kb: 1, f1: [28, 118], f2: [28, 118], w1: [154, 100], w2: [156, 101], eb: -1, d: 1000, p: ['Lift', 'Σηκώστε'] },
          { hip: [80, 113], t: 0, kb: 1, f1: [28, 118], f2: [28, 118], w1: [154, 100], w2: [156, 101], eb: -1, d: 2000, p: ['Hold 2 seconds', 'Κρατήστε 2 δευτερόλεπτα'] },
          { hip: [80, 113], t: 0, kb: 1, f1: [28, 118], f2: [28, 118], w1: [156, 117], w2: [158, 118], eb: -1, d: 1200, p: ['Lower slowly', 'Κατεβάστε αργά'] }] },

    // Cool-down (each stretch 20-30 s per side)
    oa: { g: 'cool', view: 'front', len: { UA: 24, FA: 24 }, en: { n: 'Overhead arm pull', a: 'Τράβηγμα χεριού πάνω από το κεφάλι', c: ['Feet wide, hands on hips', 'Raise one arm, hold above its elbow with the other hand', 'Pull gently and lean to that side; 20–30 s, then switch'] },
      gr: { n: 'Τράβηγμα χεριού πάνω από το κεφάλι', a: 'Overhead arm pull', c: ['Πόδια ανοιχτά, χέρια στη μέση', 'Σηκώστε το ένα χέρι, πιάστε πάνω από τον αγκώνα με το άλλο', 'Τραβήξτε απαλά και γείρετε προς τα εκεί· 20–30 δευτ., μετά αλλάξτε'] },
      k: [oaStart, oaPull, oaHold, Object.assign({}, oaStart, { d: 1200, p: ['Back to the start', 'Πίσω στην αρχή'] }),
          mirror(oaPull, 95, ['Other side', 'Η άλλη πλευρά']), mirror(oaHold, 95), Object.assign({}, oaStart, { d: 1200, p: ['Back to the start', 'Πίσω στην αρχή'] })] },
    rl: { g: 'cool', en: { n: 'Rear lunge stretch', a: 'Διάταση πίσω προβολής', c: ['Long step back, land on the ball of the back foot', 'Back straight, eyes forward, hands on hips', 'Feel it in the front of the back thigh and hip; 20–30 s, then switch'] },
      gr: { n: 'Διάταση πίσω προβολής', a: 'Rear lunge stretch', c: ['Μεγάλο βήμα πίσω, πατήστε στις μύτες του πίσω ποδιού', 'Ίσια πλάτη, βλέμμα μπροστά, χέρια στη μέση', 'Νιώθετε τη διάταση μπροστά στον πίσω μηρό και τον γοφό· 20–30 δευτ., μετά αλλάξτε'] },
      k: [Object.assign({}, STAND_HH, { d: 900, p: ['Stand, hands on hips', 'Όρθιοι, χέρια στη μέση'] }),
          { hip: [92, 74], t: -90, f1: [72, 108], f2: [100, 120], w1: [96, 72], w2: [94, 72], d: 800, p: ['Long step back', 'Μεγάλο βήμα πίσω'] },
          { hip: [84, 80], t: -90, f1: [46, 116], f2: [100, 120], w1: [88, 78], w2: [86, 78], d: 1000, p: ['Land on the ball of the foot', 'Πατήστε στις μύτες'] },
          { hip: [84, 80], t: -90, f1: [46, 116], f2: [100, 120], w1: [88, 78], w2: [86, 78], d: 3000, p: ['Hold 20–30 seconds', 'Κρατήστε 20–30 δευτερόλεπτα'] },
          { hip: [92, 74], t: -90, f1: [72, 108], f2: [100, 120], w1: [96, 72], w2: [94, 72], d: 900, p: ['Step back in, then switch legs', 'Επιστροφή, μετά το άλλο πόδι'] }] },
    th: { g: 'cool', prop: 'chairR', len: { UA: 25, FA: 25 }, en: { n: 'Thigh stretch', a: 'Διάταση μηρού', c: ['Hold a chair or the wall with one hand', 'Pull one heel toward your seat, knee points down', 'Stand tall; 20–30 s, then switch'] },
      gr: { n: 'Διάταση μηρού', a: 'Thigh stretch', c: ['Κρατηθείτε με το ένα χέρι από καρέκλα ή τοίχο', 'Τραβήξτε τη φτέρνα προς τα γλουτιαία, το γόνατο δείχνει κάτω', 'Όρθιος κορμός· 20–30 δευτ., μετά αλλάξτε'] },
      k: [{ hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [98, 78], w2: [126, 66], d: 900, p: ['Stand, hold the chair', 'Όρθιοι, κρατηθείτε από την καρέκλα'] },
          { hip: [100, 68], t: -90, f1: [75, 95], f2: [101, 120], w1: [88, 86], w2: [126, 66], d: 700, p: ['Heel to your seat, knee down', 'Φτέρνα στα γλουτιαία, γόνατο κάτω'] },
          { hip: [100, 68], t: -90, f1: [82, 75], f2: [101, 120], w1: [84, 76], w2: [126, 66], d: 700, p: ['Heel to your seat, knee down', 'Φτέρνα στα γλουτιαία, γόνατο κάτω'] },
          { hip: [100, 68], t: -90, f1: [82, 75], f2: [101, 120], w1: [84, 76], w2: [126, 66], d: 3000, p: ['Hold 20–30 seconds', 'Κρατήστε 20–30 δευτερόλεπτα'] },
          { hip: [100, 68], t: -90, f1: [75, 95], f2: [101, 120], w1: [90, 86], w2: [126, 66], d: 600, p: ['Lower the foot, then switch legs', 'Κατεβάστε το πόδι, μετά το άλλο'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [98, 78], w2: [126, 66], d: 600, p: ['Lower the foot, then switch legs', 'Κατεβάστε το πόδι, μετά το άλλο'] }] },
    so: { g: 'cool', view: 'top', floor: 0, len: { UA: 25, FA: 25 }, en: { n: 'Single-leg over', a: 'Στροφή με πόδι από πάνω', c: ['On your back, arms straight out', 'Bend one knee over the other leg; the other hand pulls it across', 'Keep both shoulders on the floor; 20–30 s, then switch'] },
      gr: { n: 'Στροφή με πόδι από πάνω', a: 'Single-leg over', c: ['Ανάσκελα, χέρια τεντωμένα στα πλάγια', 'Λυγίστε το ένα γόνατο πάνω από το άλλο πόδι· το άλλο χέρι το τραβά απέναντι', 'Και οι δύο ώμοι μένουν στο πάτωμα· 20–30 δευτ., μετά αλλάξτε'] },
      k: [{ hip: [80, 64], t: 0, f1: [28, 62], f2: [28, 67], w1: [118, 14], w2: [118, 114], d: 1000, p: ['Lie on your back, arms out', 'Ανάσκελα, χέρια στα πλάγια'] },
          { hip: [80, 64], t: 0, f1: [52, 72], f2: [28, 67], w1: [118, 14], w2: [74, 92], d: 1500, p: ['Knee over, other hand pulls', 'Γόνατο απέναντι, το άλλο χέρι τραβά'] },
          { hip: [80, 64], t: 0, f1: [52, 72], f2: [28, 67], w1: [118, 14], w2: [74, 92], d: 3000, p: ['Shoulders stay down, hold', 'Οι ώμοι μένουν κάτω, κρατήστε'] },
          { hip: [80, 64], t: 0, f1: [28, 62], f2: [28, 67], w1: [118, 14], w2: [118, 114], d: 1300, p: ['Back, then the other leg', 'Πίσω, μετά το άλλο πόδι'] }] },
    hs: { g: 'cool', en: { n: 'Hamstring stretch', a: 'Διάταση οπίσθιων μηριαίων', c: ['Sit, one leg straight, the other bent', 'Lean forward from the hips, reach toward the foot', 'Straight knee not locked; 20–30 s, then switch'] },
      gr: { n: 'Διάταση οπίσθιων μηριαίων', a: 'Hamstring stretch', c: ['Καθιστοί, το ένα πόδι τεντωμένο, το άλλο λυγισμένο', 'Γείρετε μπροστά από τη λεκάνη, φτάστε προς το πόδι', 'Το τεντωμένο γόνατο όχι κλειδωμένο· 20–30 δευτ., μετά αλλάξτε'] },
      k: [{ hip: [66, 116], t: -90, f1: [118, 118], f2: [90, 118], w1: [64, 118], w2: [68, 118], d: 1000, p: ['Sit tall', 'Καθιστοί, όρθια πλάτη'] },
          { hip: [66, 116], t: -35, f1: [118, 118], f2: [90, 118], w1: [118, 114], w2: [120, 114], d: 1600, p: ['Lean forward from the hips', 'Γείρετε μπροστά από τη λεκάνη'] },
          { hip: [66, 116], t: -35, f1: [118, 118], f2: [90, 118], w1: [118, 114], w2: [120, 114], d: 3000, p: ['Hold 20–30 seconds', 'Κρατήστε 20–30 δευτερόλεπτα'] },
          { hip: [66, 116], t: -90, f1: [118, 118], f2: [90, 118], w1: [64, 118], w2: [68, 118], d: 1300, p: ['Sit up, then switch legs', 'Ανεβείτε, μετά το άλλο πόδι'] }] },
    // Gentle start: no floor work, a chair and a wall for support
    ar: { g: 'gentle', tall: 1, en: { n: 'Arm raises', a: 'Άρσεις χεριών', c: ['Stand tall, hold a chair with one hand if you need', 'Raise the arms forward, then overhead', 'Lower slowly; 5 slow reps'] },
      gr: { n: 'Άρσεις χεριών', a: 'Arm raises', c: ['Όρθιοι, κρατηθείτε από καρέκλα με το ένα χέρι αν χρειάζεται', 'Σηκώστε τα χέρια μπροστά, μετά ψηλά', 'Κατεβάστε αργά· 5 αργές επαναλήψεις'] },
      k: [{ hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [101, 67], w2: [103, 67], d: 1500, p: ['Lower slowly', 'Κατεβάστε αργά'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [137, 31], w2: [139, 31], d: 1200, p: ['Raise the arms forward', 'Σηκώστε τα χέρια μπροστά'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [104, -7], w2: [106, -7], d: 1200, p: ['Up overhead', 'Ψηλά πάνω από το κεφάλι'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [104, -7], w2: [106, -7], d: 500, p: ['Up overhead', 'Ψηλά πάνω από το κεφάλι'] }] },
    wp: { g: 'gentle', prop: 'wall', en: { n: 'Wall push-up', a: 'Κάμψεις στον τοίχο', c: ['Hands on the wall at shoulder height, feet a step back', 'Body straight, bend the elbows, chest toward the wall', 'Lower in 2 seconds, push back in 1'], e: 'feet closer to the wall', h: 'hands on a kitchen counter' },
      gr: { n: 'Κάμψεις στον τοίχο', a: 'Wall push-up', c: ['Χέρια στον τοίχο στο ύψος των ώμων, πόδια ένα βήμα πίσω', 'Σώμα ίσιο, λυγίστε τους αγκώνες, στήθος προς τον τοίχο', 'Κάτω σε 2 δευτερόλεπτα, πίσω σε 1'], e: 'πόδια πιο κοντά στον τοίχο', h: 'χέρια σε πάγκο κουζίνας' },
      k: [{ hip: [117, 72.9], t: -65, piv: 1, f1: [95, 120], f2: [95, 120], w1: [166, 47], w2: [167, 48], d: 1000, p: ['Push back', 'Σπρώξτε πίσω'] },
          { hip: [124.8, 77.4], t: -55, piv: 1, f1: [95, 120], f2: [95, 120], w1: [166, 47], w2: [167, 48], d: 2000, p: ['Chest toward the wall', 'Στήθος προς τον τοίχο'] },
          { hip: [124.8, 77.4], t: -55, piv: 1, f1: [95, 120], f2: [95, 120], w1: [166, 47], w2: [167, 48], d: 300, p: ['Chest toward the wall', 'Στήθος προς τον τοίχο'] },
          { hip: [117, 72.9], t: -65, piv: 1, f1: [95, 120], f2: [95, 120], w1: [166, 47], w2: [167, 48], d: 700, p: ['Push back', 'Σπρώξτε πίσω'] }] },
    ss: { g: 'gentle', prop: 'chairL', en: { n: 'Sit to stand', a: 'Σήκωμα από καρέκλα', c: ['Sit near the front of a steady chair, feet flat', 'Lean forward, then stand up through the heels', 'Sit back down slowly'], e: 'push up with your hands on the chair', h: 'arms crossed, 3 seconds down' },
      gr: { n: 'Σήκωμα από καρέκλα', a: 'Sit to stand', c: ['Καθιστοί στην άκρη σταθερής καρέκλας, πέλματα στο πάτωμα', 'Γείρετε μπροστά και σηκωθείτε από τις φτέρνες', 'Καθίστε πάλι αργά'], e: 'σπρώξτε με τα χέρια στην καρέκλα', h: 'χέρια σταυρωμένα, 3 δευτερόλεπτα κάτω' },
      k: [{ hip: [82, 93], t: -82, f1: [104, 120], f2: [106, 120], w1: [118, 61], w2: [120, 61], d: 900, p: ['Sit tall, arms forward', 'Καθιστοί, χέρια μπροστά'] },
          { hip: [84, 92], t: -52, f1: [104, 120], f2: [106, 120], w1: [142, 69], w2: [144, 69], d: 900, p: ['Lean forward', 'Γείρετε μπροστά'] },
          { hip: [103, 68], t: -88, f1: [104, 120], f2: [106, 120], w1: [139, 36], w2: [141, 36], d: 1100, p: ['Stand up', 'Σηκωθείτε'] },
          { hip: [88, 86], t: -56, f1: [104, 120], f2: [106, 120], w1: [143, 63], w2: [145, 63], d: 1300, p: ['Sit back down slowly', 'Καθίστε αργά'] },
          { hip: [82, 93], t: -82, f1: [104, 120], f2: [106, 120], w1: [118, 61], w2: [120, 61], d: 900, p: ['Sit back down slowly', 'Καθίστε αργά'] }] },
    hr: { g: 'gentle', prop: 'chairR', len: { UA: 22, FA: 22 }, en: { n: 'Heel raise', a: 'Άνοδος στις μύτες', c: ['Stand tall, hold the back of a chair', 'Rise onto your toes', 'Lower slowly'], e: 'both hands on the chair, small rise', h: 'pause 2 seconds at the top' },
      gr: { n: 'Άνοδος στις μύτες', a: 'Heel raise', c: ['Όρθιοι, κρατηθείτε από την πλάτη καρέκλας', 'Ανεβείτε στις μύτες', 'Κατεβείτε αργά'], e: 'και τα δύο χέρια στην καρέκλα, μικρή άνοδος', h: 'παύση 2 δευτερόλεπτα πάνω' },
      k: [{ hip: [110, 68], t: -90, f1: [110, 120], f2: [112, 120], w1: [126, 63], w2: [112, 67], d: 1500, p: ['Lower slowly', 'Κατεβείτε αργά'] },
          { hip: [110, 62], t: -90, f1: [110, 114], f2: [112, 114], w1: [126, 63], w2: [112, 61], d: 1200, p: ['Rise onto your toes', 'Ανεβείτε στις μύτες'] },
          { hip: [110, 62], t: -90, f1: [110, 114], f2: [112, 114], w1: [126, 63], w2: [112, 61], d: 600, p: ['Rise onto your toes', 'Ανεβείτε στις μύτες'] }] },
    wpl: { g: 'gentle', prop: 'wall', en: { n: 'Wall plank', a: 'Σανίδα στον τοίχο', c: ['Forearms on the wall, step the feet back', 'Straight line from head to heels', 'Tighten the stomach and keep breathing'], e: 'feet closer to the wall', h: 'forearms on a kitchen counter' },
      gr: { n: 'Σανίδα στον τοίχο', a: 'Wall plank', c: ['Πήχεις στον τοίχο, πόδια ένα βήμα πίσω', 'Ευθεία γραμμή από το κεφάλι ως τις φτέρνες', 'Σφίξτε την κοιλιά και αναπνέετε'], e: 'πόδια πιο κοντά στον τοίχο', h: 'πήχεις σε πάγκο κουζίνας' },
      k: [{ hip: [122.1, 80.7], t: -49.1, piv: 1, f1: [88, 120], f2: [88, 120], w1: [166, 35], w2: [167, 35], d: 1500, p: ['Hold: straight line, breathe in', 'Κρατήστε: ευθεία γραμμή, εισπνοή'] },
          { hip: [122.1, 80.2], t: -49.6, piv: 1, f1: [88, 120], f2: [88, 120], w1: [166, 35], w2: [167, 35], d: 1500, p: ['Hold: breathe out', 'Κρατήστε: εκπνοή'] }] },
    sm: { g: 'gentle', prop: 'chairL', en: { n: 'Seated march', a: 'Βάδισμα σε καρέκλα', c: ['Sit tall near the front of the chair', 'Lift one knee, then the other', 'Left and right is 1 rep; keep the back straight'], e: 'small lifts', h: 'swing the arms too' },
      gr: { n: 'Βάδισμα σε καρέκλα', a: 'Seated march', c: ['Καθιστοί όρθια στην άκρη της καρέκλας', 'Σηκώστε το ένα γόνατο, μετά το άλλο', 'Αριστερό και δεξί είναι 1 επανάληψη· πλάτη ίσια'], e: 'μικρές άρσεις', h: 'κουνήστε και τα χέρια' },
      k: [{ hip: [82, 93], t: -86, f1: [104, 120], f2: [102, 120], w1: [95, 89], w2: [97, 89], d: 500, p: ['Down', 'Κάτω'] },
          { hip: [82, 93], t: -86, f1: [104, 104], f2: [102, 120], w1: [95, 85], w2: [97, 89], d: 500, p: ['Lift one knee', 'Σηκώστε το ένα γόνατο'] },
          { hip: [82, 93], t: -86, f1: [104, 120], f2: [102, 120], w1: [95, 89], w2: [97, 89], d: 500, p: ['Down', 'Κάτω'] },
          { hip: [82, 93], t: -86, f1: [104, 120], f2: [102, 104], w1: [95, 89], w2: [97, 85], d: 500, p: ['Other knee', 'Το άλλο γόνατο'] }] },
    ys: { g: 'gentle', view: 'front', tall: 1, en: { n: 'Standing Y raise', a: 'Άρσεις Y όρθιοι', c: ['Stand tall, arms at your sides, thumbs up', 'Raise the arms in a Y, squeeze the shoulder blades', 'Hold 2 seconds, lower slowly'], e: 'raise the arms to shoulder height', h: 'lower in 3 seconds' },
      gr: { n: 'Άρσεις Y όρθιοι', a: 'Standing Y raise', c: ['Όρθιοι, χέρια στο πλάι, αντίχειρες πάνω', 'Σηκώστε τα χέρια σε Y, σφίξτε τις ωμοπλάτες', 'Κρατήστε 2 δευτερόλεπτα, κατεβάστε αργά'], e: 'σηκώστε τα χέρια ως το ύψος των ώμων', h: 'κατεβάστε σε 3 δευτερόλεπτα' },
      k: [Object.assign({}, F, { w1: [84, 68], w2: [106, 68], eb: 1, eb2: -1, d: 1600, p: ['Lower slowly', 'Κατεβάστε αργά'] }),
          Object.assign({}, F, { w1: [77, 0], w2: [113, 0], eb: 1, eb2: -1, d: 1400, p: ['Raise the arms in a Y', 'Σηκώστε τα χέρια σε Y'] }),
          Object.assign({}, F, { w1: [77, 0], w2: [113, 0], eb: 1, eb2: -1, d: 1500, p: ['Squeeze the shoulder blades, hold', 'Σφίξτε τις ωμοπλάτες, κρατήστε'] })] },
    sh: { g: 'gentle', prop: 'chairL', en: { n: 'Seated hamstring stretch', a: 'Διάταση οπίσθιων μηριαίων σε καρέκλα', c: ['Sit near the front of the chair, one leg straight, heel down', 'Lean forward from the hips, back straight', 'Feel it behind the thigh; 20–30 s, then switch'] },
      gr: { n: 'Διάταση οπίσθιων μηριαίων σε καρέκλα', a: 'Seated hamstring stretch', c: ['Καθιστοί στην άκρη της καρέκλας, το ένα πόδι τεντωμένο, φτέρνα κάτω', 'Γείρετε μπροστά από τη λεκάνη, πλάτη ίσια', 'Νιώθετε τη διάταση πίσω στον μηρό· 20–30 δευτ., μετά αλλάξτε'] },
      k: [{ hip: [84, 93], t: -88, f1: [130, 117], f2: [102, 120], w1: [100, 88], w2: [101, 88], d: 1300, p: ['Sit up, then switch legs', 'Ανεβείτε, μετά το άλλο πόδι'] },
          { hip: [84, 93], t: -88, f1: [130, 117], f2: [102, 120], w1: [100, 88], w2: [101, 88], d: 800, p: ['Sit tall, one leg straight', 'Καθιστοί όρθια, το ένα πόδι τεντωμένο'] },
          { hip: [84, 93], t: -52, f1: [130, 117], f2: [102, 120], w1: [123, 97], w2: [124, 97], d: 1600, p: ['Lean forward from the hips', 'Γείρετε μπροστά από τη λεκάνη'] },
          { hip: [84, 93], t: -52, f1: [130, 117], f2: [102, 120], w1: [123, 97], w2: [124, 97], d: 3000, p: ['Hold 20–30 seconds', 'Κρατήστε 20–30 δευτερόλεπτα'] }] },
    sk: { g: 'gentle', prop: 'chairL', en: { n: 'Seated knee hug', a: 'Αγκάλιασμα γονάτου σε καρέκλα', c: ['Sit tall near the front of the chair', 'Lift one knee, hands around the shin', 'Gently pull it toward your chest; 20–30 s, then switch'] },
      gr: { n: 'Αγκάλιασμα γονάτου σε καρέκλα', a: 'Seated knee hug', c: ['Καθιστοί όρθια στην άκρη της καρέκλας', 'Σηκώστε το ένα γόνατο, χέρια γύρω από την κνήμη', 'Τραβήξτε το απαλά προς το στήθος· 20–30 δευτ., μετά αλλάξτε'] },
      k: [{ hip: [82, 93], t: -86, f1: [104, 120], f2: [102, 120], w1: [95, 89], w2: [97, 89], d: 1200, p: ['Lower, then the other knee', 'Κατεβάστε, μετά το άλλο γόνατο'] },
          { hip: [82, 93], t: -86, f1: [104, 120], f2: [102, 120], w1: [95, 89], w2: [97, 89], d: 800, p: ['Sit tall', 'Καθιστοί όρθια'] },
          { hip: [82, 93], t: -84, f1: [102, 100], f2: [102, 120], w1: [104, 84], w2: [105, 85], d: 1200, p: ['Lift one knee, hands around the shin', 'Σηκώστε το γόνατο, χέρια γύρω από την κνήμη'] },
          { hip: [82, 93], t: -84, f1: [102, 100], f2: [102, 120], w1: [104, 84], w2: [105, 85], d: 3000, p: ['Hug it toward your chest, hold', 'Τραβήξτε το προς το στήθος, κρατήστε'] }] },
  };
  const ORDER = { warm: ['mr', 'br', 'lu', 'sb', 'wm', 'pu'], main: ['pu', 'sq', 'lu', 'pl', 'fk', 'yr'], cool: ['oa', 'rl', 'th', 'so', 'hs'], gentle: ['ar', 'wp', 'ss', 'hr', 'wpl', 'sm', 'ys', 'sh', 'sk'] };
  const VIEW = { front: ['Seen from the front', 'Όψη από μπροστά'], top: ['Seen from above, lying on the floor', 'Όψη από πάνω, ξαπλωμένοι στο πάτωμα'] };

  const PROPS = {
    wall: '<line x1="171" y1="4" x2="171" y2="121.5" stroke="var(--floor)" stroke-width="4" stroke-linecap="round"/>',
    chairL: '<g stroke="var(--floor)" stroke-width="3" fill="none" stroke-linecap="round"><line x1="70" y1="100" x2="92" y2="100"/><line x1="72" y1="100" x2="72" y2="120"/><line x1="90" y1="100" x2="90" y2="120"/><line x1="70" y1="100" x2="70" y2="66"/></g>',
    chairR: '<g stroke="var(--floor)" stroke-width="3" fill="none" stroke-linecap="round"><line x1="126" y1="100" x2="148" y2="100"/><line x1="128" y1="100" x2="128" y2="120"/><line x1="146" y1="100" x2="146" y2="120"/><line x1="126" y1="100" x2="126" y2="64"/></g>'
  };
  function svg(id, label) {
    const m = M[id]; if (!m) return '';
    const vb = m.tall ? '0 -16 190 144' : '0 0 190 128';
    const floor = m.floor === 0 ? '' : '<line x1="6" y1="121.5" x2="184" y2="121.5" stroke="var(--floor)" stroke-width="3" stroke-linecap="round"/>';
    const guide = m.guide ? `<line x1="${m.guide[0][0]}" y1="${m.guide[0][1]}" x2="${m.guide[1][0]}" y2="${m.guide[1][1]}" stroke="var(--acc)" stroke-width="1.2" stroke-dasharray="4 4" opacity=".7"/>` : '';
    const aria = label ? `role="img" aria-label="${String(label).replace(/[&<>"']/g, '')}"` : 'aria-hidden="true"';
    return `<svg viewBox="${vb}" ${aria}>${floor}${PROPS[m.prop] || ''}${guide}<g class="fig" stroke="rgba(0,0,0,.3)" stroke-width=".7" stroke-linejoin="round"></g></svg>`;
  }
  // ---------- the person ----------
  // Draws a simple person (head with a face, neck, torso, tapered limbs, t-shirt, shorts, shoes)
  // over the joints that pose() works out. Returns a list of [tag, attributes], back to front.
  const COL = { skin: '#e2a77f', skin2: '#c48c69', shirt: '#2f74c0', shirt2: '#255d9b', shorts: '#4b5563', shorts2: '#3a424f',
    shoe: '#e4572e', shoe2: '#b9461f', hair: '#a9aeb4', eye: '#2a2a2a' };
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const unit = v => { const d = Math.hypot(v[0], v[1]) || 0.001; return [v[0] / d, v[1] / d] };
  const f1 = x => (Math.round(x * 10) / 10).toString();
  const pt = v => f1(v[0]) + ' ' + f1(v[1]);
  // A capsule from a (radius ra) to b (radius rb): a limb segment that tapers.
  function cap(a, b, ra, rb) {
    const u = unit(sub(b, a)), n = [-u[1], u[0]];
    return 'M' + pt(add(a, n, ra)) + 'L' + pt(add(b, n, rb)) + 'A' + f1(rb) + ' ' + f1(rb) + ' 0 0 0 ' + pt(add(b, n, -rb)) +
      'L' + pt(add(a, n, -ra)) + 'A' + f1(ra) + ' ' + f1(ra) + ' 0 0 0 ' + pt(add(a, n, ra)) + 'Z';
  }
  const P = (d, fill) => ['path', { d, fill }];
  const C = (c, r, fill) => ['circle', { cx: f1(c[0]), cy: f1(c[1]), r: f1(r), fill }];
  function person(p, face, view) {
    const dv = unit(sub(p.neck, p.hip)), fw = [-dv[1] * face, dv[0] * face];
    const out = [];
    const leg = (l, far) => {
      const [knee, ank] = l, sd = unit(sub(ank, knee));
      let fd = [-sd[1], sd[0]]; if (fd[0] * fw[0] + fd[1] * fw[1] < 0) fd = [-fd[0], -fd[1]];
      if (view) fd = sd;
      else if (ank[1] > 108 && ank[1] < 118.5 && Math.abs(sd[1]) > 0.85) fd = unit([fw[0] * 0.55, 0.85]);
      const sk = far ? COL.skin2 : COL.skin;
      out.push(P(cap(p.hip, knee, 5.1, 3.7), sk), P(cap(knee, ank, 3.7, 2.3), sk),
        P(cap(add(ank, sd, -0.6), add(ank, fd, view ? 3 : 6.2), 2.6, 2.1), far ? COL.shoe2 : COL.shoe),
        P(cap(p.hip, add(p.hip, sub(knee, p.hip), 0.5), 5.7, 5.1), far ? COL.shorts2 : COL.shorts));
    };
    const arm = (a, far) => {
      const [elb, wr] = a, sk = far ? COL.skin2 : COL.skin;
      // A hand resting on the floor lies flat, fingers forward, instead of pointing into the floor.
      const hd = !view && wr[1] > 115 ? [fw[0] >= 0 ? 1 : -1, 0] : unit(sub(wr, elb));
      out.push(P(cap(p.neck, elb, 3.4, 2.7), sk), P(cap(elb, wr, 2.7, 2.0), sk), P(cap(wr, add(wr, hd, 2.4), 2.3, 1.9), sk),
        P(cap(p.neck, add(p.neck, sub(elb, p.neck), 0.45), 4.1, 3.6), far ? COL.shirt2 : COL.shirt));
    };
    arm(p.a2, 1); leg(p.l2, 1);
    const sh = add(p.neck, dv, -3);
    out.push(P(cap(p.hip, sh, 7, 7), COL.shirt), P(cap(add(p.hip, dv, -1), add(p.hip, dv, 6), 7.3, 7.1), COL.shorts));
    leg(p.l1, 0);
    const H = add(p.neck, dv, 12.5);
    out.push(P(cap(add(p.neck, dv, 2), H, 2.8, 2.6), COL.skin), C(H, 7, COL.hair));
    if (view) {
      const sd = [-dv[1], dv[0]];
      out.push(C(add(H, dv, -1), 6.3, COL.skin), C(add(add(H, sd, 2.3), dv, -0.6), 0.9, COL.eye), C(add(add(H, sd, -2.3), dv, -0.6), 0.9, COL.eye),
        ['path', { d: 'M' + pt(add(add(H, sd, 1.6), dv, -3.4)) + 'Q' + pt(add(H, dv, -4.4)) + ' ' + pt(add(add(H, sd, -1.6), dv, -3.4)), fill: 'none', stroke: COL.eye, 'stroke-width': '.7' }]);
    } else {
      out.push(C(add(add(H, fw, 1.4), dv, -0.8), 6.3, COL.skin),
        P('M' + pt(add(add(H, fw, 5.6), dv, 0.9)) + 'L' + pt(add(add(H, fw, 8.1), dv, -0.9)) + 'L' + pt(add(add(H, fw, 5.6), dv, -1.7)) + 'Z', COL.skin),
        C(add(add(H, fw, 3.7), dv, 1.3), 0.9, COL.eye), C(add(add(H, fw, -0.6), dv, -0.4), 1.5, COL.skin2));
    }
    arm(p.a1, 0);
    return out;
  }
  // Attach an animation to an element that holds svg(id). getLang() returns 'en' or 'gr'.
  function make(root, id, phaseEl, getLang) {
    const m = M[id]; if (!m) return null;
    const L = Object.assign({}, BASE, m.len || {}), k = m.k, n = k.length, total = k.reduce((s, x) => s + x.d, 0);
    const g = root.querySelector('.fig'), face = m.face || 1, view = m.view ? 1 : 0, els = [];
    // Start from an empty figure: when a step restarts its animation (the rep count starting), the old
    // figure must go, or it stays frozen behind the new one.
    if (g) while (g.firstChild) g.removeChild(g.firstChild);
    let t = 0, last = -1;
    function draw() {
      if (!g) return;
      let r = t % total, i = 0; while (r > k[(i + 1) % n].d) { r -= k[(i + 1) % n].d; i++ }
      const j = (i + 1) % n, parts = person(pose(k[i], k[j], ease(Math.min(r / k[j].d, 1)), L), face, view);
      parts.forEach(([tag, at], x) => {
        let e = els[x];
        if (!e || e.tagName !== tag) { e = document.createElementNS('http://www.w3.org/2000/svg', tag); if (els[x]) g.replaceChild(e, els[x]); else g.appendChild(e); els[x] = e }
        for (const a in at) e.setAttribute(a, at[a]);
      });
      // A pose can have fewer parts than the last one (e.g. a foot or face detail): remove the leftovers,
      // or they stay drawn where they were.
      while (els.length > parts.length) { const e = els.pop(); if (e.parentNode === g) g.removeChild(e) }
      if (phaseEl && j !== last) { last = j; phaseEl.textContent = k[j].p[getLang() === 'gr' ? 1 : 0] }
    }
    draw();
    return { step(dt) { t += dt; draw() }, relabel() { last = -1; draw() }, alive: () => root.isConnected };
  }
  return { M, ORDER, VIEW, svg, make, pose, person, BASE };
})();
