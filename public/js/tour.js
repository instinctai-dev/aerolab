// Lecture chapters. Camera in degrees/distance (metres) around the aircraft centre.
export const CHAPTERS = [
  {
    id: 'intro',
    title: { ar: 'الطائرة ككل', en: 'The aircraft as a whole' },
    points: [
      { ar: 'طولها 64 متر وباع جناحها 60.3 متر — من أطول الطائرات المدنية.', en: '63 m long with a 60.3 m span — among the largest civil aircraft.' },
      { ar: 'بتطير على ارتفاع 11–12 كم، والضغط جوّاه 0.6 بار فوق ضغط الجو برّه.', en: 'It cruises at 11–12 km, with the cabin held about 0.6 bar above ambient.' },
      { ar: 'كل جزء في الصورة له وظيفة: حمل، دفع، تحكم، أو راحة الركاب.', en: 'Every part on screen does one of four jobs: carry load, make thrust, control the flight, or keep people comfortable.' },
    ],
    cam: { az: 38, el: 12, dist: 128 }, explode: 0, part: null,
  },
  {
    id: 'nose',
    title: { ar: 'الأنف وقمرة القيادة', en: 'Nose and flight deck' },
    points: [
      { ar: 'الأنف مدوّر لتقليل مقاومة الموجة، وجوّاه هوائي الرادار الجوي.', en: 'The nose is rounded to cut wave drag, and the weather radar antenna sits inside it.' },
      { ar: 'الزجاج الأمامي زجاج مصفّح: طبقة مرنة في النص تمنع انتشار أي شرخ.', en: 'The windshield is laminated: a flexible interlayer stops any crack from spreading.' },
      { ar: 'الضغط جوّه يدفع الزجاج للخارج، فبيتحمّل فرق الضغط ده طول الرحلة.', en: 'Cabin pressure pushes the glass outward, so it carries that pressure differential for the whole flight.' },
    ],
    cam: { az: 24, el: 8, dist: 34, target: 'nose' }, explode: 0, part: 'Cockpit glass',
  },
  {
    id: 'fuselage',
    title: { ar: 'جسم الطائرة', en: 'Fuselage' },
    points: [
      { ar: 'البناء قشرة مشدودة: الجلد بيشيل جزء من الحمل مع الحلقات والعوارض.', en: 'Semi-monocoque construction: the skin carries part of the load together with frames and stringers.' },
      { ar: 'أي فتحة في الجلد (باب أو شباك) لازم حوافها مدوّرة، وإلا تركّز الإجهاد.', en: 'Every opening in the skin — door or window — needs rounded corners, or it concentrates stress.' },
      { ar: 'القطر 5.8 متر، وده اللي يسمح بـ 9 كراسي في الصف وممرين.', en: 'A 5.8 m diameter is what allows 9 seats abreast with two aisles.' },
    ],
    cam: { az: 92, el: 6, dist: 96 }, explode: 0, part: 'Fuselage',
  },
  {
    id: 'cabin',
    title: { ar: 'المقصورة من جوّه', en: 'Inside the cabin' },
    points: [
      { ar: 'المقصورة مقصوصة نصين: الجزء القريب اتشال عشان تشوف الترتيب.', en: 'The cabin is cut in half: the near side is removed so the layout is visible.' },
      { ar: '9 كراسي في الصف بنظام 3-3-3، وممرين، وحقائب فوق كل صف.', en: '9 seats a row in a 3-3-3 layout, two aisles, and overhead bins above each row.' },
      { ar: 'الجسم مضغوط، فده بيسمح للطائرة تطير على ارتفاع 11 كم.', en: 'The hull is pressurised, which is what allows flight at 11 km.' },
    ],
    cam: { az: 90, el: 4, dist: 78 }, explode: 0, part: null, cabin: true,
  },
  {
    id: 'wing',
    title: { ar: 'الجناح وقوى الرفع', en: 'Wing and lift' },
    points: [
      { ar: 'المقطع الجنيحي بيخلّي الهوا فوق أسرع → ضغط أقل → رفع لأعلى.', en: 'The airfoil speeds the air above → lower pressure → lift upward.' },
      { ar: 'الجنح للخلف يؤخّر تكوّن الموجات الصدمية قرب سرعة الصوت.', en: 'Sweepback delays shock-wave formation near the speed of sound.' },
      { ar: 'أغطية مسارات القلابات بتلفّ القضبان لتقليل المقاومة.', en: 'Flap track fairings enclose the tracks to reduce drag.' },
    ],
    cam: { az: 8, el: 26, dist: 104 }, explode: 0, part: 'Wings',
  },
  {
    id: 'engine',
    title: { ar: 'المحرّكات', en: 'Engines' },
    points: [
      { ar: 'توربوفان عالي الالتفافية: معظم الدفع من الهوا اللي بيعدي حوالين القلب.', en: 'High-bypass turbofan: most thrust comes from air bypassing the core.' },
      { ar: 'المروحة بتسحب كتلة هوا كبيرة بسرعة قليلة، وده أكفأ وأهدى.', en: 'The fan moves a large mass of air slowly, which is both more efficient and quieter.' },
      { ar: 'الحامل بينقل الدفع للجناح، وفيه خطوط الوقود والكهرباء.', en: 'The pylon passes thrust into the wing and carries fuel and electrical lines.' },
    ],
    cam: { az: 18, el: -4, dist: 46, target: 'engine' }, explode: 28, part: 'Engines',
  },
  {
    id: 'tail',
    title: { ar: 'الذيل والتحكم', en: 'Tail and control' },
    points: [
      { ar: 'الدفة الرأسية تحكم الانحراف (yaw)، والموازن الأفقي يحكم الميل (pitch).', en: 'The rudder controls yaw, and the horizontal stabiliser controls pitch.' },
      { ar: 'الفين بتدي استقرار في الاتجاه: لو الطائرة انزلقت، الفين بيرجّعها.', en: 'The fin gives directional stability: in a sideslip it pushes the nose back.' },
      { ar: 'الموازن الأفقي بيشتغل كجناح صغير مقلوب أحيانًا لتوازن مركز الثقل.', en: 'The horizontal stabiliser works as a small wing, sometimes with reversed lift, to trim the centre of gravity.' },
    ],
    cam: { az: 208, el: 10, dist: 78 }, explode: 18, part: 'Tail',
  },
  {
    id: 'gear',
    title: { ar: 'العتاد والهبوط', en: 'Landing gear' },
    points: [
      { ar: 'ممتص الصدمات (oleo) بيحوّل طاقة الهبوط لحرارة عن طريق زيت من فتحة صغيرة.', en: 'The oleo strut turns landing energy into heat by forcing oil through a small orifice.' },
      { ar: 'العتاد الرئيسي بيشيل معظم الوزن، وعجلة المقدمة هي اللي بتوجّه.', en: 'The main gear carries most of the weight; the nose wheel does the steering.' },
      { ar: 'الإطارات فيها نيتروجين، والأبواب بتقفل بعد التطبيق لتقليل المقاومة.', en: 'Tyres run on nitrogen, and the doors close after retraction to cut drag.' },
    ],
    cam: { az: 128, el: -12, dist: 62 }, explode: 45, part: 'Landing gear',
  },
  {
    id: 'exploded',
    title: { ar: 'فكّها كلها', en: 'Fully exploded' },
    points: [
      { ar: 'كل قطعة اتحركت في اتجاهها: الأنف لقدام، الذيل لورا، العتاد تحت، الشبابيك فوق.', en: 'Each part moved along its own axis: nose forward, tail aft, gear down, windows up.' },
      { ar: 'ده ترتيب التجميع الحقيقي: الهيكل الأول، وبعده الجناح، وبعده الأنظمة.', en: 'This mirrors the real build order: structure first, then wing, then systems.' },
      { ar: 'جرّب تعزل قطعة لوحدها وتحرّكها بإيدك.', en: 'Try detaching a single part and moving it by hand.' },
    ],
    cam: { az: 44, el: 14, dist: 160 }, explode: 100, part: null,
  },
  {
    id: 'board',
    title: { ar: 'اللوحة الهندسية', en: 'Blueprint board' },
    points: [
      { ar: 'مقطع جانبي بمقياس 1:200، بنفس الموديل اللي على الشاشة.', en: 'A side elevation at 1:200, drawn from the same model on screen.' },
      { ar: 'الأرقام على الرسم بتقابلها أسماء الأجزاء في القائمة على الجنب.', en: 'The numbers on the drawing match the part names in the list.' },
      { ar: 'الأبعاد بالمتر: الطول 64.2 م، والباع 60.3 م، والارتفاع 17 م.', en: 'Dimensions in metres: 63 m long, 60.3 m span.' },
    ],
    cam: { az: 90, el: 0, dist: 120 }, explode: 0, part: null, board: true,
  },
];
