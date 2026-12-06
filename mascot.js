/* El Heladero Loco, a soft-serve swirl drawn as inline SVG.
 * Browser: <script src="mascot.js"></script> then Heladero.svg('mix').
 * Node: const Heladero = require('./mascot.js'). */
(function (root) {
  'use strict';

  const C = {
    ink: '#2b2140',
    vanilla: '#fff2d9',
    mint: '#8fe0c4',
    pink: '#ff8fb1',
    pinkDark: '#ee6d97',
    cone: '#ffb64f',
    coneLight: '#ffcd73',
    coneDark: '#9e593b',
    lensCold: '#bfe8ff',
    white: '#fffdf8',
  };
  const STROKE = `stroke="${C.ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;
  const POSES = ['idle', 'mix', 'freeze', 'cheer'];

  function mouth(pose) {
    if (pose === 'freeze') {
      return `<g class="hl-mouth"><rect x="-15" y="21" width="30" height="13" rx="5" fill="${C.white}" ${STROKE}/>
        <path d="M-14,27 L-9,24 -4,30 1,24 6,30 11,24 14,27" fill="none" stroke="${C.ink}" stroke-width="2"/></g>`;
    }
    const smile = pose === 'idle'
      ? 'M-17,19 Q1,26 17,17 Q12,37 0,38 Q-10,38 -17,19 Z'
      : 'M-19,18 Q0,25 20,16 Q16,42 1,42 Q-13,42 -19,18 Z';
    return `<g class="hl-mouth">
      <path d="${smile}" fill="${C.ink}" ${STROKE}/>
      <path d="M-11,32 Q0,24 11,31 Q6,38 0,38 Q-6,38 -11,32 Z" fill="${C.pink}"/>
    </g>`;
  }

  function goggles(pose) {
    const cold = pose === 'freeze';
    const lens = cold ? C.lensCold : C.white;
    const pupilY = pose === 'mix' ? -1 : 1;
    const pupilShift = pose === 'mix' ? 2 : 0;
    return `<g class="hl-goggles">
      <path d="M-43,2 L-32,-2 M32,-5 L44,-8" fill="none" stroke="${C.ink}" stroke-width="10" stroke-linecap="round"/>
      <path d="M-43,2 L-32,-2 M32,-5 L44,-8" fill="none" stroke="${C.pink}" stroke-width="5" stroke-linecap="round"/>
      <path d="M-8,0 Q0,-9 8,-2" fill="none" stroke="${C.ink}" stroke-width="9"/>
      <path d="M-8,0 Q0,-9 8,-2" fill="none" stroke="${C.mint}" stroke-width="4"/>
      <circle cx="-19" cy="2" r="15.5" fill="${C.mint}" ${STROKE}/>
      <circle cx="19" cy="-2" r="15.5" fill="${C.mint}" ${STROKE}/>
      <circle cx="-19" cy="2" r="10.5" fill="${lens}" stroke="${C.ink}" stroke-width="2"/>
      <circle cx="19" cy="-2" r="10.5" fill="${lens}" stroke="${C.ink}" stroke-width="2"/>
      <g class="hl-look"><g class="hl-pupils" fill="${C.ink}">
        <circle cx="${-17 + pupilShift}" cy="${pupilY + 1}" r="${cold ? 4 : 7}"/>
        <circle cx="${21 + pupilShift}" cy="${pupilY - 3}" r="${cold ? 4 : 7}"/>
        <circle cx="${-15 + pupilShift}" cy="${pupilY - 1}" r="2" fill="${C.white}"/>
        <circle cx="${23 + pupilShift}" cy="${pupilY - 5}" r="2" fill="${C.white}"/>
      </g></g>
    </g>`;
  }

  function headGroup(pose) {
    const cold = pose === 'freeze';
    return `<g class="hl-head">
      <path d="M-43,-18 C-52,-28 -37,-41 -26,-48 C-14,-56 -12,-67 -22,-68
        C-25,-68 -26,-67 -29,-66 C-25,-76 -12,-81 1,-78 C18,-75 25,-62 24,-49
        C23,-39 19,-35 19,-32 C33,-33 46,-22 41,-8 C50,3 48,14 43,19
        C54,36 42,46 26,48 C13,52 -7,52 -25,48 C-46,45 -58,33 -45,19
        C-57,11 -56,-5 -43,-18 Z" fill="${cold ? '#e6f4ff' : C.vanilla}" ${STROKE}/>
      <path d="M-43,-18 C-52,-28 -37,-41 -26,-48 C-14,-56 -12,-67 -22,-68
        C-11,-69 -3,-64 -3,-56 C-4,-40 -21,-34 -43,-18 Z" fill="${cold ? C.lensCold : C.mint}"/>
      <path d="M-43,-18 C-52,-28 -37,-41 -26,-48 C-14,-56 -12,-67 -22,-68
        M-43,-18 C-26,-31 5,-30 19,-32 M-45,19 Q-41,15 -37,14" fill="none" ${STROKE}/>
      <path d="M-44,32 C-34,18 -23,34 -15,40 C1,51 35,41 46,28
        C48,39 38,44 25,46 C3,51 -30,48 -44,32 Z" fill="${cold ? C.lensCold : C.mint}"/>
      <path d="M-25,-18 Q-20,-23 -13,-17 M13,-18 Q19,-25 27,-24" fill="none" ${STROKE}/>
      <ellipse cx="-33" cy="22" rx="5.5" ry="3.8" fill="${C.pink}"/>
      <ellipse cx="33" cy="17" rx="5.5" ry="3.8" fill="${C.pink}"/>
      ${goggles(pose)}
      ${mouth(pose)}
    </g>`;
  }

  function body() {
    return `<g class="hl-body">
      <path d="M92,184 L87,199 L77,207 M110,183 Q113,200 126,211" fill="none" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/>
      <path d="M76,202 L87,204 L86,220 Q66,225 62,216 Q61,209 74,212 Z
        M115,208 L125,203 L130,211 Q142,207 144,216 Q142,223 124,222 Z" fill="${C.pink}" ${STROKE}/>
      <path d="M66,133 L132,130 L123,172 Q119,184 108,195 Q104,199 100,195 Q82,180 75,162 Z" fill="${C.coneLight}" ${STROKE}/>
      <path d="M121,141 Q119,178 105,195 Q116,184 121,174 L131,135 Z" fill="${C.cone}"/>
      <path d="M77,144 L119,174 M89,140 L125,159 M85,168 L113,189 M76,159 L101,139 M84,176 L127,141 M96,188 L123,164"
        fill="none" stroke="${C.coneDark}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M66,129 Q99,135 132,126 Q138,125 137,132 Q137,139 129,142 Q99,149 71,144 Q63,143 63,136 Q62,132 66,129 Z" fill="${C.cone}" ${STROKE}/>
    </g>`;
  }

  function arm(path) {
    return `<path d="${path}" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>`;
  }

  function mitten(x, y, angle) {
    return `<path transform="translate(${x} ${y}) rotate(${angle})" d="M-6,5 C-9,1 -8,-4 -5,-6 Q-5,-11 -1,-11
      Q2,-11 3,-7 C11,-5 10,2 6,6 Q0,10 -6,5 Z" fill="${C.vanilla}" ${STROKE}/>`;
  }

  function spoon(x, y, angle) {
    // Keep the placement outside the animated group so the sway pivots around the grip.
    return `<g transform="translate(${x} ${y}) rotate(${angle})"><g class="hl-spoon">
      <path d="M0,-1 L0,-24" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/>
      <path d="M0,-1 L0,-24" stroke="${C.pinkDark}" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="0" cy="-31" rx="8" ry="11" fill="${C.pink}" ${STROKE}/>
      <path d="M-3,-36 Q-5,-33 -4,-30" fill="none" stroke="${C.white}" stroke-width="1.8" stroke-linecap="round"/>
    </g></g>`;
  }

  function spark(x, y, color) {
    return `<path class="mascot-deco" transform="translate(${x} ${y})" d="M0,-8 Q1,-1 8,0 Q1,1 0,8 Q-1,1 -8,0 Q-1,-1 0,-8 Z" fill="${color}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>`;
  }

  function flake(x, y, scale) {
    return `<path class="mascot-deco" transform="translate(${x} ${y}) scale(${scale})" d="M-8,0 H8 M0,-8 V8 M-5.7,-5.7 L5.7,5.7 M-5.7,5.7 L5.7,-5.7"
      fill="none" stroke="#77a9df" stroke-width="2.8" stroke-linecap="round"/>`;
  }

  function limbs(pose) {
    if (pose === 'freeze') {
      return arm('M70,143 C50,155 61,178 101,170') + arm('M130,144 C150,158 130,181 91,177') +
        mitten(101, 170, 72) + mitten(91, 177, -74) + flake(33, 75, 1) + flake(168, 60, 0.8) + flake(169, 130, 1.1);
    }
    if (pose === 'cheer') {
      return arm('M70,144 Q37,126 33,92') + mitten(33, 92, -30) +
        arm('M130,141 Q160,124 165,85') + spoon(165, 85, 24) + mitten(165, 85, 18) +
        spark(36, 59, C.coneLight) + spark(180, 119, C.mint) + spark(40, 164, C.pink);
    }
    const leftArm = arm('M69,141 C43,150 48,164 70,168') + mitten(70, 168, 105);
    if (pose === 'mix') {
      return leftArm + arm('M130,143 Q152,150 165,121') + spoon(165, 121, 22) + mitten(165, 121, 14) +
        `<g class="hl-bubbles mascot-deco" fill="${C.mint}" stroke="${C.ink}" stroke-width="2">
          <circle cx="179" cy="67" r="4"/><circle cx="168" cy="60" r="3"/><circle cx="185" cy="55" r="2.5"/>
        </g>`;
    }
    return leftArm + arm('M131,140 Q161,131 165,95') + spoon(165, 95, 22) + mitten(165, 95, 14);
  }

  const sizeAttrs = (size, ratio) => (size ? ` width="${size}" height="${Math.round(size * ratio)}"` : '');
  const check = (pose) => (POSES.includes(pose) ? pose : 'idle');

  const Heladero = {
    POSES,
    COLORS: C,
    svg(pose = 'idle', { size } = {}) {
      pose = check(pose);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 228"${sizeAttrs(size, 228 / 200)} class="heladero pose-${pose}" role="img" aria-label="El Heladero Loco">` +
        `<ellipse class="mascot-deco" cx="104" cy="222" rx="48" ry="5" fill="${C.ink}" opacity="0.14"/>` +
        body() + limbs(pose) + `<g transform="translate(100 86)">${headGroup(pose)}</g></svg>`;
    },
    head(pose = 'idle', { size } = {}) {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -83 140 140"${sizeAttrs(size, 1)} class="heladero-head" role="img" aria-label="El Heladero Loco">` +
        headGroup(check(pose)) + '</svg>';
    },
  };

  if (typeof module === 'object' && module.exports) module.exports = Heladero;
  else root.Heladero = Heladero;
})(typeof self !== 'undefined' ? self : this);
