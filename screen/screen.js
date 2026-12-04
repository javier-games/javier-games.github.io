// The page's frame: the 1952 x 992 canvas scaled to fit the window (in the room, the monitor's iframe is that size), the
// sections switched from the aside's menu or the arrow keys (?slide=2 opens on the second), and the date and time on
// the aside's top edge.
(function () {
    var canvas = document.getElementById('canvas');
    function fit() {
        var s = Math.min(innerWidth / 1952, innerHeight / 992);
        canvas.style.transform = 'translate(' + (innerWidth - 1952 * s) / 2 + 'px,' + (innerHeight - 992 * s) / 2 + 'px) scale(' + s + ')';
    }
    addEventListener('resize', fit); fit();

    var slides = [].slice.call(document.querySelectorAll('.slide')), keys = document.querySelectorAll('[data-go]'), cur = 0;
    function show(i) {
        cur = (i + slides.length) % slides.length;
        slides.forEach(function (s, k) { s.hidden = k !== cur; });
        [].forEach.call(keys, function (b) { b.classList.toggle('is-on', +b.dataset.go === cur); });
    }
    [].forEach.call(keys, function (b) { b.addEventListener('click', function () { show(+b.dataset.go); }); });
    addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
    show((parseInt(new URLSearchParams(location.search).get('slide'), 10) || 1) - 1);

    // "26.12.04:13:18": YY.MM.DD:HH:MM
    var stamp = document.getElementById('stamp'), pad = function (n) { return String(n).padStart(2, '0'); };
    (function tick() {
        var n = new Date();
        stamp.textContent = pad(n.getFullYear() % 100) + '.' + pad(n.getMonth() + 1) + '.' + pad(n.getDate()) + ':' + pad(n.getHours()) + ':' + pad(n.getMinutes());
        setTimeout(tick, 60000 - n.getSeconds() * 1000 - n.getMilliseconds());
    })();
})();
