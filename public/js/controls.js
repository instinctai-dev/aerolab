// "Controls" mode: four sliders drive the cut-out control surfaces, and the whole aircraft
// leans a little in the direction the real surface would push it, so the cause shows next to the effect.
// The lean is exaggerated for teaching and is not a flight simulation.
import * as THREE from 'three';

const T = {
  title:   { ar: 'أسطح التحكم', en: 'Flight controls' },
  hint:    { ar: 'حرّك السلايدر وشوف السطح بيتحرك، والطيارة بتميل في اتجاه تأثيره.', en: 'Move a slider and watch the surface move; the aircraft leans the way the real surface would push it.' },
  presets: { ar: 'الأوضاع', en: 'Presets' },
  cruise:  { ar: 'كروز', en: 'Cruise' },
  takeoff: { ar: 'إقلاع', en: 'Take-off' },
  landing: { ar: 'هبوط', en: 'Landing' },
  flaps:   { ar: 'الفلاب', en: 'Flaps' },
  aileron: { ar: 'الإيلرون', en: 'Ailerons' },
  elevator:{ ar: 'الإليفيتور', en: 'Elevators' },
  rudder:  { ar: 'الرادر', en: 'Rudder' },
  note:    { ar: 'الميل مبالغ فيه للشرح، وهذه ليست محاكاة طيران.', en: 'The lean is exaggerated for teaching; this is not a flight simulation.' },
};
const AX = {
  flaps:    { min: 0,   max: 40, ar: ['مغلق', 'مفتوح'], en: ['Retracted', 'Extended'] },
  aileron:  { min: -25, max: 25, ar: ['ميل يسار', 'ميل يمين'], en: ['Roll left', 'Roll right'] },
  elevator: { min: -25, max: 25, ar: ['أنف لتحت', 'أنف لفوق'], en: ['Nose down', 'Nose up'] },
  rudder:   { min: -30, max: 30, ar: ['انعطاف يسار', 'انعطاف يمين'], en: ['Yaw left', 'Yaw right'] },
};
const EFFECT = {
  flaps: (v, l) => {
    if (v < 3) return l === 'ar' ? 'مجمّع: أقل سحب، للكروز.' : 'Retracted: least drag, for cruise.';
    if (v < 25) return l === 'ar' ? 'رفع أعلى وسحب أكبر شوية: وضع الإقلاع.' : 'More lift, some extra drag: take-off setting.';
    return l === 'ar' ? 'أقصى تحدّب: رفع عالي بسرعة قليلة وسحب كبير، للهبوط.' : 'Maximum camber: high lift at low speed, lots of drag, for landing.';
  },
  aileron: (v, l) => Math.abs(v) < 1 ? (l === 'ar' ? 'متعادل: مفيش دوران.' : 'Neutral: no roll.')
    : v > 0 ? (l === 'ar' ? 'اليمين يطلع واليسار ينزل: رفع أقل على الجناح الأيمن فتميل يمين.' : 'Right aileron up, left down: less lift on the right wing, so it rolls right.')
            : (l === 'ar' ? 'اليسار يطلع واليمين ينزل: رفع أقل على الجناح الأيسر فتميل يسار.' : 'Left aileron up, right down: less lift on the left wing, so it rolls left.'),
  elevator: (v, l) => Math.abs(v) < 1 ? (l === 'ar' ? 'متعادل: مفيش تغيير في الميل.' : 'Neutral: no pitch change.')
    : v > 0 ? (l === 'ar' ? 'الحافة الخلفية تطلع: قوة لتحت على الذيل فيرتفع الأنف.' : 'Trailing edge up: a downforce on the tail raises the nose.')
            : (l === 'ar' ? 'الحافة الخلفية تنزل: قوة لفوق على الذيل فينزل الأنف.' : 'Trailing edge down: an upforce on the tail lowers the nose.'),
  rudder: (v, l) => Math.abs(v) < 1 ? (l === 'ar' ? 'متعادل: مفيش انعطاف.' : 'Neutral: no yaw.')
    : v > 0 ? (l === 'ar' ? 'الرادر لليمين: قوة جانبية على الذيل تلفّ الأنف يمين.' : 'Rudder right: a side force on the fin turns the nose right.')
            : (l === 'ar' ? 'الرادر لليسار: قوة جانبية على الذيل تلفّ الأنف يسار.' : 'Rudder left: a side force on the fin turns the nose left.'),
};

