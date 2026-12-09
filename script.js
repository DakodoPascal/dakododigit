(() => {
  "use strict";

  const DUREE = 10;              // secondes par question
  const LETTRES = ["A", "B", "C", "D"];

  const $ = (id) => document.getElementById(id);
  const screens = { start: $("screen-start"), play: $("screen-play"), over: $("screen-over") };
  const elQuestion = $("question"), elAnswers = $("answers");
  const elTime = $("time"), elBar = $("bar");
  const elScore = $("score"), elBest = $("best"), elFinal = $("final");
  const elReason = $("over-reason"), elBadge = $("over-badge");

  let score = 0, best = 0, bonne = null, fin = 0, raf = null, verrou = false;

  try { best = parseInt(localStorage.getItem("dakodo-best") || "0", 10) || 0; } catch (e) {}
  elBest.textContent = best;

  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;   // entier entre a et b inclus

  function montrer(nom) {
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle("hidden", k !== nom));
  }

  /* ---------- Génération de l'opération ---------- */
  function genererOperation() {
    const op = ["+", "−", "×", "÷"][rnd(0, 3)];
    let a = rnd(0, 9), b = rnd(0, 9);
    let res;

    if (op === "÷") {
      // diviseur 1..9, résultat entier, chiffres de 0 à 9
      let essais = 0;
      do { a = rnd(0, 9); b = rnd(1, 9); essais++; } while (a % b !== 0 && essais < 100);
      res = a / b;
    } else if (op === "+") res = a + b;
    else if (op === "−") res = a - b;
    else res = a * b;

    return { texte: `${a} ${op} ${b} = ?`, res };
  }

  /* ---------- 4 propositions ---------- */
  function genererChoix(res) {
    const set = new Set([res]);
    let garde = 0;
    while (set.size < 4 && garde++ < 200) {
      let faux;
      if (garde < 40) faux = res + rnd(-10, 10);      // proches de la bonne réponse
      else faux = rnd(-9, 90);
      if (faux !== res) set.add(faux);
    }
    const choix = [...set];
    for (let i = choix.length - 1; i > 0; i--) {      // mélange
      const j = rnd(0, i);
      [choix[i], choix[j]] = [choix[j], choix[i]];
    }
    return choix;
  }

  /* ---------- Déroulement ---------- */
  function nouvelleQuestion() {
    verrou = false;
    const { texte, res } = genererOperation();
    bonne = res;
    elQuestion.textContent = texte;

    elAnswers.innerHTML = "";
    genererChoix(res).forEach((val, i) => {
      const btn = document.createElement("button");
      btn.className = "answer";
      btn.dataset.val = val;
      btn.innerHTML = `<small>${LETTRES[i]} =</small><b>${val}</b>`;
      btn.addEventListener("click", () => repondre(val, btn));
      elAnswers.appendChild(btn);
    });

    fin = performance.now() + DUREE * 1000;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function tick() {
    const reste = Math.max(0, fin - performance.now());
    const sec = Math.ceil(reste / 1000);
    elTime.textContent = sec;
    elBar.style.width = (reste / (DUREE * 1000)) * 100 + "%";
    elBar.className = sec <= 3 ? "danger" : sec <= 6 ? "warn" : "";

    if (reste <= 0) {
      gameOver("⏱️ Temps écoulé !");
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function repondre(val, btn) {
    if (verrou) return;
    verrou = true;
    cancelAnimationFrame(raf);
    [...elAnswers.children].forEach((b) => (b.disabled = true));

    if (val === bonne) {
      btn.classList.add("right");
      score++;
      elScore.textContent = score;
      if (navigator.vibrate) navigator.vibrate(30);
      setTimeout(nouvelleQuestion, 600);
    } else {
      btn.classList.add("wrong", "shake");
      const juste = [...elAnswers.children].find((b) => Number(b.dataset.val) === bonne);
      if (juste) juste.classList.add("right");
      if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
      setTimeout(() => gameOver("no ❌"), 1100);
    }
  }

  function gameOver(raison) {
    cancelAnimationFrame(raf);
    verrou = true;
    if (score > best) {
      best = score;
      elBest.textContent = best;
      try { localStorage.setItem("dakodo-best", String(best)); } catch (e) {}
    }
    elReason.textContent = raison;
    elFinal.textContent = score;
    montrer("over");
  }

  function demarrer() {
    score = 0;
    elScore.textContent = 0;
    montrer("play");
    nouvelleQuestion();
  }

  $("btn-start").addEventListener("click", demarrer);
  $("btn-retry").addEventListener("click", demarrer);

  /* ---------- PWA : service worker ---------- */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
})();
