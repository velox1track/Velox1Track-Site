/* Velox 1 results pages: standings toggle + Race Replay.
   Data comes from the JSON block with id="rs-chart-data" on the page. */
(function () {
    'use strict';

    /* ---------- Standings toggle ---------- */
    var buttons = document.querySelectorAll('.rs-toggle-btn');
    var tables = document.querySelectorAll('.rs-standings, .rs-view-text');   // tables and caption text that change with the view
    Array.prototype.forEach.call(buttons, function (btn) {
        btn.addEventListener('click', function () {
            var view = btn.getAttribute('data-view');
            Array.prototype.forEach.call(buttons, function (b) {
                var on = b === btn;
                b.classList.toggle('is-active', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            Array.prototype.forEach.call(tables, function (t) {
                t.hidden = t.getAttribute('data-view') !== view;
            });
        });
    });

    /* ---------- Race Replay ---------- */
    var root = document.getElementById('rr');
    var dataEl = document.getElementById('rs-chart-data');
    if (!root || !dataEl) return;
    var data = JSON.parse(dataEl.textContent);

    var COLORS = { royal: '#4A63DB', orange: '#F0912F', green: '#2FC46E', yellow: '#E8BC2C', purple: '#A866E8', pink: '#E86AA8', carolina: '#6FB7E8' };
    var STEP_MS = 1500;      // time on each event
    var FINAL_HOLD_MS = 4500; // pause on the final result before replaying
    var START_HOLD_MS = 900;  // pause on the start line

    var E = data.events, N = E.length;
    var teams = data.teams.map(function (t, i) {
        return { name: t.name, color: COLORS[t.key] || '#E7E3E9', scores: t.scores, finish: i };
    });
    function fmt(n) { return n < 0 ? '−' + (-n) : String(n); }

    // Order and places after each event. Ties share a place; order among ties follows the previous event.
    var places = [];
    for (var i = 0; i < N; i++) {
        var sorted = teams.slice().sort(function (a, b) {
            return (b.scores[i] - a.scores[i]) ||
                (i ? places[i - 1].order.indexOf(a) - places[i - 1].order.indexOf(b) : a.finish - b.finish);
        });
        var pos = {};
        sorted.forEach(function (t, k) {
            var tiedAbove = k && sorted[k - 1].scores[i] === t.scores[i];
            pos[t.name] = tiedAbove ? pos[sorted[k - 1].name] : k + 1;
        });
        places.push({ order: sorted, pos: pos });
    }
    var leadChange = E.map(function (_, i) { return i > 0 && places[i].order[0] !== places[i - 1].order[0]; });

    var lo = 0, hi = 0;
    teams.forEach(function (t) { t.scores.forEach(function (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); }); });
    // Bars use 0..82% of the lane so the score always fits after the tip.
    function pct(v) { return ((v - lo) / (hi - lo)) * 82; }

    var rowsBox = document.getElementById('rr-rows');
    var rows = teams.map(function (t) {
        var row = document.createElement('div'); row.className = 'rr-row';
        var pos = document.createElement('div'); pos.className = 'rr-pos';
        var stripe = document.createElement('div'); stripe.className = 'rr-stripe'; stripe.style.background = t.color;
        var name = document.createElement('div'); name.className = 'rr-name'; name.textContent = t.name;
        var lane = document.createElement('div'); lane.className = 'rr-lane';
        var start = document.createElement('div'); start.className = 'rr-start'; start.style.left = pct(0) + '%';
        var bar = document.createElement('div'); bar.className = 'rr-bar'; bar.style.background = t.color;
        var score = document.createElement('div'); score.className = 'rr-score';
        var gap = document.createElement('div'); gap.className = 'rr-gap';
        lane.appendChild(start); lane.appendChild(bar); lane.appendChild(score);
        row.appendChild(pos); row.appendChild(stripe); row.appendChild(name); row.appendChild(lane); row.appendChild(gap);
        rowsBox.appendChild(row);
        return { t: t, row: row, pos: pos, bar: bar, score: score, gap: gap };
    });

    var stepsBox = document.getElementById('rr-steps');
    var stepBtns = E.map(function (ev, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'rr-step';
        b.setAttribute('aria-label', 'After event ' + (i + 1) + ', ' + ev);
        var bar = document.createElement('span'); bar.className = 'rr-step-bar';
        var lab = document.createElement('span'); lab.className = 'rr-step-label'; lab.textContent = ev;
        var num = document.createElement('span'); num.className = 'rr-step-num'; num.textContent = i + 1;
        b.appendChild(bar); b.appendChild(lab); b.appendChild(num);
        b.addEventListener('click', function () { pause(); go(i); });
        stepsBox.appendChild(b);
        return b;
    });

    var tagTop = document.getElementById('rr-tag-top');
    var tagMain = document.getElementById('rr-tag-main');
    var flash = document.getElementById('rr-flash');
    var playBtn = document.getElementById('rr-play');

    var step = N - 1;      // -1 = start line
    var playing = false;   // the loop is on
    var userPaused = false;
    var visible = false;
    var timer = null;

    function go(s) {
        step = s;
        var h = rows[0].row.offsetHeight || 66;
        rowsBox.style.height = (h * teams.length) + 'px';
        var order = s < 0 ? teams : places[s].order;
        var topScore = s < 0 ? null : order[0].scores[s];
        rows.forEach(function (r) {
            var v = s < 0 ? 0 : r.t.scores[s];
            r.row.style.top = (order.indexOf(r.t) * h) + 'px';
            var a = Math.min(pct(0), pct(v)), b = Math.max(pct(0), pct(v));
            r.bar.style.left = a + '%';
            r.bar.style.width = (v === 0 ? 0 : Math.max(b - a, 1.2)) + '%';
            r.bar.classList.toggle('neg', v < 0);
            r.bar.classList.toggle('zero', v === 0);
            r.score.style.left = 'calc(' + b + '% + ' + (v === 0 ? 10 : 6) + 'px)';
            r.score.textContent = fmt(v);
            var isLead = s >= 0 && v === topScore;
            r.row.classList.toggle('lead', isLead);
            r.pos.textContent = s < 0 ? '–' : places[s].pos[r.t.name];
            r.gap.textContent = s < 0 ? '' : (isLead ? 'Leader' : '−' + (topScore - v));
        });
        tagTop.textContent = '';
        if (s < 0) {
            tagTop.textContent = 'On the line';
            tagMain.textContent = 'Start';
        } else {
            tagTop.appendChild(document.createTextNode('After Event ' + (s + 1)));
            var long = document.createElement('span'); long.className = 'rr-long'; long.textContent = ' of ' + N;
            tagTop.appendChild(long);
            tagMain.textContent = E[s];
        }
        flash.classList.toggle('show', s >= 0 && leadChange[s]);
        stepBtns.forEach(function (b, i) {
            b.classList.toggle('done', i < s);
            b.classList.toggle('current', i === s);
            b.setAttribute('aria-current', i === s ? 'step' : 'false');
        });
    }

    function schedule() {
        clearTimeout(timer);
        if (!playing || !visible) return;
        var wait = step === N - 1 ? FINAL_HOLD_MS : (step < 0 ? START_HOLD_MS : STEP_MS);
        timer = setTimeout(function () {
            go(step >= N - 1 ? -1 : step + 1);   // after the final result, back to the start line and replay
            schedule();
        }, wait);
    }
    function setPlaying(on) {
        playing = on;
        playBtn.textContent = on ? 'Pause' : 'Play';
        playBtn.setAttribute('aria-pressed', on ? 'false' : 'true');
        schedule();
    }
    function pause() { userPaused = true; setPlaying(false); }

    playBtn.addEventListener('click', function () {
        if (playing) { pause(); }
        else {
            userPaused = false;
            if (step >= N - 1) go(-1);
            setPlaying(true);
        }
    });
    document.getElementById('rr-prev').addEventListener('click', function () { pause(); go(Math.max(-1, step - 1)); });
    document.getElementById('rr-next').addEventListener('click', function () { pause(); go(Math.min(N - 1, step + 1)); });

    // Start on the final result so the page reads correctly before anything plays.
    go(N - 1);
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
        setPlaying(false);
    } else {
        var started = false;
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible && !started) {      // first time on screen: run from the start line
                started = true;
                go(-1);
                setPlaying(true);
            } else if (!userPaused) {
                setPlaying(visible);          // keep looping while on screen, rest while scrolled away
                if (!visible) playBtn.textContent = 'Pause';
            }
        }, { threshold: 0.35 }).observe(root);
    }
    window.addEventListener('resize', function () { go(step); });
})();
