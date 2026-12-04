// The profile: the experience timeline, the links, and the project frames that open beside the globe.

// experience, from the CV: [from, to (null = now), role, company, country]
var EXP = [
    [[2025, 5], null, 'Sr. UI Software Engineer', 'Limit Break', 'Japan'],
    [[2024, 12], [2025, 5], 'Sr. Software Engineer', 'Cellid', 'Japan'],
    [[2022, 1], [2024, 7], 'Sr. Software Engineer', 'Pretia Technologies', 'Japan'],
    [[2020, 10], [2021, 12], 'Sr. Software Engineer', 'Fundación Capital', 'Colombia'],
    [[2018, 12], [2020, 9], 'Lead Game Developer', 'Ncite', 'Mexico'],
    [[2017, 9], [2018, 11], 'Jr. Gameplay Programmer', 'Ncite', 'Mexico'],
];

// the timeline, oldest on the left; hovering a role turns the globe to where it was and opens its frames (expHover, below)
(function () {
    var ym = function (d) { return d ? d[0] + '.' + String(d[1]).padStart(2, '0') : 'NOW'; };
    var list = document.getElementById('exp-list');
    list.innerHTML = EXP.map(function (e, i) {
        return '<li' + (e[1] ? '' : ' class="now"') + ' data-i="' + i + '"><span class="lab x-when">' + ym(e[0]) + ' — ' + ym(e[1]) +
            '</span><span class="x-role">' + e[2].toUpperCase() + '</span><span class="x-co">' + e[3] + '</span></li>';
    }).reverse().join('');
    [].forEach.call(list.children, function (li) {
        li.addEventListener('mouseenter', function () { window.expHover(EXP[+li.dataset.i]); });
        li.addEventListener('mouseleave', function () { window.expHover(null); });
    });
})();

// the links: the reel has its own section, Behance its own pages in the room's logbook
document.getElementById('links').innerHTML = [
    ['LINKEDIN', 'linkedin.com/in/javier-games'],
    ['GITHUB', 'github.com/javier-games'],
    ['ITCH.IO', 'javier-games.itch.io'],
].map(function (l) {
    return '<a class="link" href="' + l[2] + '" target="_blank" rel="noopener"><span><b>' + l[0] + '</b><small>' + l[1] + '</small></span><svg class="ext" viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5M11.5 9.5v4h-9v-9h4"/></svg></a>';
}).join('');

