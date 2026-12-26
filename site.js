(function () {
  "use strict";
  // 영상 두 개는 늘 소리 없이, 보일 때만 돈다
  document.querySelectorAll(".trailer video, #short video").forEach(function (v) {
    v.muted = true;
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) v.play().catch(function () {}); else v.pause();
    }, { threshold: 0.2 }).observe(v);
  });

  // 소리는 페이지 전체에 배경음악 하나. 오른쪽 아래 단추로 켜고 끈다 (끄면 게임 효과음도 안 난다)
  var soundOn = false;
  (function () {
    var spots = document.querySelectorAll(".sound"), toyBox = document.querySelector("[data-audio]");
    if (!spots.length || !toyBox) return;
    var b = spots[0], bgm = new Audio(toyBox.dataset.audio + "bgm.mp3");
    bgm.loop = true; bgm.preload = "none";
    spots.forEach(function (x) { x.remove(); });
    b.classList.add("float");
    b.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path class="horn" d="M3 9.2v5.6h3.8L12 19.4V4.6L6.8 9.2z"/><path class="wave" d="M15.3 8.8a4.6 4.6 0 0 1 0 6.4M18 6.2a8.2 8.2 0 0 1 0 11.6"/><path class="cross" d="M15.6 9.2l5.6 5.6M21.2 9.2l-5.6 5.6"/></svg>';
    document.body.appendChild(b);
    function saved() { try { return localStorage.getItem("tp-sound"); } catch (e) { return null; } }
    function save(v) { try { localStorage.setItem("tp-sound", v); } catch (e) {} }
    function show(on) {
      soundOn = on;
      b.classList.toggle("on", on);
      b.setAttribute("aria-label", on ? b.dataset.off : b.dataset.on);
      b.title = on ? b.dataset.off : b.dataset.on;
    }
    function turn(on) {
      show(on);
      if (!on) { bgm.pause(); return; }
      bgm.play().catch(function (e) { if (e.name === "NotAllowedError" && bgm.paused) show(false); });   // 브라우저가 막으면 꺼진 모양으로
    }
    b.addEventListener("click", function () { b.classList.remove("call"); turn(!soundOn); save(soundOn ? "on" : "off"); });
    // 브라우저는 방문자가 손대기 전에는 소리를 막는다. 그래서 음악을 미리 받아 두고, 처음 손대는 순간(누르기·키보드) 바로 튼다. 껐던 사람에게는 틀지 않는다
    var tries = ["pointerdown", "pointerup", "touchend", "keydown", "click"];
    function first(e) {
      if (!bgm.paused || saved() === "off") { stopTrying(); return; }
      if (e.target.closest && (b.contains(e.target) || e.target.closest("a:not([data-start])"))) return;   // 단추는 제 일을 하고, 링크는 다른 곳으로 간다
      turn(true);   // 이 손짓으로도 막히면 꺼진 모양으로 돌아가고, 다음 손짓에 다시 해 본다
    }
    function stopTrying() { tries.forEach(function (t) { document.removeEventListener(t, first, true); }); }
    tries.forEach(function (t) { document.addEventListener(t, first, true); });
    bgm.addEventListener("playing", function () { b.classList.remove("call"); stopTrying(); });
    function fetchAhead() { if (saved() !== "off" && bgm.paused) { bgm.preload = "auto"; bgm.load(); } }
    if (document.readyState === "complete") fetchAhead(); else window.addEventListener("load", fetchAhead);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) bgm.pause(); else if (soundOn) turn(true);
    });
    show(false);
    if (saved() !== "off") { b.classList.add("call"); turn(true); }   // 허용된 브라우저에서는 접속하자마자
  })();

  var toy = document.querySelector(".toy");
  if (!toy) return;
  function q(s) { return toy.querySelector(s); }
  var road = q(".toy-road"), startBox = q(".toy-start"), endBox = q(".toy-end"), clock = q(".clock"), bar = q(".toy-bar i"), counter = q(".toy-n");
  var names = ["g_sedan", "g_taxi", "g_bus", "g_ice", "g_mini", "g_sports"], ranks = toy.dataset.ranks.split("|");
  var LIMIT = 60, TIME = 20, lanes = [3, 113, 223, 333];
  var cars = [], wait, left, caught, wrong, combo, best, playing = false, counting = false, seen = false, running = false, last = 0;
  var snd = {}, go = startBox.querySelector("button"), cd = q(".toy-cd");
  ["tick", "start", "catch", "combo", "wrong", "clear"].forEach(function (n) { snd[n] = new Audio(toy.dataset.audio + n + ".mp3"); snd[n].preload = "none"; });
  function play(n) { if (!soundOn) return; try { snd[n].currentTime = 0; } catch (e) {} snd[n].play().catch(function () {}); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function spawn(lane, x) {
    var ramp = playing ? 1 + (TIME - left) / TIME * 0.45 : 0.8;   // 뒤로 갈수록 빨라진다
    var over = Math.random() < 0.5;
    var speed = Math.round(over ? rand(LIMIT + 8, 120) : rand(31, LIMIT - 4));
    var el = document.createElement("button"), back = lane < 2;
    el.type = "button";
    el.className = "car" + (back ? " flip" : "");
    el.style.top = lanes[lane] + "px";
    el.innerHTML = "<span>" + speed + '</span><img alt="" src="' + toy.dataset.img + names[Math.floor(rand(0, names.length))] + '.png">';
    var car = { el: el, lane: lane, over: over, v: (back ? -1 : 1) * (70 + speed * 1.15) * ramp, x: x != null ? x : back ? road.clientWidth + 10 : -120, hit: false };
    // 누르는 순간 잡는다 (click 은 움직이는 차에서 놓칠 수 있다). 키보드는 click 으로 온다
    el.addEventListener("pointerdown", function (e) { e.preventDefault(); tap(car); });
    el.addEventListener("click", function (e) { if (e.detail === 0) tap(car); });
    el.style.transform = "translateX(" + car.x + "px)";
    road.appendChild(el);
    cars.push(car);
  }

  function pop(car, text, bad) {
    var p = document.createElement("div");
    p.className = "pop" + (bad ? " bad" : "");
    p.textContent = text;
    p.style.left = Math.max(105, Math.min(road.clientWidth - 105, car.x + 50)) + "px";
    p.style.top = Math.max(60, lanes[car.lane] + 45) + "px";
    road.appendChild(p);
    setTimeout(function () { p.remove(); }, 900);
  }

  function tap(car) {
    if (!playing || car.hit) return;
    if (!car.over) {
      combo = 0; wrong++;
      pop(car, toy.dataset.bad, true);
      play("wrong");
      road.classList.remove("oops"); void road.offsetWidth; road.classList.add("oops");
      return;
    }
    car.hit = true;
    car.el.classList.add("hit");
    caught++; combo++; best = Math.max(best, combo);
    counter.textContent = caught;
    pop(car, toy.dataset.good + (combo > 1 ? " " + toy.dataset.combo + " x" + combo : ""));
    play(combo > 2 ? "combo" : "catch");
    if (navigator.vibrate) navigator.vibrate(20);
  }

  function clear() { cars.forEach(function (c) { c.el.remove(); }); cars = []; }

  // 셋, 둘, 하나 세는 동안 규칙을 읽게 한다
  function ready() {
    if (playing || counting) return;
    counting = true;
    document.body.classList.add("in-play");
    endBox.hidden = true; startBox.hidden = false;
    go.hidden = true; cd.hidden = false;
    var n = 3;
    (function tick() {
      if (n === 0) { counting = false; go.hidden = false; cd.hidden = true; start(); return; }
      cd.textContent = n--;
      play("tick");
      setTimeout(tick, 1000);
    })();
  }

  function start() {
    clear();
    left = TIME; caught = wrong = combo = best = 0;
    wait = [0, 0.5, 0.2, 0.7];
    counter.textContent = "0";
    startBox.hidden = endBox.hidden = true;
    toy.classList.remove("hurry");
    playing = true;
    play("start");
    loop();
  }

  function rankText() {
    var i = Math.max(0, Math.min(ranks.length - 1, Math.floor((caught - wrong) / 2)));
    return { i: i, text: ranks[i] + toy.dataset.cls };
  }

  function finish() {
    playing = false;
    document.body.classList.remove("in-play");
    toy.classList.remove("hurry");
    var r = rankText();
    q(".toy-rank img").src = toy.dataset.img + "rank/" + (r.i + 1) + ".png";
    q(".toy-rank b").textContent = r.text;
    q(".e-n").textContent = caught;
    q(".e-c").textContent = "x" + best;
    endBox.hidden = false;
    play("clear");
  }

  // 결과 공유: 휴대폰은 공유 창, 없으면 글과 주소를 복사한다
  q(".share").addEventListener("click", function () {
    var text = toy.dataset.share.replace("{n}", caught).replace("{r}", rankText().text), url = toy.dataset.url, b = this;
    if (navigator.share) return navigator.share({ text: text, url: url }).catch(function () {});
    navigator.clipboard.writeText(text + " " + url).then(function () {
      var old = b.dataset.name || (b.dataset.name = b.textContent);
      b.textContent = toy.dataset.copied;
      setTimeout(function () { b.textContent = old; }, 1800);
    }).catch(function () {});
  });

  function frame(now) {
    if (!seen) { running = false; return; }
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (playing) {
      left -= dt;
      clock.textContent = Math.max(0, Math.ceil(left));
      bar.style.transform = "scaleX(" + Math.max(0, left / TIME) + ")";
      toy.classList.toggle("hurry", left < 5);
      if (left <= 0) finish();
    }
    for (var i = 0; i < 4; i++) {
      wait[i] -= dt;
      if (wait[i] <= 0) { spawn(i); wait[i] = playing ? rand(0.9, 1.7) : rand(1.6, 3); }
    }
    cars = cars.filter(function (c) {
      // 앞차를 뚫고 지나가지 않게 속도를 맞춘다
      var v = c.v;
      cars.forEach(function (o) {
        if (o === c || o.lane !== c.lane || o.hit) return;
        var gap = (o.x - c.x) * Math.sign(c.v);
        if (gap > 0 && gap < 118 && Math.abs(o.v) < Math.abs(v)) v = o.v;
      });
      if (c.hit) c.gone = (c.gone || 0) + dt; else c.x += v * dt;
      c.el.style.transform = "translateX(" + c.x + "px)";
      if (c.x < -130 || c.x > road.clientWidth + 20 || c.gone > 0.6) { c.el.remove(); return false; }
      return true;
    });
    requestAnimationFrame(frame);
  }
  function loop() {
    if (running || !seen) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }

  wait = [0, 1.2, 0.6, 1.8];
  for (var i = 0; i < 4; i++) spawn(i, (0.12 + 0.22 * i) * road.clientWidth);
  go.addEventListener("click", ready);
  q(".again").addEventListener("click", ready);
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; loop(); }, { threshold: 0.15 }).observe(toy);

  // 도전 단추: 게임 자리로 가서 바로 시작할 수 있게 한다. 휴대전화에서는 아래에 따라다닌다
  var sticky = document.querySelector(".sticky"), big = document.querySelectorAll(".btn.big[data-start]"), near = new Set();
  document.querySelectorAll("[data-start]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      toy.scrollIntoView({ block: "center" });
      if (e.detail) ready(); else go.focus();
    });
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (x) { near[x.isIntersecting ? "add" : "delete"](x.target); });
    sticky.hidden = near.size > 0;
  });
  [toy, document.querySelector("footer")].concat([].slice.call(big)).forEach(function (x) { io.observe(x); });
})();
