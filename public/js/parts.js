// Aircraft + part metadata. Node names match the GLB exactly.
export const AIRCRAFT = {
  id: 'widebody',
  name: { ar: 'طائرة ركاب عريضة البدن', en: 'Wide-body airliner' },
  sub:  { ar: 'نموذج تعليمي · مقياس 1:200', en: 'Teaching model · 1:200' },
  kicker: { ar: 'مشروع قسم هندسة الطيران', en: 'Aerospace engineering project' },
  specs: [
    { k: { ar: 'الطول', en: 'Length' }, v: { ar: '64.2 م', en: '64.2 m' } },
    { k: { ar: 'الباع', en: 'Span' },   v: { ar: '60.3 م', en: '60.3 m' } },
    { k: { ar: 'الارتفاع', en: 'Height' }, v: { ar: '17 م', en: '17 m' } },
    { k: { ar: 'المقاعد', en: 'Seats' }, v: { ar: '3-3-3 · 9 في الصف', en: '3-3-3 · 9 abreast' } },
  ],
  desc: {
    ar: 'اسحب بإصبع واحد تلفّها، وبإصبعين تقرّب وتبعد وتحريك الكادر. اضغط على أي قطعة تشوف اسمها وشرحها، أو ابدأ من تبويب «الدرس» لشرح مرتّب من المقدمة للذيل.',
    en: 'Drag with one finger to turn it, pinch to zoom and pan. Tap any part for its name and description, or open the Lecture tab for a guided pass from nose to tail.',
  },
};