// project frames: hovering a role turns the globe to its country; once there a line runs from the company's square to a spot
// beside the globe, draws the frame's outline, and the frame fades in. One or two frames, picked at random from the company's
// projects (data/projects.json), at random places that do not overlap. Leaving the role waits a second, closes, and the globe turns on.
(function () {
    var area = document.getElementById('kf'), svg = document.getElementById('kf-link');
    var AREA = { x: 724, y: 112, w: 336, h: 300 }, FW = 176, FH = 99;            // page px: between the name and the globe (.kf)
    var pools = fetch('data/projects.json').then(function (r) { return r.json(); }).then(function (d) {
        var out = {};
        Object.keys(d).forEach(function (co) {
            if (co[0] === '_') return;
            out[co] = [];
            d[co].forEach(function (p) {
                var yt = /(?:v=|youtu\.be\/)([\w-]{11})/.exec(p.url);
                var fs = yt ? ['hq1', 'hq2', 'hq3', 'maxresdefault'].map(function (k) { return 'https://i.ytimg.com/vi/' + yt[1] + '/' + k + '.jpg'; }) : p.frames || [];
                fs.forEach(function (src) { out[co].push({ src: src, url: p.url, title: p.title }); });
            });
        });
        return out;
    });
    var cur = null, shown = [], t0 = 0, closeAt = 0, closing = 0, keep = false, NS = 'http://www.w3.org/2000/svg';
    function place(n) {
        var r = [];
        for (var k = 0; k < n; k++) for (var tries = 0; tries < 80; tries++) {
            var b = { x: AREA.x + Math.random() * (AREA.w - FW), y: AREA.y + Math.random() * (AREA.h - FH) };
            if (r.every(function (o) { return b.x + FW + 14 < o.x || o.x + FW + 14 < b.x || b.y + FH + 14 < o.y || o.y + FH + 14 < b.y; })) { r.push(b); break; }
        }
        return r;
    }
    function clear() { shown.forEach(function (f) { f.el.remove(); f.line.remove(); f.box.remove(); }); shown = []; }
    function open(e) {
        clear(); cur = e; t0 = 0; closeAt = 0; closing = 0;
        window.globeFocus && window.globeFocus(e[4], e[3]);
        pools.then(function (P) {
            if (cur !== e) return;
            var pool = (P[e[3]] || []).slice(), n = Math.min(pool.length, Math.random() < 0.5 ? 1 : 2), at = place(n);
            for (var k = 0; k < at.length; k++) {
                var f = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], b = at[k];
                var el = document.createElement('a'); el.className = 'kf-f'; el.href = f.url; el.target = '_blank'; el.rel = 'noopener'; el.title = f.title;
                el.style.cssText = 'left:' + (b.x - AREA.x) + 'px;top:' + (b.y - AREA.y) + 'px;width:' + FW + 'px;height:' + FH + 'px';
                el.innerHTML = '<img src="' + f.src + '" alt="">';
                el.addEventListener('mouseenter', function () { keep = true; closeAt = 0; });
                el.addEventListener('mouseleave', function () { keep = false; if (cur) closeAt = performance.now() + 1000; });
                area.appendChild(el);
                var line = document.createElementNS(NS, 'path'), box = document.createElementNS(NS, 'rect');
                box.setAttribute('x', b.x); box.setAttribute('y', b.y); box.setAttribute('width', FW); box.setAttribute('height', FH);
                box.style.opacity = 0;
                svg.appendChild(line); svg.appendChild(box);
                shown.push({ el: el, line: line, box: box, b: b, delay: k * 220 });
            }
        });
    }
    function startClose() { closing = performance.now(); }
    window.expHover = function (e) {
        if (e) { if (cur && !closing && cur[3] === e[3]) { closeAt = 0; return; } open(e); }
        else if (cur) closeAt = performance.now() + 1000;
    };
    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
    function tick(now) {
        requestAnimationFrame(tick);
        if (closeAt && !keep && now >= closeAt && !closing) { closeAt = 0; startClose(); }
        if (closing) {
            var q = 1 - ease((now - closing) / 300);
            shown.forEach(function (f) { f.el.style.opacity = q; f.line.style.opacity = q; f.box.style.opacity = q; });
            if (q <= 0) { clear(); cur = null; closing = 0; window.globeFocus && window.globeFocus(null); }
            return;
        }
        if (!cur || !shown.length) return;
        if (!t0) { if (!window.globeSettled || !window.globeSettled()) return; t0 = now; }
        var p = window.globeProject(cur[4]), r = svg.getBoundingClientRect(), k = 1952 / r.width;
        var mx = (p.x - r.left) * k, my = (p.y - r.top) * k;
        shown.forEach(function (f) {
            var t = now - t0 - f.delay, b = f.b;
            // line: the square on the globe → a knee 24 px right of the frame → the frame's right edge, middle
            var ax = b.x + FW, ay = b.y + FH / 2, kx = ax + 24;
            var pts = [[mx, my], [kx, ay], [ax, ay]], len = Math.hypot(kx - mx, ay - my) + 24;
            f.line.setAttribute('d', 'M' + pts.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L'));
            f.line.style.strokeDasharray = len; f.line.style.strokeDashoffset = len * (1 - ease(t / 380));
            // outline: drawn round from the point the line arrives at
            var per = 2 * (FW + FH); f.box.style.strokeDasharray = per; f.box.style.strokeDashoffset = per * (1 - ease((t - 380) / 420));
            f.box.style.opacity = t > 380 ? 1 : 0;
            f.el.style.opacity = ease((t - 800) / 300);
            f.el.style.pointerEvents = t > 900 ? 'auto' : 'none';
        });
    }
    requestAnimationFrame(tick);
})();
