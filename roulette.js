/* Race Roulette Simulator (Format page).
   The card is an SVG in the app's 1080 x 1350 reveal-card coordinates (see format.html).
   Spin: a vertical reel like the hype reel, fast at first, slowing into the box (~2.3 s). */
(function () {
    'use strict';
    var root = document.getElementById('spin');
    if (!root) return;
    var NS = 'http://www.w3.org/2000/svg';

    // Default Velox 1 event list (the Race Lineup), in reel order.
    var EVENTS = ['50M', '100M', '200M', '300M', '400M', '500M', '600M', '800M', '1.2KM', '1 MILE', '2KM', '2.4KM',
                  '4x100', '4x200', '4x400', '100-100-200-400', '200-200-400-800'];
    var FIRST_RELAY = EVENTS.indexOf('4x100');
    var N = EVENTS.length;

    // Card geometry from the app's renderReveal().
    var MID = 756;            // box center line
    var NAME_Y = MID + 6;     // big name's vertical middle
    var ROW = 249.6;          // distance to the faded names above/below
    var BIG = 262.4;          // big name size before shrinking
    var MAX_W = 820;          // big name max width
    var SMALL = 160;          // faded names size
    var FADED = 0.16;         // faded names opacity

    var SPIN_MS = 2300;       // about the hype reel's spin
    var MIN_PASS = 16;        // events that fly by before the landing
    var SLOTS = 2;

    var card = document.getElementById('spin-card');
    var reel = document.getElementById('spin-reel');
    var btn = document.getElementById('spin-button');
    var eyebrow = document.getElementById('spin-eyebrow');
    var foot = document.getElementById('spin-foot');
    var result = document.getElementById('spin-result');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var els = [];
    for (var k = -SLOTS; k <= SLOTS + 1; k++) {
        var t = document.createElementNS(NS, 'text');
        t.setAttribute('class', 'spin-item');
        t.setAttribute('x', '540');
        t.setAttribute('text-anchor', 'middle');
        t.setAttribute('dominant-baseline', 'central');
        reel.appendChild(t);
        els.push(t);
    }

    var pos = Math.floor(Math.random() * N);
    var startIdx = pos;
    var spun = false, spinning = false;
    var bigSize = {};   // per event: center size after shrinking in 4px steps to fit 820px

    function mod(i) { return ((i % N) + N) % N; }
    function label(i) { return (!spun && i === startIdx) ? '?' : EVENTS[mod(i)]; }

    function measure() {
        var probe = document.createElementNS(NS, 'text');
        probe.setAttribute('class', 'spin-item');
        probe.setAttribute('font-size', BIG);
        probe.setAttribute('opacity', '0');
        reel.appendChild(probe);
        EVENTS.concat(['?']).forEach(function (name) {
            probe.textContent = name;
            var size = BIG, w = probe.getComputedTextLength();
            while (w * size / BIG > MAX_W && size > 40) size -= 4;
            bigSize[name] = size;
        });
        reel.removeChild(probe);
        // Header: divider 26px right of the wider of "VELOX 1" / "TEAM TRACK", meet name 26px past it.
        var brandW = Math.max(document.getElementById('spin-brand').getComputedTextLength(),
                              document.getElementById('spin-tag').getComputedTextLength());
        var dx = 184.7 + brandW + 26;
        document.getElementById('spin-divider').setAttribute('x', dx.toFixed(1));
        document.getElementById('spin-meet').setAttribute('x', (dx + 3 + 26).toFixed(1));
        document.getElementById('spin-date').setAttribute('x', (dx + 3 + 26).toFixed(1));
    }

    function draw(p, speed) {
        var base = Math.floor(p);
        var blur = reduce ? 0 : Math.min(2.5, speed / 8);
        els.forEach(function (el, j) {
            var i = base + j - SLOTS;
            var d = i - p;                         // rows from center (+ = below)
            var a = Math.min(Math.abs(d), 1);
            var name = label(i);
            var size = (bigSize[name] || BIG) + (SMALL - (bigSize[name] || BIG)) * a;
            var y = (d <= 0 ? NAME_Y + d * (NAME_Y - (MID - ROW)) : NAME_Y + d * ((MID + ROW) - NAME_Y));
            el.textContent = name;
            el.setAttribute('y', y.toFixed(1));
            el.setAttribute('font-size', size.toFixed(1));
            var far = Math.abs(d) > 1 ? Math.max(0, 1 - (Math.abs(d) - 1) * 2) : 1;   // rows past the faded names vanish
            el.setAttribute('opacity', ((1 - (1 - FADED) * a) * far).toFixed(3));
            el.style.filter = blur > 0.2 ? 'blur(' + blur.toFixed(2) + 'px)' : '';
        });
    }

    // How a screen reader should say an event name.
    function spoken(name) {
        if (name === '1 MILE') return '1 mile';
        if (/^4x/.test(name)) return '4 by ' + name.slice(2) + ' meter relay';
        if (name.indexOf('-') > 0) return name.split('-').join(', ') + ' meter relay';
        if (/KM$/.test(name)) return name.slice(0, -2) + ' kilometers';
        return name.slice(0, -1) + ' meters';
    }

    function ease(x) { return 1 - Math.pow(1 - x, 2.8); }   // fast start, long slow landing

    function land(idx) {
        var relay = idx >= FIRST_RELAY;
        eyebrow.textContent = relay ? 'RELAY' : 'NEXT EVENT';
        foot.textContent = relay ? 'FOUR LEGS · EVERYONE CAN RUN IT' : 'EACH TEAM PICKS ONE RUNNER';
        result.textContent = 'Next event: ' + spoken(EVENTS[idx]);
        card.classList.remove('is-landed'); void card.getBoundingClientRect(); card.classList.add('is-landed');
        btn.textContent = 'Spin again';
        btn.disabled = false;
        spinning = false;
    }

    function spin() {
        if (spinning) return;
        spinning = true;
        btn.disabled = true;
        btn.textContent = 'Spinning…';
        eyebrow.textContent = 'DRAWING…';
        var current = mod(Math.round(pos)), target;
        do { target = Math.floor(Math.random() * N); } while (target === current);
        var from = Math.round(pos);
        var to = from + MIN_PASS + mod(target - (from + MIN_PASS));
        if (reduce) { pos = to; spun = true; draw(pos, 0); land(target); return; }
        var t0 = null, last = from, lastT = 0;
        function frame(now) {
            if (t0 === null) { t0 = now; lastT = now; }
            var x = Math.min(1, (now - t0) / SPIN_MS);
            pos = from + (to - from) * ease(x);
            if (pos > from + 0.5) spun = true;
            var speed = Math.abs(pos - last) / Math.max(1, now - lastT) * 1000;   // events per second
            last = pos; lastT = now;
            draw(pos, speed);
            if (x < 1) requestAnimationFrame(frame);
            else { pos = to; draw(pos, 0); land(target); }
        }
        requestAnimationFrame(frame);
    }

    btn.addEventListener('click', spin);
    function redraw() { measure(); draw(pos, 0); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
    redraw();
})();
