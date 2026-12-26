(function () {
  "use strict";
  // 영상 두 개: 보일 때만 돌고, 소리는 한 번에 하나만 난다
  var films = [];
  document.querySelectorAll(".trailer, #short").forEach(function (box) {
    var film = { v: box.querySelector("video"), b: box.querySelector(".sound") };
    films.push(film);
    film.b.addEventListener("click", function () {
      var on = film.v.muted;
      hush();
      if (on) { mute(film, false); film.v.currentTime = 0; }
      film.v.play();
    });
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) film.v.play().catch(function () {});
      else { mute(film, true); film.v.pause(); }
    }, { threshold: 0.2 }).observe(film.v);
  });
  function mute(film, on) {
    film.v.muted = on;
    film.b.textContent = on ? "🔇" : "🔊";
    film.b.setAttribute("aria-label", on ? film.b.dataset.on : film.b.dataset.off);
  }
  function hush() { films.forEach(function (f) { mute(f, true); }); }

  var toy = document.querySelector(".toy");
  if (!toy) return;
  function q(s) { return toy.querySelector(s); }
  var road = q(".toy-road"), startBox = q(".toy-start"), endBox = q(".toy-end"), clock = q(".clock"), bar = q(".toy-bar i"), counter = q(".toy-n");
  var names = ["g_sedan", "g_taxi", "g_bus", "g_ice", "g_mini", "g_sports"], ranks = toy.dataset.ranks.split("|");
  var LIMIT = 60, TIME = 20, lanes = [3, 113, 223, 333];
  var cars = [], wait, left, caught, wrong, combo, best, playing = false, counting = false, seen = false, running = false, last = 0;
  var snd = {}, go = startBox.querySelector("button"), cd = q(".toy-cd");
  ["tick", "start", "catch", "combo", "wrong", "clear"].forEach(function (n) { snd[n] = new Audio(toy.dataset.audio + n + ".mp3"); snd[n].preload = "none"; });
  function play(n) { try { snd[n].currentTime = 0; } catch (e) {} snd[n].play().catch(function () {}); }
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
    hush();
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
  [toy].concat([].slice.call(big)).forEach(function (x) { io.observe(x); });
})();
