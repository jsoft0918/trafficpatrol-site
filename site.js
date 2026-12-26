(function () {
  "use strict";
  // 영상 소리
  var video = document.querySelector(".phone video"), sound = document.querySelector(".sound");
  if (video && sound) sound.addEventListener("click", function () {
    video.muted = !video.muted;
    sound.textContent = video.muted ? sound.dataset.on : sound.dataset.off;
    if (!video.muted) video.currentTime = 0;
    video.play();
  });

  // 맛보기 단속: 60을 넘긴 차를 탭한다
  var toy = document.querySelector(".toy");
  if (!toy) return;
  var road = toy.querySelector(".toy-road"), counter = toy.querySelector(".toy-n"), done = toy.querySelector(".toy-done");
  var names = ["g_sedan", "g_taxi", "g_bus", "g_ice", "g_mini", "g_sports"];
  var LIMIT = 60, GOAL = 5, lanes = [4, 114, 224], cars = [], wait = [0.2, 1.1, 0.6], caught = 0, combo = 0, seen = false, last = 0;
  var hit = new Audio(toy.dataset.audio + "catch.mp3");
  function rand(a, b) { return a + Math.random() * (b - a); }

  function spawn(lane) {
    var over = Math.random() < 0.45;
    var speed = Math.round(over ? rand(LIMIT + 12, 118) : rand(32, LIMIT - 5));
    var el = document.createElement("button"), left = lane === 1;
    el.type = "button";
    el.className = "car" + (left ? " flip" : "");
    el.style.top = lanes[lane] + "px";
    el.innerHTML = "<span>" + speed + '</span><img alt="" src="' + toy.dataset.img + names[Math.floor(rand(0, names.length))] + '.png">';
    var car = { el: el, lane: lane, over: over, v: (left ? -1 : 1) * (58 + speed * 0.95), x: left ? road.clientWidth + 10 : -130, hit: false };
    el.addEventListener("click", function () { tap(car); });
    el.style.transform = "translateX(" + car.x + "px)";
    road.appendChild(el);
    cars.push(car);
  }

  function pop(car, text, bad) {
    var p = document.createElement("div");
    p.className = "pop" + (bad ? " bad" : "");
    p.textContent = text;
    p.style.left = Math.max(80, Math.min(road.clientWidth - 80, car.x + 50)) + "px";
    p.style.top = lanes[car.lane] + 45 + "px";
    road.appendChild(p);
    setTimeout(function () { p.remove(); }, 950);
  }

  function tap(car) {
    if (car.hit) return;
    if (!car.over) { combo = 0; pop(car, toy.dataset.bad, true); return; }
    car.hit = true;
    car.el.classList.add("hit");
    caught++; combo++;
    counter.textContent = caught;
    pop(car, toy.dataset.good + (combo > 1 ? " " + toy.dataset.combo + " x" + combo : ""));
    hit.currentTime = 0;
    hit.play().catch(function () {});
    if (caught >= GOAL) done.hidden = false;
  }

  function frame(now) {
    if (!seen) return;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (var i = 0; i < 3; i++) {
      wait[i] -= dt;
      if (wait[i] <= 0) { spawn(i); wait[i] = rand(2, 3.4); }
    }
    cars = cars.filter(function (c) {
      // 앞차를 뚫고 지나가지 않게 속도를 맞춘다
      var v = c.v;
      cars.forEach(function (o) {
        if (o === c || o.lane !== c.lane || o.hit) return;
        var gap = (o.x - c.x) * Math.sign(c.v);
        if (gap > 0 && gap < 135 && Math.abs(o.v) < Math.abs(v)) v = o.v;
      });
      if (!c.hit) c.x += v * dt;
      c.el.style.transform = "translateX(" + c.x + "px)";
      if (c.hit) c.gone = (c.gone || 0) + dt;
      if (c.x < -140 || c.x > road.clientWidth + 20 || c.gone > 0.7) { c.el.remove(); return false; }
      return true;
    });
    requestAnimationFrame(frame);
  }

  new IntersectionObserver(function (e) {
    var on = e[0].isIntersecting;
    if (on && !seen) { seen = true; last = performance.now(); requestAnimationFrame(frame); }
    if (!on) seen = false;
  }, { threshold: 0.2 }).observe(toy);
})();