// explode vectors are in aircraft-length units (1 = 63 m), applied * explode/100
export const PARTS = [
  {
    id: 'Fuselage', cat: { ar: 'الهيكل', en: 'Structure' },
    name: { ar: 'جسم الطائرة', en: 'Fuselage' },
    desc: {
      ar: 'الجسم الرئيسي المبني على طريقة القشرة المشدودة (semi-monocoque): جلد معدني رقيق يحمل جزءًا من الحمل، وتقوّيه حلقات (frames) وعوارض طولية (stringers). جوّاه مقصورة مضغوطة بضغط تشغيل يقارب 0.6 بار فرق عن الخارج، وده اللي يخلّي الطيران على ارتفاع 11 كم ممكن للركاب.',
      en: 'The main body, built semi-monocoque: thin metal skin carries part of the load, stiffened by frames and stringers. Inside is the pressurised cabin, roughly 0.6 bar above ambient, which is what makes cruising at 11 km survivable for passengers.',
    },
    chips: [{ k: { ar: 'البناء', en: 'Build' }, v: { ar: 'قشرة مشدودة', en: 'Semi-monocoque' } },
            { k: { ar: 'القطر', en: 'Diameter' }, v: { ar: '5.8 م', en: '5.8 m' } }],
    explode: [0, 0, 0], anchor: [0, 1.2, 0.1],
  },
  {
    id: 'Cabin windows', cat: { ar: 'المقصورة', en: 'Cabin' },
    name: { ar: 'شبابيك المقصورة', en: 'Cabin windows' },
    desc: {
      ar: 'كل شباك وحدة مستقلة بحواف مدوّرة، لأن الحواف الحادة تعمل كمركّز إجهاد في الجلد المضغوط. الزجاج مركّب في إطار مطاطي يسمح بتمدد الجلد، والفتحة الداخلية أصغر من الخارجية عشان تتوزّع الأحمال على مساحة أكبر.',
      en: 'Each window is a separate unit with rounded corners, because sharp corners concentrate stress in the pressurised skin. The pane sits in an elastomer seal that lets the skin flex, and the inner opening is smaller than the outer one to spread the load.',
    },
    chips: [{ k: { ar: 'النوع', en: 'Type' }, v: { ar: 'حواف مدوّرة', en: 'Rounded corner' } }],
    explode: [0, 0.19, 0],
  },
  {
    id: 'Door seams', cat: { ar: 'الهيكل', en: 'Structure' },
    name: { ar: 'أبواب الركاب', en: 'Passenger doors' },
    desc: {
      ar: 'الأبواب مقاسها متوافق مع مخارج الطوارئ (Type A)، وبتفتح للخارج بعد ما تتحرك جوّه الأول، وده اللي يمنعها تفتح لوحدها بسبب فرق الضغط. كل باب مربوط بإطار مقوّى حواليه عشان الفتحة ما تضعّفش الحلقة المضغوطة.',
      en: 'The doors are sized as Type A emergency exits. They move inward first, then swing out, so cabin pressure keeps them shut on its own. Each opening is ringed by a reinforced frame so the cut-out does not weaken the pressure shell.',
    },
    chips: [{ k: { ar: 'الفتح', en: 'Opening' }, v: { ar: 'للداخل ثم للخارج', en: 'Inward then out' } }],
    explode: [0, 0.05, 0],
  },
  {
    id: 'Wings', cat: { ar: 'الجناح', en: 'Wing' },
    name: { ar: 'الجناح', en: 'Wing' },
    desc: {
      ar: 'الجناح هو اللي يولّد الرفع: مقطع جنيحي (airfoil) بيخلّي الهوا يعدي أسرع من فوق فيقل الضغط ويزيد من تحت. الجناح مجنّح للخلف (sweep) عشان يؤخّر وصول الهوا لسرعة الصوت على المقدمة، وفيه winglets في الطرف لتقليل الدوامة الطرفية وال drag المستحث.',
      en: 'The wing makes the lift: an airfoil section speeds the air over the top, lowering pressure and raising it below. It is swept back to delay the onset of shock waves at cruise speed, and the tip devices cut the tip vortex and its induced drag.',
    },
    chips: [{ k: { ar: 'الباع', en: 'Span' }, v: { ar: '60.3 م', en: '60.3 m' } },
            { k: { ar: 'الجنح', en: 'Sweep' }, v: { ar: '≈ 30°', en: '≈ 30°' } }],
    explode: [0, -0.24, 0],
  },
  {
    id: 'Flap track fairings', cat: { ar: 'الجناح', en: 'Wing' },
    name: { ar: 'أغطية مسارات القلابات', en: 'Flap track fairings' },
    desc: {
      ar: 'القلابات (flaps) بتتحرك على قضبان معدنية تحت الجناح، والأغطية دي بتلفّ القضبان لتقليل المقاومة الهوائية. بتزيد زاوية الجناح وقت الإقلاع والهبوط فترفع معامل الرفع، وده اللي يخلّي الطائرة تطير بسرعة أقل.',
      en: 'Flaps run on tracks under the wing, and these fairings enclose those tracks to cut aerodynamic drag. Extending the flaps raises the wing camber and the lift coefficient, which lets the aircraft fly slower for take-off and landing.',
    },
    chips: [{ k: { ar: 'الوظيفة', en: 'Role' }, v: { ar: 'تقليل المقاومة', en: 'Drag reduction' } }],
    explode: [0, -0.34, 0.02],
  },
  {
    id: 'Wing-body fairing', cat: { ar: 'الهيكل', en: 'Structure' },
    name: { ar: 'صندوق الجناح', en: 'Wing-body fairing' },
    desc: {
      ar: 'الجزء اللي بيغطّي وصلة الجناح بجسم الطائرة. جوّاه صندوق الجناح: عصب رئيسي بيستقبل كل أحمال الرفع من الجناح وينقلها للهيكل، وهو أقوى جزء في الطائرة. الشكل الانسيابي برّه بيقلّل التداخل الهوائي بين الجناح والجسم.',
      en: 'It covers the wing-to-fuselage junction. Inside is the wing box: the main spar that takes the wing lift loads and passes them into the fuselage, the strongest structure on the aircraft. The aerodynamic shape outside reduces interference drag at the junction.',
    },
    chips: [{ k: { ar: 'جوّاه', en: 'Inside' }, v: { ar: 'صندوق الجناح', en: 'Wing box' } }],
    explode: [0, -0.44, 0],
  },
  {
    id: 'Engines', cat: { ar: 'الدفع', en: 'Propulsion' },
    name: { ar: 'المحرّكات', en: 'Engines' },
    desc: {
      ar: 'محرّكان توربوفان عالي الالتفافية. المروحة الكبيرة بتسحب كتلة هوا ضخمة بسرعة قليلة، جزء صغير منها يدخل قلب المحرك (combustor + turbines) والباقي يعدي من حوله، وده اللي يخلّي المحرك اقتصادي وهادئ. كل الدفع تقريبًا جاي من الهوا اللي بيعدي من برّه.',
      en: 'Two high-bypass turbofans. A large fan accelerates a big mass of air modestly; a small share goes through the core (combustor and turbines) and most bypasses it, which is what makes the engine efficient and quiet. Nearly all the thrust comes from the bypass air.',
    },
    chips: [{ k: { ar: 'النوع', en: 'Type' }, v: { ar: 'توربوفان', en: 'Turbofan' } },
            { k: { ar: 'الالتفافية', en: 'Bypass' }, v: { ar: 'عالية', en: 'High' } }],
    explode: [0, -0.30, 0.10],
  },
  {
    id: 'Pylons', cat: { ar: 'الدفع', en: 'Propulsion' },
    name: { ar: 'حوامل المحرّكات', en: 'Engine pylons' },
    desc: {
      ar: 'الحامل بينقل دفع المحرك للجناح، وفيه كمان خطوط الوقود والكهرباء والهوا المضغوط. مصمّم بحيث لو المحرك اتخلع في حالة طوارئ يفضل معلّق بحيث ما يضربش الجناح ولا الجسم.',
      en: 'The pylon passes engine thrust into the wing and carries fuel, electrical and bleed-air lines. It is designed so that if an engine separates in an emergency it stays attached in a way that cannot strike the wing or fuselage.',
    },
    chips: [{ k: { ar: 'الوظيفة', en: 'Role' }, v: { ar: 'نقل الدفع', en: 'Thrust transfer' } }],
    explode: [0, -0.16, 0.03],
  },
  {
    id: 'Tail', cat: { ar: 'التحكم', en: 'Control' },
    name: { ar: 'الذيل', en: 'Empennage' },
    desc: {
      ar: 'الذيل فيه الدفة الرأسية (rudder) اللي تحكم في الانحراف يمين وشمال، والموازن الأفقي (stabiliser + elevator) اللي يحكم في الميل لأعلى وأسفل ويثبّت الطائرة حول محورها العرضي. الفين نفسها بتحافظ على استقرار الاتجاه.',
      en: 'The tail carries the vertical fin and rudder for yaw, and the horizontal stabiliser and elevators for pitch, keeping the aircraft stable about its lateral axis. The fin provides directional stability in sideslip.',
    },
    chips: [{ k: { ar: 'المحاور', en: 'Axes' }, v: { ar: 'الانحراف والميل', en: 'Yaw + pitch' } }],
    explode: [0, 0.15, -0.28],
  },
  {
    id: 'Landing gear', cat: { ar: 'العتاد', en: 'Landing gear' },
    name: { ar: 'العتاد الرئيسي', en: 'Main landing gear' },
    desc: {
      ar: 'العتاد الرئيسي بيستقبل صدمة الهبوط كلها. فيه ممتص صدمات (oleo) بيحوّل الطاقة الحركية لحرارة عن طريق زيت بيتدفع من فتحة صغيرة، وده اللي يخلّي الهبوط ناعم بدل ما يكون ضربة واحدة. العجل نفسه بيفرمل، والعتاد بيتطبق جوّه الجسم بعد الإقلاع.',
      en: 'The main gear takes the whole landing impact. An oleo strut turns kinetic energy into heat by forcing oil through a small orifice, which is what makes the landing progressive instead of one hard blow. The wheels brake, and the gear retracts into the fuselage after take-off.',
    },
    chips: [{ k: { ar: 'الممتص', en: 'Damper' }, v: { ar: 'Oleo', en: 'Oleo' } }],
    explode: [0, -0.52, 0],
  },
  {
    id: 'Landing gear wheels', cat: { ar: 'العتاد', en: 'Landing gear' },
    name: { ar: 'عجل العتاد', en: 'Gear wheels' },
    desc: {
      ar: 'العجل مصمّم لتوزيع وزن الطائرة على المدرج: كل عجلة بتحمل جزء من الحمل الكلي، وعدد العجلات ومسافتها بيتحددوا من قوة تحمّل المدرج. الإطار فيه نيتروجين مش هوا، لأن النيتروجين ما بيدعمش الاحتراق وضغطه أثبت مع الحرارة.',
      en: 'The wheels spread the aircraft weight over the runway: each one carries a share of the total load, and their number and spacing come from the runway bearing strength. Tyres are inflated with nitrogen rather than air, because it will not support combustion and holds pressure more steadily with temperature.',
    },
    chips: [{ k: { ar: 'الغرفة', en: 'Inflation' }, v: { ar: 'نيتروجين', en: 'Nitrogen' } }],
    explode: [0, -0.66, 0],
  },
  {
    id: 'Gear doors', cat: { ar: 'العتاد', en: 'Landing gear' },
    name: { ar: 'أبواب العتاد', en: 'Gear doors' },
    desc: {
      ar: 'أغطية بتقفل على تجويف العتاد بعد ما يتطبق، عشان السطح يفضل ناعم والمقاومة الهوائية تقل. بتفتح قبل الهبوط بثواني وتقفل بعد الإقلاع، وكلها بتتحكم هيدروليكيًا.',
      en: 'Doors that close over the gear bay once the gear is up, keeping the outer surface smooth and the drag low. They open seconds before landing and close after take-off, driven hydraulically.',
    },
    chips: [{ k: { ar: 'التحكم', en: 'Actuation' }, v: { ar: 'هيدروليكي', en: 'Hydraulic' } }],
    explode: [0, -0.58, 0],
  },
  {
    id: 'Lights', cat: { ar: 'الأنظمة', en: 'Systems' },
    name: { ar: 'الأنوار', en: 'Lights' },
    desc: {
      ar: 'أنوار الملاحة: أحمر على الجناح الشمال وأخضر على اليمين، وده اللي بيحدّد اتجاه الطائرة لغيرها ليلًا. وفيه كمان أنوار ضد التصادم (strobe) بوميض قوي، وأنوار الهبوط اللي بتشتغل على المدرج.',
      en: 'Navigation lights: red on the left wingtip, green on the right, which tells other aircraft which way this one is pointing at night. Anti-collision strobes flash brightly, and landing lights illuminate the runway.',
    },
    chips: [{ k: { ar: 'الملاحة', en: 'Nav lights' }, v: { ar: 'أحمر / أخضر', en: 'Red / green' } }],
    explode: [0.24, 0.06, 0],
  },
  {
    id: 'Nose shell 22', cat: { ar: 'الأنف', en: 'Nose' },
    name: { ar: 'أنف الطائرة — العلوي', en: 'Nose — upper shell' },
    desc: {
      ar: 'مقدمة الطائرة: فيها الرادار (radome) اللي بيغطي هوائي الرادار الجوي، وقمرة القيادة. الأنف مدوّر عشان يقلّل مقاومة الموجة، وبيستقبل صدمة الطيور، فبيتبني أتخن من باقي الجلد.',
      en: 'The nose houses the radome that covers the weather radar antenna, and the flight deck. Its rounded shape cuts wave drag, and because it takes bird strikes its skin is built thicker than the rest of the fuselage.',
    },
    chips: [{ k: { ar: 'جوّاه', en: 'Contains' }, v: { ar: 'رادار + قمرة', en: 'Radar + flight deck' } }],
    explode: [0, 0.11, 0.30],
  },
  {
    id: 'Nose shell 24', cat: { ar: 'الأنف', en: 'Nose' },
    name: { ar: 'أنف الطائرة — الأسفل', en: 'Nose — lower shell' },
    desc: {
      ar: 'النصف السفلي من الأنف، وفيه تجويف عتاد المقدمة اللي يستقبل عجلة الأنف، ومكان هوائي الرادار من جوّه. الشكل الانسيابي هنا هو اللي يحدّد جزء كبير من مقاومة الطائرة.',
      en: 'The lower half of the nose, containing the nose-gear bay that receives the nose wheel, and the radar antenna behind the radome. The aerodynamic shape here sets a large part of the aircraft drag.',
    },
    chips: [{ k: { ar: 'جوّاه', en: 'Contains' }, v: { ar: 'عتاد المقدمة', en: 'Nose gear bay' } }],
    explode: [0, -0.11, 0.30],
  },
  {
    id: 'Nose livery stripe', cat: { ar: 'الأنف', en: 'Nose' },
    name: { ar: 'خط الدهان الأزرق', en: 'Livery cheatline' },
    desc: {
      ar: 'الخط الأزرق اللي بيلفّ على الأنف ويكمّل على طول الجسم. ده دهان مش هيكل: طبقة رقيقة فوق الطلاء الأبيض، ووزنه محسوب في وزن الطائرة الفارغ.',
      en: 'The blue band wrapping the nose and running along the fuselage. It is paint, not structure: a thin layer over the white topcoat, and its weight counts in the empty weight of the aircraft.',
    },
    chips: [{ k: { ar: 'النوع', en: 'Type' }, v: { ar: 'دهان', en: 'Paint' } }],
    explode: [0, 0.02, 0.44],
  },
  {
    id: 'Cockpit glass', cat: { ar: 'قمرة القيادة', en: 'Flight deck' },
    name: { ar: 'زجاج قمرة القيادة', en: 'Cockpit windshield' },
    desc: {
      ar: 'زجاج واحد بيلفّ على نص المقدمة العلوي. كل نافذة في الحقيقة طبقات: زجاج خارجي، طبقة بلاستيك مرنة في النص تمنع التشقق من الانتشار، وزجاج داخلي، وكله مضغوط في الإطار عشان يتحمّل فرق الضغط. فيه كمان تسخين كهربائي لمنع التجمّد ومسّاحات.',
      en: 'One continuous windshield wrapping over the upper nose. Each panel is really a laminate: outer glass, a flexible interlayer that stops a crack from spreading, and an inner pane, all clamped into the frame to take the pressure differential. Electrical heating prevents icing, and wipers clear the rain.',
    },
    chips: [{ k: { ar: 'البناء', en: 'Build' }, v: { ar: 'زجاج مصفّح', en: 'Laminated' } }],
    explode: [0, 0.24, 0.34],
  },
  {
    id: 'Nose landing gear', cat: { ar: 'العتاد', en: 'Landing gear' },
    name: { ar: 'عتاد المقدمة', en: 'Nose landing gear' },
    desc: {
      ar: 'عجلة المقدمة بتوجّه الطائرة على الأرض (steering)، وده اللي يخلّيها تلفّ في الممرات. بتحمل جزء صغير من الوزن، ولذلك عجلها أصغر من عجل العتاد الرئيسي.',
      en: 'The nose wheel steers the aircraft on the ground, which is what lets it turn on taxiways. It carries only a small share of the weight, so its wheel is smaller than the main gear wheels.',
    },
    chips: [{ k: { ar: 'الوظيفة', en: 'Role' }, v: { ar: 'توجيه أرضي', en: 'Ground steering' } }],
    explode: [0, -0.56, 0.22],
  },
];

export const PART_BY_ID = Object.fromEntries(PARTS.map(p => [p.id, p]));
export const HOTSPOTS = ['Cockpit glass', 'Wings', 'Engines', 'Tail'];
