// Calisthenics coach: every move in the plan, drawn as a looping stick figure.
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
    const hip = P('hip'), t = lerp(p.t, q.t, u), dv = dir(t);
    const neck = [hip[0] + dv[0] * L.T, hip[1] + dv[1] * L.T], head = [neck[0] + dv[0] * 10, neck[1] + dv[1] * 10];
    const kb = q.kb ?? -1, eb = q.eb ?? 1, kb2 = q.kb2 ?? kb, eb2 = q.eb2 ?? eb;
    return { hip, neck, head,
      l1: ik(hip, P('f1'), L.TH, L.SH, kb), l2: ik(hip, P('f2'), L.TH, L.SH, kb2),
      a1: ik(neck, P('w1'), L.UA, L.FA, eb), a2: ik(neck, P('w2'), L.UA, L.FA, eb2) };
  }
  // Mirror a front-view pose across x = c (for "other side").
  const mx = (v, c) => [2 * c - v[0], v[1]];
  function mirror(k, c, p) {
    const o = Object.assign({}, k, { hip: mx(k.hip, c), f1: mx(k.f1, c), f2: mx(k.f2, c), w1: mx(k.w1, c), w2: mx(k.w2, c), t: -180 - k.t });
    for (const s of ['kb', 'kb2', 'eb', 'eb2']) if (k[s] != null) o[s] = -k[s];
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
      k: [{ hip: [100, 68], t: -90, f1: [104, 106], f2: [101, 120], w1: [91, 67], w2: [109, 67], d: 450, p: ['Knee up, opposite arm forward', 'Γόνατο πάνω, αντίθετο χέρι μπροστά'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [100, 68], w2: [101, 68], d: 450, p: ['Foot down', 'Πόδι κάτω'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [104, 106], w1: [109, 67], w2: [91, 67], d: 450, p: ['Other knee up', 'Το άλλο γόνατο πάνω'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [100, 68], w2: [101, 68], d: 450, p: ['Foot down', 'Πόδι κάτω'] }] },
    br: { g: 'warm', tall: 1, en: { n: 'Bend and reach', a: 'Κάμψη και τέντωμα', c: ['Feet wide, arms overhead', 'Bend the knees a little, round the back and reach between the legs', 'Only as far as is comfortable; 5 slow reps'] },
      gr: { n: 'Κάμψη και τέντωμα', a: 'Bend and reach', c: ['Πόδια ανοιχτά, χέρια ψηλά', 'Λυγίστε λίγο τα γόνατα, καμπουριάστε και φτάστε ανάμεσα στα πόδια', 'Μόνο όσο είναι άνετο· 5 αργές επαναλήψεις'] },
      k: [{ hip: [100, 68], t: -90, f1: [100, 120], f2: [102, 120], w1: [100, -8], w2: [102, -8], d: 900, p: ['Arms overhead', 'Χέρια ψηλά'] },
          { hip: [95, 76], t: 40, f1: [100, 120], f2: [102, 120], w1: [90, 118], w2: [92, 118], d: 1800, p: ['Reach between the legs, look back', 'Φτάστε ανάμεσα στα πόδια, κοιτάξτε πίσω'] },
          { hip: [95, 76], t: 40, f1: [100, 120], f2: [102, 120], w1: [90, 118], w2: [92, 118], d: 400, p: ['Reach between the legs, look back', 'Φτάστε ανάμεσα στα πόδια, κοιτάξτε πίσω'] },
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
      k: [{ hip: [87.1, 98], t: -25, kb: 1, f1: [40, 120], f2: [40.5, 120], w1: [122, 120], w2: [124, 120], d: 700, p: ['Top: body straight', 'Πάνω: σώμα ίσιο'] },
          { hip: [91.7, 114.2], t: -6.4, kb: 1, f1: [40, 120], f2: [40.5, 120], w1: [122, 120], w2: [124, 120], d: 2000, p: ['Lower slowly', 'Κατεβείτε αργά'] },
          { hip: [91.7, 114.2], t: -6.4, kb: 1, f1: [40, 120], f2: [40.5, 120], w1: [122, 120], w2: [124, 120], d: 300, p: ['Chest just above the floor', 'Στήθος λίγο πάνω από το πάτωμα'] },
          { hip: [87.1, 98], t: -25, kb: 1, f1: [40, 120], f2: [40.5, 120], w1: [122, 120], w2: [124, 120], d: 1000, p: ['Push up', 'Σπρώξτε πάνω'] }] },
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
      k: [{ hip: [90.8, 109], t: -12.2, kb: 1, f1: [40, 120], f2: [40.5, 120], w1: [147, 120], w2: [149, 120], d: 1600, p: ['Hold: breathe in', 'Κρατήστε: εισπνοή'] },
          { hip: [90.8, 108.4], t: -12.6, kb: 1, f1: [40, 120], f2: [40.5, 120], w1: [147, 120], w2: [149, 120], d: 1600, p: ['Hold: breathe out', 'Κρατήστε: εκπνοή'] }] },
    fk: { g: 'main', en: { n: 'Flutter kick', a: 'Ψαλιδάκι', c: ['On your back, hands under the hips', 'Small kicks a few inches off the floor', 'Lower back stays pressed to the floor'], e: 'knees bent, march one foot at a time', h: 'shoulders lifted off the floor' },
      gr: { n: 'Ψαλιδάκι', a: 'Flutter kick', c: ['Ανάσκελα, χέρια κάτω από τη λεκάνη', 'Μικρά κτυπήματα λίγο πάνω από το πάτωμα', 'Η μέση μένει κολλημένη στο πάτωμα'], e: 'γόνατα λυγισμένα, ένα πόδι τη φορά', h: 'ώμοι σηκωμένοι από το πάτωμα' },
      k: [{ hip: [85, 113], t: 0, f1: [36, 102], f2: [36, 111], w1: [86, 115], w2: [88, 115], eb: -1, d: 550, p: ['Left, right…', 'Αριστερό, δεξί…'] },
          { hip: [85, 113], t: 0, f1: [36, 111], f2: [36, 102], w1: [86, 115], w2: [88, 115], eb: -1, d: 550, p: ['Left, right…', 'Αριστερό, δεξί…'] }] },
    yr: { g: 'main', en: { n: 'Prone Y raise', a: 'Άρσεις Y μπρούμυτα', c: ['Face down, arms forward in a Y shape, thumbs up', 'Lift the arms, squeeze the shoulder blades', 'Forehead stays down; don’t arch the neck'], e: 'lift the arms only an inch', h: 'Y raise, then T raise, as one rep' },
      gr: { n: 'Άρσεις Y μπρούμυτα', a: 'Prone Y raise', c: ['Μπρούμυτα, χέρια μπροστά σε σχήμα Y, αντίχειρες πάνω', 'Σηκώστε τα χέρια, σφίξτε τις ωμοπλάτες', 'Το μέτωπο μένει κάτω· μη γέρνετε τον αυχένα πίσω'], e: 'σηκώστε τα χέρια μόνο λίγο', h: 'άρση Y και μετά άρση T, ως μία επανάληψη' },
      k: [{ hip: [80, 113], t: 0, kb: 1, f1: [28, 118], f2: [28.5, 118.5], w1: [156, 117], w2: [158, 118], eb: -1, d: 700, p: ['Arms resting forward', 'Χέρια μπροστά στο πάτωμα'] },
          { hip: [80, 113], t: 0, kb: 1, f1: [28, 118], f2: [28.5, 118.5], w1: [154, 100], w2: [156, 101], eb: -1, d: 1000, p: ['Lift', 'Σηκώστε'] },
          { hip: [80, 113], t: 0, kb: 1, f1: [28, 118], f2: [28.5, 118.5], w1: [154, 100], w2: [156, 101], eb: -1, d: 2000, p: ['Hold 2 seconds', 'Κρατήστε 2 δευτερόλεπτα'] },
          { hip: [80, 113], t: 0, kb: 1, f1: [28, 118], f2: [28.5, 118.5], w1: [156, 117], w2: [158, 118], eb: -1, d: 1200, p: ['Lower slowly', 'Κατεβάστε αργά'] }] },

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
          { hip: [100, 68], t: -90, f1: [82, 75], f2: [101, 120], w1: [84, 76], w2: [126, 66], d: 1400, p: ['Heel to your seat, knee down', 'Φτέρνα στα γλουτιαία, γόνατο κάτω'] },
          { hip: [100, 68], t: -90, f1: [82, 75], f2: [101, 120], w1: [84, 76], w2: [126, 66], d: 3000, p: ['Hold 20–30 seconds', 'Κρατήστε 20–30 δευτερόλεπτα'] },
          { hip: [100, 68], t: -90, f1: [99, 120], f2: [101, 120], w1: [98, 78], w2: [126, 66], d: 1200, p: ['Lower the foot, then switch legs', 'Κατεβάστε το πόδι, μετά το άλλο'] }] },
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
          { hip: [66, 116], t: -90, f1: [118, 118], f2: [90, 118], w1: [64, 118], w2: [68, 118], d: 1300, p: ['Sit up, then switch legs', 'Ανεβείτε, μετά το άλλο πόδι'] }] }
  };
  const ORDER = { warm: ['mr', 'br', 'lu', 'sb', 'wm', 'pu'], main: ['pu', 'sq', 'lu', 'pl', 'fk', 'yr'], cool: ['oa', 'rl', 'th', 'so', 'hs'] };
  const VIEW = { front: ['Seen from the front', 'Όψη από μπροστά'], top: ['Seen from above, lying on the floor', 'Όψη από πάνω, ξαπλωμένοι στο πάτωμα'] };

  const PROPS = {
    chairL: '<g stroke="var(--floor)" stroke-width="3" fill="none" stroke-linecap="round"><line x1="70" y1="100" x2="92" y2="100"/><line x1="72" y1="100" x2="72" y2="120"/><line x1="90" y1="100" x2="90" y2="120"/><line x1="70" y1="100" x2="70" y2="66"/></g>',
    chairR: '<g stroke="var(--floor)" stroke-width="3" fill="none" stroke-linecap="round"><line x1="126" y1="100" x2="148" y2="100"/><line x1="128" y1="100" x2="128" y2="120"/><line x1="146" y1="100" x2="146" y2="120"/><line x1="126" y1="100" x2="126" y2="64"/></g>'
  };
  function svg(id, label) {
    const m = M[id]; if (!m) return '';
    const vb = m.tall ? '0 -16 190 144' : '0 0 190 128';
    const floor = m.floor === 0 ? '' : '<line x1="6" y1="121.5" x2="184" y2="121.5" stroke="var(--floor)" stroke-width="3" stroke-linecap="round"/>';
    const guide = m.guide ? `<line x1="${m.guide[0][0]}" y1="${m.guide[0][1]}" x2="${m.guide[1][0]}" y2="${m.guide[1][1]}" stroke="var(--acc)" stroke-width="1.2" stroke-dasharray="4 4" opacity=".7"/>` : '';
    const aria = label ? `role="img" aria-label="${String(label).replace(/[&<>"']/g, '')}"` : 'aria-hidden="true"';
    return `<svg viewBox="${vb}" ${aria}>${floor}${PROPS[m.prop] || ''}${guide}<g fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline class="L2" stroke="var(--far)" stroke-width="5"/><polyline class="A2" stroke="var(--far)" stroke-width="4.5"/><line class="B" stroke="var(--ink)" stroke-width="6"/><polyline class="L1" stroke="var(--ink)" stroke-width="5.5"/><polyline class="A1" stroke="var(--ink)" stroke-width="5"/></g><circle class="H" r="7.5" fill="var(--ink)"/></svg>`;
  }
  const pl = (a, b, c) => [a, b, c].map(v => v[0].toFixed(1) + ',' + v[1].toFixed(1)).join(' ');
  // Attach an animation to an element that holds svg(id). getLang() returns 'en' or 'gr'.
  function make(root, id, phaseEl, getLang) {
    const m = M[id]; if (!m) return null;
    const L = Object.assign({}, BASE, m.len || {}), k = m.k, n = k.length, total = k.reduce((s, x) => s + x.d, 0);
    const q = s => root.querySelector(s), el = { L1: q('.L1'), L2: q('.L2'), A1: q('.A1'), A2: q('.A2'), B: q('.B'), H: q('.H') };
    let t = 0, last = -1;
    function draw() {
      if (!el.B) return;
      let r = t % total, i = 0; while (r > k[(i + 1) % n].d) { r -= k[(i + 1) % n].d; i++ }
      const j = (i + 1) % n, p = pose(k[i], k[j], ease(Math.min(r / k[j].d, 1)), L);
      el.L1.setAttribute('points', pl(p.hip, p.l1[0], p.l1[1])); el.L2.setAttribute('points', pl(p.hip, p.l2[0], p.l2[1]));
      el.A1.setAttribute('points', pl(p.neck, p.a1[0], p.a1[1])); el.A2.setAttribute('points', pl(p.neck, p.a2[0], p.a2[1]));
      el.B.setAttribute('x1', p.hip[0]); el.B.setAttribute('y1', p.hip[1]); el.B.setAttribute('x2', p.neck[0]); el.B.setAttribute('y2', p.neck[1]);
      el.H.setAttribute('cx', p.head[0]); el.H.setAttribute('cy', p.head[1]);
      if (phaseEl && j !== last) { last = j; phaseEl.textContent = k[j].p[getLang() === 'gr' ? 1 : 0] }
    }
    draw();
    return { step(dt) { t += dt; draw() }, relabel() { last = -1; draw() }, alive: () => root.isConnected };
  }
  return { M, ORDER, VIEW, svg, make, pose, BASE };
})();
