// The profile's globe: an orthographic wireframe turning slowly, the coastlines (land.js) over its grid, and a square
// where each company was. globeFocus(country, company) eases that country to the front and holds it (profile.js);
// globeSettled() says it has arrived, globeProject(country) where its square is on the page.
(function () {
    var c = document.getElementById('globe'), g = c.getContext('2d'), R = 144, cx = 150, cy = 150, tilt = 0.38;
    // a polyline on the sphere: each [lon, lat] step split in short pieces so long coasts bend with the globe
    var LANDPTS = window.LAND.map(function (a) {
        var out = [];
        for (var i = 0; i < a.length - 2; i += 2) for (var k = 0; k < 4; k++) out.push([(a[i] + (a[i + 2] - a[i]) * k / 4) * Math.PI / 180, (a[i + 1] + (a[i + 3] - a[i + 1]) * k / 4) * Math.PI / 180]);
        out.push([a[a.length - 2] * Math.PI / 180, a[a.length - 1] * Math.PI / 180]);
        return out;
    });
    // [lat, lon, companies there (newest first), current?]: the capital of each country in the CV
    var SITES = [[35.68, 139.69, ['LIMIT BREAK', 'CELLID', 'PRETIA TECHNOLOGIES'], true], [4.71, -74.07, ['FUNDACIÓN CAPITAL'], false], [19.43, -99.13, ['NCITE'], false]];
    var lab = document.querySelector('.lab'), labFont = '16px "Micro 5", monospace';
    document.fonts.ready.then(function () { if (lab) { var cs = getComputedStyle(lab); labFont = cs.fontSize + ' ' + cs.fontFamily; } });
    function proj(lon, la, rot) {
        var x = Math.cos(la) * Math.sin(lon + rot), y = Math.sin(la), z = Math.cos(la) * Math.cos(lon + rot);
        var y2 = y * Math.cos(tilt) - z * Math.sin(tilt), z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
        return [cx + x * R, cy - y2 * R, z2];
    }
    function line(pts, front) {
        g.beginPath(); var on = false;
        pts.forEach(function (p) { if ((p[2] > 0) === front) { on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; } else on = false; });
        g.stroke();
    }
    // turning on its own; globeFocus(country, company) eases the country's site to the front and holds it there
    var rot = 0, last = null, target = null, focusName = null;
    var COUNTRY = { Japan: 0, Colombia: 1, Mexico: 2 };
    window.globeFocus = function (country, company) {
        var st = country && SITES[COUNTRY[country]];
        target = st ? -st[1] * Math.PI / 180 : null; focusName = st ? company.toUpperCase() : null;
    };
    window.globeSettled = function () {
        if (target === null) return false; var d = target - rot; d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return Math.abs(d) < 0.02;
    };
    window.globeProject = function (country) {
        var st = SITES[COUNTRY[country]]; if (!st) return null;
        var p = proj(st[1] * Math.PI / 180, st[0] * Math.PI / 180, rot), r = c.getBoundingClientRect();
        return { x: r.left + p[0] * r.width / c.width, y: r.top + p[1] * r.height / c.height, z: p[2] };
    };
    function frame(t) {
        var dt = last === null ? 0 : Math.min(t - last, 100); last = t;
        if (target === null) rot += dt * 0.00004;
        else { var d = target - rot; d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; rot += d * Math.min(1, dt * 0.006); }
        g.clearRect(0, 0, c.width, c.height);
        [false, true].forEach(function (front) {
            g.strokeStyle = front ? 'rgba(160,230,200,0.3)' : 'rgba(80,140,115,0.12)'; g.lineWidth = 1;
            for (var la = -75; la <= 75; la += 15) { var p = []; for (var lo = 0; lo <= 360; lo += 6) p.push(proj(lo * Math.PI / 180, la * Math.PI / 180, rot)); line(p, front); }
            for (var lo2 = 0; lo2 < 360; lo2 += 20) { var q = []; for (var la2 = -90; la2 <= 90; la2 += 6) q.push(proj(lo2 * Math.PI / 180, la2 * Math.PI / 180, rot)); line(q, front); }
        });
        // the land over the grid: the far side faint, the near side bright
        [false, true].forEach(function (front) {
            g.strokeStyle = front ? 'rgba(210,241,226,0.95)' : 'rgba(80,140,115,0.25)'; g.lineWidth = front ? 1.4 : 1; g.lineJoin = 'round';
            LANDPTS.forEach(function (pts) { line(pts.map(function (q) { return proj(q[0], q[1], rot); }), front); });
        });
        g.strokeStyle = 'rgba(160,230,200,0.9)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
        // where the companies are: a square per city, their names beside it; the current one amber
        SITES.forEach(function (st) {
            var p = proj(st[1] * Math.PI / 180, st[0] * Math.PI / 180, rot), x = Math.round(p[0]) + 0.5, y = Math.round(p[1]) + 0.5;
            if (p[2] <= 0) { g.strokeStyle = 'rgba(80,140,115,0.35)'; g.lineWidth = 1; g.strokeRect(x - 2.5, y - 2.5, 5, 5); return; }
            var a = Math.min(1, p[2] * 4), now = st[3], col = now ? '242,163,58' : '210,241,226';
            g.globalAlpha = a;
            g.fillStyle = 'rgb(4,10,8)'; g.fillRect(x - 4, y - 4, 8, 8);
            g.strokeStyle = 'rgb(' + col + ')'; g.lineWidth = 1.5; g.strokeRect(x - 4, y - 4, 8, 8);
            if (now) { g.fillStyle = 'rgb(' + col + ')'; g.fillRect(x - 2, y - 2, 4, 4); }
            var right = x < cx + 40, lx = right ? x + 12 : x - 12;
            g.font = labFont; g.textAlign = right ? 'left' : 'right'; g.textBaseline = 'middle';
            st[2].forEach(function (name, i) {
                var ty = y + (i - (st[2].length - 1) / 2) * 15, w = g.measureText(name).width;
                g.fillStyle = 'rgba(4,10,8,0.8)'; g.fillRect(right ? lx - 3 : lx - w - 3, ty - 7, w + 6, 14);
                g.fillStyle = focusName ? (name === focusName ? 'rgb(242,163,58)' : 'rgb(134,187,165)') : i === 0 && now ? 'rgb(242,163,58)' : 'rgb(210,241,226)'; g.fillText(name, lx, ty);
            });
            g.globalAlpha = 1;
        });
        requestAnimationFrame(frame);
    }
    document.fonts.ready.then(function () { requestAnimationFrame(frame); });
})();