export function mountControls(viewer, root, getLang) {
  const val = { flaps: 0, aileron: 0, elevator: 0, rudder: 0 };
  const tilt = { pitch: 0, roll: 0, yaw: 0 };     // current, eased toward target
  let active = false, raf = 0;

  const apply = () => {
    const f = val.flaps;
    for (const n of ['Inboard flap L', 'Inboard flap R', 'Outboard flap L', 'Outboard flap R']) viewer.setSurface(n, f);
    // roll right = right aileron up (trailing edge up is negative), left aileron down
    viewer.setSurface('Aileron R', -val.aileron);
    viewer.setSurface('Aileron L', val.aileron);
    // pull back = elevators trailing edge up
    viewer.setSurface('Elevator L', -val.elevator);
    viewer.setSurface('Elevator R', -val.elevator);
    viewer.setSurface('Rudder', val.rudder);
  };

  const step = () => {
    raf = 0;
    if (!active) return;
    const target = { pitch: val.elevator * 0.5, roll: val.aileron * 0.8, yaw: val.rudder * 0.35 };
    let moving = false;
    for (const k of Object.keys(tilt)) {
      const d = target[k] - tilt[k];
      if (Math.abs(d) > 0.01) { tilt[k] += d * 0.14; moving = true; } else tilt[k] = target[k];
    }
    applyTilt();
    if (moving) raf = requestAnimationFrame(step);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(step); };

  const applyTilt = () => {
    const g = viewer.group; if (!g) return;
    const cg = new THREE.Vector3(0, viewer.focusY || 0, 0);
    // nose up = negative about +x, roll right = positive about +z, nose right = negative about +y
    const e = new THREE.Euler(THREE.MathUtils.degToRad(-tilt.pitch), THREE.MathUtils.degToRad(-tilt.yaw), THREE.MathUtils.degToRad(tilt.roll), 'YXZ');
    g.quaternion.setFromEuler(e);
    g.position.copy(cg).sub(cg.clone().applyQuaternion(g.quaternion));
  };

  const render = () => {
    const l = getLang();
    root.innerHTML = `
      <div class="ctl-head"><b>${T.title[l]}</b><small>${T.hint[l]}</small></div>
      <div class="ctl-presets" role="group" aria-label="${T.presets[l]}">
        <button type="button" class="btn ghost small" data-p="cruise">${T.cruise[l]}</button>
        <button type="button" class="btn ghost small" data-p="takeoff">${T.takeoff[l]}</button>
        <button type="button" class="btn ghost small" data-p="landing">${T.landing[l]}</button>
      </div>
      ${Object.keys(val).map((k) => `
        <label class="ctl-row" data-k="${k}">
          <span class="ctl-top"><b>${T[k][l]}</b><i class="ctl-deg" dir="ltr">0°</i></span>
          <input type="range" min="${AX[k].min}" max="${AX[k].max}" step="1" value="${val[k]}" dir="ltr">
          <span class="ctl-ends" dir="ltr"><em>${AX[k][l][0]}</em><em>${AX[k][l][1]}</em></span>
          <span class="ctl-fx"></span>
        </label>`).join('')}
      <p class="ctl-note">${T.note[l]}</p>`;
    root.querySelectorAll('.ctl-row').forEach((row) => {
      const k = row.dataset.k, input = row.querySelector('input');
      const upd = () => {
        val[k] = +input.value;
        row.querySelector('.ctl-deg').textContent = (val[k] > 0 && AX[k].min < 0 ? '+' : '') + val[k] + '°';
        row.querySelector('.ctl-fx').textContent = EFFECT[k](val[k], getLang());
        const frac = (val[k] - AX[k].min) / (AX[k].max - AX[k].min);
        input.style.setProperty('--fill', (frac * 100).toFixed(1) + '%');
      };
      input.addEventListener('input', () => { upd(); apply(); kick(); });
      upd();
    });
    root.querySelectorAll('[data-p]').forEach((b) => {
      b.onclick = () => {
        const p = b.dataset.p;
        val.flaps = p === 'takeoff' ? 15 : p === 'landing' ? 35 : 0;
        val.aileron = val.elevator = val.rudder = 0;
        render(); apply(); kick();
      };
    });
  };

  return {
    render,
    show(on) {
      active = on;
      root.hidden = !on;
      if (on) { render(); apply(); kick(); }
      else {
        for (const k of Object.keys(val)) val[k] = 0;
        for (const k of Object.keys(tilt)) tilt[k] = 0;
        apply(); applyTilt();
      }
    },
  };
}
