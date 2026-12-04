// The reel: the Vimeo player driven through its API by the controls in the aside (timecode, transport, display, audio),
// a fullscreen inside the page with its own bar, and fake level meters. Its sound follows the room's (MonitorScreen.ts).
(function () {
    var iframe = document.getElementById('reel'), vbox = document.getElementById('vbox'), player = new Vimeo.Player(iframe);
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var hms = function (t) { t = Math.floor(t || 0); return Math.floor(t / 3600) + ':' + [Math.floor(t / 60) % 60, t % 60].map(pad).join(':'); };
    // the timecode's digits and colons as separate glyphs (styled apart: .tc i, .tc b); the total as plain text
    var boxes = function (el, str) { if (el.id === 'dur') { el.textContent = str; return; } el.innerHTML = str.split('').map(function (c) { return c === ':' ? '<b>:</b>' : '<i>' + c + '</i>'; }).join(''); };
    var tc = document.getElementById('tc'), dur = document.getElementById('dur'), state = document.getElementById('osd-state');
    boxes(tc, '0:00:00'); boxes(dur, '0:00:00');
    var scrub = document.getElementById('scrub'), N = 64, duration = 0, now = 0, playing = true;
    for (var k = 0; k < N; k++) scrub.appendChild(document.createElement('i'));
    function draw() {
        var at = duration ? Math.floor(now / duration * N) : -1;
        [].forEach.call(scrub.children, function (s, i) { s.className = i < at ? 'on' : i === at ? 'at' : ''; });
        boxes(tc, hms(now)); fbSync();
    }
    player.getDuration().then(function (d) { duration = d; boxes(dur, hms(d)); draw(); });
    // ask the player for its time a few times a second (only while the reel's slide is showing)
    setInterval(function () {
        if (document.querySelector('.player').closest('.slide').hidden) return;
        player.getCurrentTime().then(function (t) { now = t; draw(); }).catch(function () {});
        if (!duration) player.getDuration().then(function (d) { duration = d; boxes(dur, hms(d)); }).catch(function () {});
    }, 250);
    scrub.addEventListener('click', function (e) { var r = scrub.getBoundingClientRect(); if (duration) player.setCurrentTime(duration * (e.clientX - r.left) / r.width); });
    var play = document.getElementById('k-play');
    function setPlaying(on) { playing = on; play.textContent = on ? '❚❚' : '▶'; play.classList.toggle('is-on', on); state.textContent = on ? 'PLAY' : 'PAUSE'; fbSync(); }
    play.onclick = function () { (playing ? player.pause() : player.play()).catch(function () {}); setPlaying(!playing); };
    document.getElementById('k-stop').onclick = function () { player.pause(); player.setCurrentTime(0); setPlaying(false); state.textContent = 'STOP'; };
    document.getElementById('k-back').onclick = function () { player.setCurrentTime(Math.max(0, now - 10)); };
    document.getElementById('k-fwd').onclick = function () { player.setCurrentTime(Math.min(duration - 0.5, now + 10)); };
    var touched = false;      // once the visitor picks a display or audio here, the room's sound stops setting them
    function setMode(m) {
        [].forEach.call(document.querySelectorAll('#mode [data-m]'), function (x) { x.classList.toggle('is-on', x.dataset.m === m); });
        vbox.classList.toggle('mono', m === 'mono'); vbox.classList.toggle('color', m === 'color');
    }
    document.getElementById('mode').onclick = function (e) {
        var b = e.target.closest('[data-m]'); if (!b) return;
        touched = true; setMode(b.dataset.m);
    };
    // fullscreen inside the screen, not the browser's: the video box (with its tint, colour or mono) grows over the
    // whole page, which in the room is the monitor. Its place is measured in page units (offsets ignore the page's
    // scale), so it lands on the page's corners. The icon at its top right, Esc, or leaving the slide brings it back.
    var full = false;
    function setFull(on) {
        full = on; document.getElementById('canvas').classList.toggle('full-on', on); vbox.classList.toggle('full', on); if (!on) vbox.classList.remove('ctl-on');
        if (!on) { vbox.style.left = vbox.style.top = vbox.style.width = vbox.style.height = ''; return; }
        var x = 0, y = 0;
        for (var el = vbox.offsetParent; el && el.id !== 'canvas'; el = el.offsetParent) { x += el.offsetLeft + el.clientLeft; y += el.offsetTop + el.clientTop; }
        vbox.style.left = -x + 'px'; vbox.style.top = -y + 'px'; vbox.style.width = '1952px'; vbox.style.height = '992px'; wake();
    }
    [].forEach.call(document.querySelectorAll('.fs'), function (b) { b.onclick = function () { setFull(!full); }; });
    // Esc leaves fullscreen first (and isn't passed to the room, where it would step the camera back)
    window.addEventListener('keydown', function (e) { if (full && e.key === 'Escape') { e.stopImmediatePropagation(); setFull(false); } }, true);
    new MutationObserver(function () { if (document.querySelector('.player').closest('.slide').hidden) setFull(false); })
        .observe(document.querySelector('.player').closest('.slide'), { attributes: true, attributeFilter: ['hidden'] });
    // sound: the reel starts muted (the only way it may start on its own); SOUND ON unmutes it in place. Browsers allow
    // that once the visitor has clicked on the page, and pressing the button is that click.
    var sndOn = false;
    function markSnd() { [].forEach.call(document.querySelectorAll('#snd [data-s]'), function (x) { x.classList.toggle('is-on', (x.dataset.s === '1') === sndOn); }); fbSync(); }
    function setSound(on) {
        return (on ? player.setMuted(false).then(function () { return player.setVolume(1); }) : player.setMuted(true)).then(function () {
            sndOn = on; markSnd();
            if (on && !playing) { player.play(); setPlaying(true); }
        });
    }
    document.getElementById('snd').onclick = function (e) {
        var b = e.target.closest('[data-s]'); if (!b || b.classList.contains('is-on')) return;
        touched = true;
        setSound(b.dataset.s === '1').catch(function () { window.open('https://vimeo.com/798235214', '_blank'); });   // refused: play it on Vimeo instead
    };
    // the room's sound switch sets the defaults: sound on there = colour with sound, off = mono and muted. The room
    // posts it on load and on every change; on its own (no room) the page starts mono and muted. If the browser won't
    // let the reel unmute by itself, it stays muted and mono.
    function follow(on) {
        if (touched) return;
        if (!on) { setMode('mono'); setSound(false).catch(function () {}); return; }
        setSound(true).then(function () { setMode('color'); }, function () { setMode('mono'); sndOn = false; markSnd(); });
    }
    setMode('mono');
    window.addEventListener('message', function (e) {
        if (e.source === parent && e.data && e.data.type === 'site-sound') player.ready().then(function () { follow(!!e.data.on); });
    });
    if (parent !== window) parent.postMessage({ type: 'site-sound?' }, location.origin);
    // leaving the slide pauses the reel (and its sound); coming back resumes it
    new MutationObserver(function () {
        var hidden = document.querySelector('.player').closest('.slide').hidden;
        if (hidden) player.pause().catch(function () {}); else if (playing) player.play().catch(function () {});
    }).observe(document.querySelector('.player').closest('.slide'), { attributes: true, attributeFilter: ['hidden'] });
    player.ready().then(function () { if (document.querySelector('.player').closest('.slide').hidden) player.pause(); });
    // level meter: a lively fake while playing (the cross-origin player gives no audio data)
    var chs = document.querySelectorAll('#vu .ch'), L = 36;
    chs.forEach(function (c) { for (var i = 0; i < L; i++) { var x = document.createElement('i'); if (i >= L - 3) x.dataset.z = 'clip'; else if (i >= L - 8) x.dataset.z = 'hot'; c.appendChild(x); } });
    var lv = [0, 0];
    setInterval(function () {
        chs.forEach(function (c, j) {
            var target = playing ? 10 + Math.random() * 16 : 0; lv[j] += (target - lv[j]) * 0.5;
            [].forEach.call(c.children, function (x, i) { x.className = i < lv[j] ? 'on' + (x.dataset.z ? ' ' + x.dataset.z : '') : ''; });
        });
    }, 90);
    // fullscreen bar: its buttons press the ones in the column, so both stay in step
    var fbar = document.getElementById('fbar'), fbScrub = document.getElementById('fb-scrub'), fbTc = document.getElementById('fb-tc');
    for (var q = 0; q < N; q++) fbScrub.appendChild(document.createElement('i'));
    function fbSync() {
        if (!fbar) return;
        var at = duration ? Math.floor(now / duration * N) : -1;
        [].forEach.call(fbScrub.children, function (s, i) { s.className = i < at ? 'on' : i === at ? 'at' : ''; });
        fbTc.textContent = hms(now) + ' / ' + hms(duration);
        document.getElementById('fb-play').textContent = playing ? '❚❚' : '▶';
        var snd = document.getElementById('fb-snd'); snd.textContent = sndOn ? 'SOUND ON' : 'MUTED'; snd.classList.toggle('is-on', sndOn);
    }
    fbar.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.k) document.getElementById(b.dataset.k).click();
        else if (b.id === 'fb-snd') document.querySelector('#snd [data-s="' + (sndOn ? 0 : 1) + '"]').click();
        wake();
    });
    fbScrub.addEventListener('click', function (e) { var r = fbScrub.getBoundingClientRect(); if (duration) player.setCurrentTime(duration * (e.clientX - r.left) / r.width); });
    var sleepT = 0;
    function wake() {
        if (!vbox.classList.contains('full')) return;
        vbox.classList.add('ctl-on'); clearTimeout(sleepT);
        sleepT = setTimeout(function () { if (!fbar.matches(':hover')) vbox.classList.remove('ctl-on'); else wake(); }, 2500);
    }
    vbox.addEventListener('pointermove', wake); vbox.addEventListener('pointerdown', wake);
    // a click on the picture itself (not on a control) plays or pauses
    vbox.addEventListener('click', function (e) { if (!e.target.closest('button, .fb-scrub, .fbar')) document.getElementById('k-play').click(); });
    fbSync();
})();
