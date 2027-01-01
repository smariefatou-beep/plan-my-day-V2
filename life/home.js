// The painted view at the top of Home: sea and headland in gouache, coloured by the hour, with a window sill in front.
// The plant grows with what is done today; the pig holds the task dollars, the jar the money earned.
(function (root) {
  'use strict';
  var C = {
    morning: { sky: ['#C9D8EC', '#DCDDEA', '#F2D9D3', '#F8DEC6'], sun: '#FFF3DA', far: '#A9B4D3', land: '#6F8F86', land2: '#87A595', sea: ['#9DB9D6', '#86A6CB', '#7093BD'], glint: '#FBE7D2', wall: '#FBF3EA', roof: '#D99478', sill: '#EBD9C6', edge: '#CDB49C', cloud: '#FBEDE6', ink: '#1D2A62' },
    day: { sky: ['#A9CBE8', '#BDD8EC', '#D2E4F0', '#E4EDF0'], sun: '#FFF6DC', far: '#93AECE', land: '#6E9A7C', land2: '#8DB291', sea: ['#7FB0D3', '#659BC6', '#4F86B6'], glint: '#E2F0F6', wall: '#FFFBF3', roof: '#D98C6C', sill: '#EFDFC9', edge: '#D2BA9C', cloud: '#F8FAFA', ink: '#1D2A62' },
    evening: { sky: ['#6F74A8', '#A989AE', '#DDA3A0', '#F1BE94'], sun: '#FCE0AE', far: '#6C6C9C', land: '#48566F', land2: '#5A6A80', sea: ['#8E86AE', '#6E719F', '#555E8E'], glint: '#F5C79F', wall: '#EBD6CF', roof: '#A9665F', sill: '#A98A86', edge: '#816669', cloud: '#D9A5A8', ink: '#FFFFFF' },
    night: { sky: ['#19234F', '#222F62', '#2D3C72', '#3B4B80'], sun: '#F1ECD8', far: '#26335F', land: '#17213F', land2: '#1F2B4D', sea: ['#2B3B6C', '#23315E', '#1C2850'], glint: '#A9B4D6', wall: '#5C6790', roof: '#3A4470', sill: '#4B527C', edge: '#363D66', cloud: '#34437A', ink: '#FFFFFF' }
  };
  function phase(h) { return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'evening' : 'night'; }
  // Small fixed randomness: the painting is the same at every visit.
  function rnd(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function n(x) { return Math.round(x * 10) / 10; }
  function p(d, f, o) { return '<path d="' + d + '" fill="' + f + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; }
  function edge(y, a, seed, f, bottom) {
    var r = rnd(seed), d = 'M-20 ' + y, x = -20; while (x < 1220) { var w = 90 + r() * 120; d += 'Q' + n(x + w / 2) + ' ' + n(y + (r() - .5) * a * 2) + ' ' + n(x + w) + ' ' + n(y + (r() - .5) * a); x += w; }
    return p(d + 'V' + bottom + 'H-20Z', f);
  }
  function stroke(x, y, w, h, f, o) { return p('M' + n(x) + ' ' + n(y) + 'q' + n(w / 2) + ' ' + n(-h) + ' ' + n(w) + ' 0q' + n(-w / 2) + ' ' + n(h) + ' ' + n(-w) + ' 0z', f, o); }
  function cloud(x, y, s, f) { return p('M' + x + ' ' + y + 'q' + 6 * s + ' ' + -15 * s + ' ' + 24 * s + ' ' + -11 * s + 'q' + 14 * s + ' ' + -19 * s + ' ' + 32 * s + ' ' + -3 * s + 'q' + 19 * s + ' ' + -8 * s + ' ' + 26 * s + ' ' + 9 * s + 'q' + 16 * s + ' 0 ' + 20 * s + ' ' + 6 * s + 'q' + -52 * s + ' ' + 7 * s + ' ' + -102 * s + ' ' + -1 * s + 'z', f, .8); }
  function cypress(x, y, h, f) { return p('M' + x + ' ' + y + 'c' + -h * .2 + ' ' + -h * .3 + ' ' + -h * .1 + ' ' + -h * .8 + ' ' + h * .03 + ' ' + -h + 'c' + h * .14 + ' ' + h * .3 + ' ' + h * .16 + ' ' + h * .75 + ' 0 ' + h + 'z', f); }
  function house(x, y, w, h, c, lit) { return p('M' + x + ' ' + y + 'v' + -h + 'l' + w + ' ' + -1 + 'v' + (h + 1) + 'z', c.wall) + p('M' + (x - 3) + ' ' + (y - h) + 'l' + (w / 2 + 2) + ' ' + -w * .36 + 'l' + (w / 2 + 4) + ' ' + w * .34 + 'z', c.roof) + p('M' + (x + w * .3) + ' ' + (y - h * .65) + 'h' + w * .2 + 'v' + h * .3 + 'h' + -w * .2 + 'z', lit ? '#F3CF8B' : c.far) + p('M' + (x + w * .62) + ' ' + (y - h * .65) + 'h' + w * .18 + 'v' + h * .3 + 'h' + -w * .18 + 'z', lit ? '#F3CF8B' : c.far); }

  function view(ph) {
    var c = C[ph], r = rnd(77), s = '', i, dark = ph === 'night';
    s += '<rect x="-20" y="-20" width="1240" height="460" fill="' + c.sky[0] + '"/>' + edge(152, 10, 11, c.sky[1], 440) + edge(184, 10, 23, c.sky[2], 440) + edge(214, 8, 31, c.sky[3], 440);
    if (dark) for (i = 0; i < 46; i++) s += '<circle cx="' + n(r() * 1200) + '" cy="' + n(r() * 190) + '" r="' + n(.9 + r() * 1.3) + '" fill="#E9E6D6" opacity="' + n(.5 + r() * .5) + '"/>';
    s += dark ? p('M664 136a30 30 0 1 0 22 46a25 25 0 1 1 -22 -46z', c.sun) : '<circle cx="652" cy="' + (ph === 'day' ? 176 : 222) + '" r="30" fill="' + c.sun + '"/>';
    s += cloud(780, 104, 1.15, c.cloud) + cloud(1010, 160, .9, c.cloud) + cloud(470, 172, .7, c.cloud);
    s += p('M760 252q60 -34 120 -26q40 -30 92 -18q70 -22 120 14q60 0 130 26v10H760z', c.far);
    s += '<rect x="-20" y="249" width="1240" height="190" fill="' + c.sea[0] + '"/>' + edge(284, 7, 41, c.sea[1], 440) + edge(328, 8, 53, c.sea[2], 440);
    for (i = 0; i < 60; i++) { var y = 256 + r() * 112; s += stroke(r() * 1200, y, 22 + r() * 60, 1.4 + (y - 250) / 60, i % 3 ? c.sea[i % 2 ? 0 : 2] : c.glint, .55); }
    for (i = 0; i < 13; i++) s += stroke(652 - 12 - i * 2.4 + (r() - .5) * 26, 255 + i * 8, 28 + i * 4.500, 2.400, c.glint, .85);
    // Headland, its village and its trees
    s += p('M-20 262V186q70 -34 150 -20q80 -8 140 22q70 6 120 34q60 10 98 34q-60 16 -190 14z', c.land2) + p('M-20 300V216q80 -10 150 12q90 2 150 24q70 6 122 22q-60 24 -190 24z', c.land);
    s += house(300, 226, 26, 20, c, dark || ph === 'evening') + house(334, 236, 30, 24, c, dark || ph === 'evening') + house(374, 246, 24, 18, c, dark || ph === 'evening') + house(214, 204, 28, 24, c, dark || ph === 'evening');
    [[286, 230, 46], [404, 252, 34], [414, 254, 26], [196, 210, 52], [258, 216, 38], [120, 214, 56], [138, 218, 42], [60, 206, 50]].forEach(function (t) { s += cypress(t[0], t[1], t[2], c.land); });
    for (i = 0; i < 26; i++) s += stroke(-10 + r() * 360, 236 + r() * 48, 14 + r() * 34, 3, c.land2, .5);
    // Sailing boat
    s += p('M560 281q18 7 40 0l-6 9h-27z', c.wall) + p('M579 279V244q18 16 19 33z', c.wall) + p('M576 278v-27q-13 12 -14 26z', c.roof);
    s += '<rect x="-20" y="374" width="1240" height="70" fill="' + c.sill + '"/>' + p('M-20 372h1240v6q-600 5 -1240 0z', c.edge, .55);
    for (i = 0; i < 24; i++) s += stroke(r() * 1200, 386 + r() * 34, 60 + r() * 120, 1.600, c.edge, .35);
    return '<svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><filter id="lf-gouache" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency=".02 .07" numOctaves="4" seed="9"/><feColorMatrix values=".5 0 0 0 .26 .5 0 0 0 .26 .5 0 0 0 .26 0 0 0 0 1" result="b"/><feBlend in="b" in2="d" mode="soft-light"/></filter></defs><g filter="url(#lf-gouache)">' + s + '</g></svg>';
  }

  // Plant: 210 × 230, its foot at the bottom. grow = 0 to 1.
  function plant(grow, ph) {
    var dim = ph === 'night' ? .82 : 1, G = ['#5F8F6B', '#7FAA7C', '#4E7D62'], top = 122 - 86 * Math.max(.12, grow), s = '', L = 11, k = Math.round(grow * L) + 2, i;
    function leaf(x, y, a, l, f) { return '<g transform="translate(' + n(x) + ' ' + n(y) + ') rotate(' + a + ')">' + p('M0 0C' + l * .3 + ' ' + -l * .34 + ' ' + l * .8 + ' ' + -l * .28 + ' ' + l + ' 0C' + l * .75 + ' ' + l * .24 + ' ' + l * .3 + ' ' + l * .22 + ' 0 0z', f) + '<path d="M3 0Q' + l * .5 + ' -3 ' + l * .86 + ' 0" stroke="#DCE8CF" stroke-width="1" fill="none" opacity=".55"/></g>'; }
    s += '<path d="M60 168C58 ' + n(150 - 30 * grow) + ' 66 ' + n(top + 30) + ' 60 ' + n(top) + '" stroke="#5B7F5C" stroke-width="3.500" fill="none" stroke-linecap="round"/>';
    for (i = 0; i < Math.min(k, L); i++) { var u = i / L, y = 156 - (156 - top) * Math.min(1, (i + 1) / Math.min(k, L)); s += leaf(60 + (i % 2 ? 1 : -1), y, i % 2 ? -28 - u * 26 : 208 + u * 26, 40 - u * 12, G[i % 3]); }
    if (k > 2) s += leaf(60, top + 2, -84, 24, G[1]);
    if (grow >= .5) [[60, top - 12], [38, top + 22], [83, top + 14], [30, top + 52], [90, top + 46]].slice(0, Math.max(1, Math.round((grow - .4) / .6 * 5))).forEach(function (q) { for (var a = 0; a < 5; a++) s += '<ellipse cx="' + n(q[0]) + '" cy="' + n(q[1] - 6) + '" rx="4.200" ry="6.500" fill="' + (a % 2 ? '#F0B7A4' : '#F6C9B8') + '" transform="rotate(' + a * 72 + ' ' + n(q[0]) + ' ' + n(q[1]) + ')"/>'; s += '<circle cx="' + n(q[0]) + '" cy="' + n(q[1]) + '" r="3.200" fill="#E9B44C"/>'; });
    s += p('M36 164h48l-6 42q-18 5 -36 0z', '#C9785C') + p('M32 158q28 -5 56 0v11q-28 5 -56 0z', '#D98D70') + p('M70 172l10 -1l-5 34q-5 2 -10 2z', '#A95F48', .45);
    return '<svg viewBox="0 0 120 212" aria-hidden="true" style="opacity:' + dim + '">' + s + '</svg>';
  }
  function jar(total, ph) {
    var s = '', k = Math.min(total, 60), i, dark = ph === 'night' || ph === 'evening';
    for (i = 0; i < k; i++) { var row = Math.floor(i / 6), col = i % 6; s += '<ellipse cx="' + n(25 + col * 10 + (row % 2 ? 2.500 : -1)) + '" cy="' + n(101 - row * 5.500) + '" rx="6.500" ry="3.600" fill="' + ['#E9B44C', '#DDA23A', '#F0C566'][(i * 5 + row) % 3] + '" stroke="#B98528" stroke-width=".7"/>'; }
    return '<svg viewBox="0 0 100 114" aria-hidden="true">' + p('M27 22c-10 5 -14 12 -14 23v49c0 9 5 13 13 13h48c8 0 13 -4 13 -13V45c0 -11 -4 -18 -14 -23z', dark ? '#DDE3F2' : '#F6FAFC', dark ? .34 : .6) + s + '<path d="M27 22c-10 5 -14 12 -14 23v49c0 9 5 13 13 13h48c8 0 13 -4 13 -13V45c0 -11 -4 -18 -14 -23z" fill="none" stroke="' + (dark ? '#EEF1F8' : '#1D2A62') + '" stroke-width="2"/>' + p('M23 9q27 -4 54 0v13q-27 4 -54 0z', '#A9755A') + '</svg>';
  }

  function pig(ph) {
    var A = '#E9A79A', B = '#D98A7E', D = '#B96A62', dim = ph === 'night' ? .85 : 1;
    return '<svg viewBox="0 0 120 96" aria-hidden="true" style="opacity:' + dim + '">' + p('M34 74l3 18h12l2 -12z', D) + p('M80 78l2 14h12l4 -20z', D) + '<path d="M104 46c9 -2 11 -11 5 -14c-5 -2 -8 5 -2 6" stroke="' + D + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      p('M22 34l-1 -20q11 1 18 11z', B) + p('M12 50C12 26 34 16 62 17C90 18 107 32 107 53C107 73 88 85 60 85C38 85 24 78 18 66L8 64Q5 56 8 49z', A) + p('M30 72C50 82 84 80 102 64C96 78 82 85 60 85C46 85 36 82 30 72z', B, .7) + p('M42 27l2 -17q12 3 17 14z', B) +
      p('M5 49q8 -3 12 1l1 14q-6 4 -12 1z', B) + '<circle cx="9" cy="56" r="1.500" fill="#7C433F"/><circle cx="14" cy="56" r="1.500" fill="#7C433F"/><circle cx="31" cy="44" r="2.600" fill="#1D2A62"/>' + p('M66 22q12 -1 22 5l-1 3q-10 -5 -21 -5z', '#7C433F') + '<ellipse cx="76" cy="9" rx="8.500" ry="8.500" fill="#E9B44C" stroke="#B98528" stroke-width="1.200"/></svg>';
  }

  // One small painted object per part of life, in the colours of the view: sea, roofs, hill, sand (56 x 56)
  var THING = {
    Goals: p('M19 45V13l3 -1v33z', '#6B5A4E') + p('M22 13q8 -4 14 0t9 0l-3 8l3 8q-5 3 -10 0t-13 0z', '#4A6FA5') + p('M22 24q8 -3 13 0t9 0l1 5q-5 3 -10 0t-13 0z', '#3A5A8C', .6),
    School: p('M9 18q10 -4 19 2q9 -6 19 -2v24q-10 -3 -19 2q-9 -5 -19 -2z', '#4A6FA5') + p('M12 16q9 -3 16 3v22q-7 -5 -16 -3z', '#FBF5E8') + p('M44 16q-9 -3 -16 3v22q7 -5 16 -3z', '#F1E6D0') + p('M16 22q5 -1 9 1v1.500q-4 -2 -9 -1zM16 28q5 -1 9 1v1.500q-4 -2 -9 -1zM40 22q-5 -1 -9 1v1.500q4 -2 9 -1zM40 28q-5 -1 -9 1v1.500q4 -2 9 -1z', '#8FA9BF'),
    Content: p('M10 24l37 -1l-1 20q-17 2 -35 0z', '#C9785C') + p('M9 23l-1 -7l36 -8l2 7z', '#A95F48') + p('M14 14.500l6 -1.300l4 5.500l-6 1.300zM26 12l6 -1.300l4 5.500l-6 1.300zM38 9.300l5 -1.100l2.500 5.300l-3.700 .9z', '#FBF0E3') + p('M24 28l10 5.500l-10 6z', '#FBF0E3'),
    Sport: p('M17 26h22v4.500h-22z', '#8C8478') + p('M12 16q4 -1.500 7 0v24q-3 1.500 -7 0zM37 16q4 -1.500 7 0v24q-3 1.500 -7 0z', '#6F8F86') + p('M7 21q3 -1 5 0v14q-3 1 -5 0zM44 21q3 -1 5 0v14q-3 1 -5 0z', '#93AEA2'),
    Meals: p('M8 28q20 4 40 0q-1 15 -14 18h-12q-13 -3 -14 -18z', '#C9785C') + p('M8 28q20 -7 40 0q-20 5 -40 0z', '#F1E3CC') + p('M16 27q3 -7 8 -4q4 -7 9 -1q6 -2 7 5q-12 3 -24 0z', '#6F8F86') + p('M27 26a4 4 0 1 1 7 0z', '#E0A86A') + p('M14 36q6 6 16 7h-7q-7 -1 -9 -7z', '#A95F48', .6),
    Reading: p('M14 12q14 -3 26 0v31q-13 -2 -26 1z', '#4A6FA5') + p('M14 40q13 -3 26 0v4q-13 -2 -26 1z', '#FBF5E8') + p('M14 12l4 -.7v29l-4 .7z', '#3A5A8C') + p('M31 11l6 .5v14l-3 -3l-3 3z', '#C9785C'),
    Outfit: p('M22 10q6 5 12 0l3 2q-1 7 -3 11q6 10 9 21q-15 4 -30 0q3 -11 9 -21q-2 -4 -3 -11z', '#C9785C') + p('M22 23q6 2 12 0l1 3q-7 2 -14 0z', '#A95F48') + p('M27 27l2 0l2 19h-5zM35 28l5 16l-3 .8z', '#A95F48', .7),
    Calendar: p('M10 14q18 -2 36 0v30q-18 2 -36 0z', '#FBF7EE') + p('M10 14q18 -2 36 0v8h-36z', '#4A6FA5') + p('M16 28h5v4h-5zM25.500 28h5v4h-5zM35 28h5v4h-5zM16 36h5v4h-5zM25.500 36h5v4h-5z', '#A9B3C6'),
    Project: p('M8 17q6 -2 13 -1l4 4h22v24q-19 2 -39 0z', '#4A6FA5') + p('M8 24q19 -2 39 0v20q-19 2 -39 0z', '#7F9DC4'),
    Month: p('M11 30h9v14h-9zM24 20h9v24h-9zM37 12h9v32h-9z', '#4A6FA5'),
    Day: '<circle cx="28" cy="28" r="9.500" fill="#E0A86A"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { return '<g transform="rotate(' + a + ' 28 28)">' + p('M26.800 14q1.200 -7 2.500 0q-1.200 1.500 -2.500 0z', '#D9985A') + '</g>'; }).join(''),
    Habits: p('M13 11q15 -2 30 0v35q-15 2 -30 0z', '#FBF7EE') + p('M13 11q15 -2 30 0v6h-30z', '#6F8F86') + [23, 31, 39].map(function (y, i) { return '<path d="M18 ' + y + 'l2.500 2.500l4.500 -5" fill="none" stroke="' + ['#C9785C', '#E0A86A', '#4A6FA5'][i] + '" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>' + p('M29 ' + (y - .5) + 'h9v2h-9z', '#A9B3C6'); }).join(''),
    Night: p('M33 11a17 17 0 1 0 12 25a14.500 14.500 0 0 1 -12 -25z', '#4A6FA5') + '<circle cx="42" cy="17" r="1.800" fill="#4A6FA5"/><circle cx="37" cy="24" r="1.200" fill="#4A6FA5"/>'
  };
  function icon(k) { return '<svg class="rc-ico" viewBox="0 0 56 56" aria-hidden="true">' + p('M5 30C3 15 14 5 29 5C43 4 54 14 53 28C53 42 43 52 28 52C14 53 6 44 5 30z', '#DCE5F0') + p('M12 40q16 7 34 0q-6 10 -18 11q-11 0 -16 -11z', '#fff', .25) + '<g transform="translate(5.600 5.600) scale(.8)">' + THING[k] + '</g></svg>'; }

  // Shown on Home with the ones she adds herself. Each comes from a known text.
  var QUOTES = [
    ['How we spend our days is, of course, how we spend our lives.', 'Annie Dillard, The Writing Life'],
    ['I am not afraid of storms, for I am learning how to sail my ship.', 'Louisa May Alcott, Little Women'],
    ['You do not rise to the level of your goals. You fall to the level of your systems.', 'James Clear, Atomic Habits'],
    ['Every action you take is a vote for the type of person you wish to become.', 'James Clear, Atomic Habits'],
    ['No need to hurry. No need to sparkle. No need to be anybody but oneself.', 'Virginia Woolf, A Room of One\'s Own'],
    ['I am no bird; and no net ensnares me: I am a free human being with an independent will.', 'Charlotte Brontë, Jane Eyre'],
    ['What stands in the way becomes the way.', 'Marcus Aurelius, Meditations'],
    ['First say to yourself what you would be; and then do what you have to do.', 'Epictetus, Discourses'],
    ['It is not that we have a short time to live, but that we waste a lot of it.', 'Seneca, On the Shortness of Life'],
    ['A journey of a thousand miles begins with a single step.', 'Lao Tzu, Tao Te Ching'],
    ['If there is no struggle, there is no progress.', 'Frederick Douglass, 1857'],
    ['You must do the thing you think you cannot do.', 'Eleanor Roosevelt, You Learn by Living'],
    ['Forever is composed of nows.', 'Emily Dickinson'],
    ['I dwell in Possibility.', 'Emily Dickinson'],
    ['For us, there is only the trying. The rest is not our business.', 'T. S. Eliot, Four Quartets'],
    ['Though she be but little, she is fierce.', 'William Shakespeare, A Midsummer Night\'s Dream'],
    ['Live the questions now.', 'Rainer Maria Rilke, Letters to a Young Poet'],
    ['Simplify, simplify.', 'Henry David Thoreau, Walden']
  ].map(function (q) { return { text: q[0], author: q[1] }; });
  root.LifeHome = { phase: phase, ink: function (ph) { return C[ph].ink; }, view: view, plant: plant, jar: jar, pig: pig, icon: icon, quotes: QUOTES };
})(window);
