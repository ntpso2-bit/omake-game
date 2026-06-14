(() => {
  "use strict";

  const stages = [
    {
      round: "ROUND 1",
      name: "遭遇",
      image: "assets/stage_1.png",
      title: "小型スライムを突破する",
      copy: "中心に近いほど強力な一撃になります。",
      enemy: 100,
      targetWidth: 30,
      speed: 0.055,
      damage: 13
    },
    {
      round: "ROUND 2",
      name: "包囲",
      image: "assets/stage_2.png",
      title: "大型スライムの包囲を崩す",
      copy: "狙える範囲が狭くなっています。気合の使いどころです。",
      enemy: 125,
      targetWidth: 23,
      speed: 0.068,
      damage: 16
    },
    {
      round: "FINAL ROUND",
      name: "脱出",
      image: "assets/stage_3.png",
      title: "拘束を振り切り出口へ向かう",
      copy: "最後の攻防です。拘束度が100になる前に倒してください。",
      enemy: 150,
      targetWidth: 18,
      speed: 0.082,
      damage: 19
    }
  ];

  const galleryItems = [
    { id: "stage1", src: "assets/stage_1.png", label: "遭遇" },
    { id: "stage2", src: "assets/stage_2.png", label: "包囲" },
    { id: "stage3", src: "assets/stage_3.png", label: "拘束" },
    { id: "stage4", src: "assets/stage_4.png", label: "衣装損傷" },
    { id: "escape", src: "assets/ending_escape.png", label: "脱出エンド" },
    { id: "lose", src: "assets/ending_lose.png", label: "ゲームオーバー" }
  ];

  const elements = {
    titleScreen: document.querySelector("#title-screen"),
    gameScreen: document.querySelector("#game-screen"),
    endingScreen: document.querySelector("#ending-screen"),
    startButton: document.querySelector("#start-button"),
    titleGalleryButton: document.querySelector("#title-gallery-button"),
    gameGalleryButton: document.querySelector("#game-gallery-button"),
    endingGalleryButton: document.querySelector("#ending-gallery-button"),
    galleryDialog: document.querySelector("#gallery-dialog"),
    galleryCloseButton: document.querySelector("#gallery-close-button"),
    galleryGrid: document.querySelector("#gallery-grid"),
    galleryProgress: document.querySelector("#gallery-progress"),
    soundButton: document.querySelector("#sound-button"),
    quitButton: document.querySelector("#quit-button"),
    sceneImage: document.querySelector("#scene-image"),
    sceneFlash: document.querySelector("#scene-flash"),
    resultCallout: document.querySelector("#result-callout"),
    roundNumber: document.querySelector("#round-number"),
    roundName: document.querySelector("#round-name"),
    turnCounter: document.querySelector("#turn-counter"),
    hpValue: document.querySelector("#hp-value"),
    hpMeter: document.querySelector("#hp-meter"),
    bindValue: document.querySelector("#bind-value"),
    bindMeter: document.querySelector("#bind-meter"),
    enemyValue: document.querySelector("#enemy-value"),
    enemyMeter: document.querySelector("#enemy-meter"),
    missionTitle: document.querySelector("#mission-title"),
    missionCopy: document.querySelector("#mission-copy"),
    timingState: document.querySelector("#timing-state"),
    targetZone: document.querySelector("#target-zone"),
    timingMarker: document.querySelector("#timing-marker"),
    strikeButton: document.querySelector("#strike-button"),
    burstButton: document.querySelector("#burst-button"),
    burstCount: document.querySelector("#burst-count"),
    battleLog: document.querySelector("#battle-log"),
    endingImage: document.querySelector("#ending-image"),
    endingKicker: document.querySelector("#ending-kicker"),
    endingTitle: document.querySelector("#ending-title"),
    endingCopy: document.querySelector("#ending-copy"),
    scoreValue: document.querySelector("#score-value"),
    rankValue: document.querySelector("#rank-value"),
    retryButton: document.querySelector("#retry-button"),
    endingTitleButton: document.querySelector("#ending-title-button")
  };

  const state = {
    screen: "title",
    stageIndex: 0,
    hp: 100,
    bind: 0,
    enemy: 100,
    enemyMax: 100,
    turn: 1,
    score: 0,
    combo: 0,
    burst: 2,
    burstReady: false,
    marker: 0,
    markerDirection: 1,
    targetLeft: 35,
    targetWidth: 30,
    active: false,
    resolving: false,
    sound: true,
    lastFrame: 0,
    animationId: 0,
    unlocked: new Set(["stage1"])
  };

  let audioContext = null;

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem("slimeBreakGallery") || "[]");
      saved.forEach((id) => state.unlocked.add(id));
    } catch {
      state.unlocked = new Set(["stage1"]);
    }
  }

  function saveProgress() {
    localStorage.setItem("slimeBreakGallery", JSON.stringify([...state.unlocked]));
  }

  function unlock(id) {
    state.unlocked.add(id);
    saveProgress();
  }

  function showScreen(name) {
    state.screen = name;
    elements.titleScreen.classList.toggle("is-hidden", name !== "title");
    elements.gameScreen.classList.toggle("is-hidden", name !== "game");
    elements.endingScreen.classList.toggle("is-hidden", name !== "ending");
  }

  function startGame() {
    cancelAnimationFrame(state.animationId);
    Object.assign(state, {
      stageIndex: 0,
      hp: 100,
      bind: 0,
      enemy: stages[0].enemy,
      enemyMax: stages[0].enemy,
      turn: 1,
      score: 0,
      combo: 0,
      burst: 2,
      burstReady: false,
      marker: 0,
      markerDirection: 1,
      active: true,
      resolving: false,
      lastFrame: performance.now()
    });

    elements.battleLog.replaceChildren();
    addLog("洞窟の奥でスライムの群れに遭遇した。");
    elements.strikeButton.disabled = false;
    elements.burstButton.disabled = false;
    elements.burstButton.setAttribute("aria-pressed", "false");
    elements.timingState.textContent = "狙いを定める";
    elements.resultCallout.classList.add("is-hidden");
    elements.sceneFlash.className = "scene-flash";
    showScreen("game");
    applyStage(true);
    updateHud();
    state.animationId = requestAnimationFrame(animate);
    playTone(330, 0.09, "square");
  }

  function applyStage(initial = false) {
    const stage = stages[state.stageIndex];
    state.enemy = stage.enemy;
    state.enemyMax = stage.enemy;
    state.targetWidth = stage.targetWidth;
    state.marker = 0;
    state.markerDirection = 1;

    elements.roundNumber.textContent = stage.round;
    elements.roundName.textContent = stage.name;
    elements.missionTitle.textContent = stage.title;
    elements.missionCopy.textContent = stage.copy;
    elements.sceneImage.alt = `${stage.name}の場面`;
    setTargetZone();

    if (!initial) {
      changeScene(stage.image);
      addLog(`${stage.name}フェーズへ進んだ。`);
    } else {
      elements.sceneImage.src = stage.image;
    }

    unlock(`stage${state.stageIndex + 1}`);
  }

  function setTargetZone() {
    const stage = stages[state.stageIndex];
    const widthBonus = state.burstReady ? 14 : 0;
    state.targetWidth = Math.min(48, stage.targetWidth + widthBonus);
    const safeMargin = 7;
    const maxLeft = 100 - state.targetWidth - safeMargin;
    state.targetLeft = safeMargin + Math.random() * Math.max(1, maxLeft - safeMargin);
    elements.targetZone.style.left = `${state.targetLeft}%`;
    elements.targetZone.style.width = `${state.targetWidth}%`;
  }

  function animate(now) {
    if (!state.active || state.screen !== "game") {
      return;
    }

    const delta = Math.min(32, now - state.lastFrame);
    state.lastFrame = now;

    if (!state.resolving) {
      const speed = stages[state.stageIndex].speed;
      state.marker += delta * speed * state.markerDirection;

      if (state.marker >= 100) {
        state.marker = 100;
        state.markerDirection = -1;
      } else if (state.marker <= 0) {
        state.marker = 0;
        state.markerDirection = 1;
      }

      elements.timingMarker.style.left = `${state.marker}%`;
    }

    state.animationId = requestAnimationFrame(animate);
  }

  function strike() {
    if (!state.active || state.resolving || state.screen !== "game") {
      return;
    }

    state.resolving = true;
    elements.strikeButton.disabled = true;
    elements.burstButton.disabled = true;

    const zoneStart = state.targetLeft;
    const zoneEnd = state.targetLeft + state.targetWidth;
    const perfectStart = zoneStart + state.targetWidth * 0.38;
    const perfectEnd = zoneStart + state.targetWidth * 0.62;
    const hit = state.marker >= zoneStart && state.marker <= zoneEnd;
    const perfect = state.marker >= perfectStart && state.marker <= perfectEnd;

    if (hit) {
      resolveHit(perfect);
    } else {
      resolveMiss();
    }

    updateHud();

    window.setTimeout(() => {
      if (checkBattleEnd()) {
        return;
      }

      state.turn += 1;
      state.resolving = false;
      state.marker = state.markerDirection > 0 ? 0 : 100;
      state.burstReady = false;
      elements.burstButton.setAttribute("aria-pressed", "false");
      setTargetZone();
      elements.strikeButton.disabled = false;
      elements.burstButton.disabled = state.burst <= 0;
      elements.timingState.textContent = "狙いを定める";
      updateHud();
    }, 720);
  }

  function resolveHit(perfect) {
    const stage = stages[state.stageIndex];
    const burstMultiplier = state.burstReady ? 1.55 : 1;
    const qualityMultiplier = perfect ? 1.45 : 1;
    const damage = Math.round((27 + state.stageIndex * 3) * burstMultiplier * qualityMultiplier);
    const bindRelief = perfect ? 12 : 5;

    state.enemy = Math.max(0, state.enemy - damage);
    state.bind = Math.max(0, state.bind - bindRelief);
    state.combo += 1;
    state.score += damage * 18 + state.combo * 70 + (perfect ? 500 : 0);

    if (state.burstReady) {
      state.burst -= 1;
    }

    const label = perfect ? "PERFECT!" : state.burstReady ? "BURST HIT!" : "HIT!";
    showCallout(label, false);
    flashScene("success");
    elements.timingState.textContent = perfect ? "完璧な一撃" : "攻撃成功";
    addLog(`${label} スライムに${damage}ダメージ。`);
    playTone(perfect ? 740 : 560, 0.12, "square");

    if (state.enemy > 0) {
      const counterDamage = Math.max(4, stage.damage - (perfect ? 8 : 4));
      state.hp = Math.max(0, state.hp - counterDamage);
      state.bind = Math.min(100, state.bind + Math.max(4, stage.damage - 7));
    }
  }

  function resolveMiss() {
    const stage = stages[state.stageIndex];
    const damage = stage.damage + Math.floor(Math.random() * 6);
    const bindGain = 16 + state.stageIndex * 5;

    state.hp = Math.max(0, state.hp - damage);
    state.bind = Math.min(100, state.bind + bindGain);
    state.combo = 0;
    state.score = Math.max(0, state.score - 120);

    if (state.burstReady) {
      state.burst -= 1;
    }

    showCallout("MISS", true);
    flashScene("danger");
    elements.timingState.textContent = "捕まった";
    addLog(`攻撃を外した。体力-${damage}、拘束度+${bindGain}。`);
    playTone(135, 0.18, "sawtooth");

    if (state.bind >= 55 && state.stageIndex < 2) {
      changeScene("assets/stage_3.png");
      unlock("stage3");
    } else if (state.bind >= 78) {
      changeScene("assets/stage_4.png");
      unlock("stage4");
    }
  }

  function checkBattleEnd() {
    if (state.hp <= 0 || state.bind >= 100) {
      finishGame(false);
      return true;
    }

    if (state.enemy <= 0) {
      state.score += 1000 + Math.round(state.hp * 8) + Math.round((100 - state.bind) * 6);
      if (state.stageIndex >= stages.length - 1) {
        finishGame(true);
      } else {
        state.stageIndex += 1;
        state.turn += 1;
        state.burstReady = false;
        elements.burstButton.setAttribute("aria-pressed", "false");
        elements.timingState.textContent = "狙いを定める";
        applyStage();
        updateHud();
        state.resolving = false;
        elements.strikeButton.disabled = false;
        elements.burstButton.disabled = state.burst <= 0;
      }
      return true;
    }

    return false;
  }

  function finishGame(won) {
    state.active = false;
    state.resolving = false;
    cancelAnimationFrame(state.animationId);

    const rank = calculateRank(won);
    elements.scoreValue.textContent = String(state.score).padStart(4, "0");
    elements.rankValue.textContent = rank;

    if (won) {
      unlock("escape");
      elements.endingImage.src = "assets/ending_escape.png";
      elements.endingImage.alt = "ゲームから脱出して現実世界に戻った場面";
      elements.endingKicker.textContent = "MISSION COMPLETE";
      elements.endingTitle.textContent = "現実世界へ帰還";
      elements.endingCopy.textContent = "辛くもゲームからログアウトした。今回の記録はギャラリーに保存されました。";
      playVictory();
    } else {
      unlock("lose");
      elements.endingImage.src = "assets/ending_lose.png";
      elements.endingImage.alt = "スライムに敗北してゲームオーバーになった場面";
      elements.endingKicker.textContent = "MISSION FAILED";
      elements.endingTitle.textContent = "GAME OVER";
      elements.endingCopy.textContent = "拘束を振り切れなかった。タイミングを見極め、もう一度脱出を試みよう。";
      playTone(95, 0.42, "sawtooth");
    }

    window.setTimeout(() => showScreen("ending"), 420);
  }

  function calculateRank(won) {
    if (!won) return "C";
    if (state.hp >= 75 && state.bind <= 25 && state.score >= 6500) return "S";
    if (state.hp >= 50 && state.bind <= 55) return "A";
    return "B";
  }

  function toggleBurst() {
    if (!state.active || state.resolving || state.burst <= 0) {
      return;
    }

    state.burstReady = !state.burstReady;
    elements.burstButton.setAttribute("aria-pressed", String(state.burstReady));
    elements.timingState.textContent = state.burstReady ? "気合を集中" : "狙いを定める";
    setTargetZone();
    playTone(state.burstReady ? 420 : 280, 0.06, "sine");
  }

  function updateHud() {
    elements.hpValue.textContent = Math.round(state.hp);
    elements.bindValue.textContent = Math.round(state.bind);
    elements.enemyValue.textContent = Math.round(state.enemy);
    elements.hpMeter.style.width = `${state.hp}%`;
    elements.bindMeter.style.width = `${state.bind}%`;
    elements.enemyMeter.style.width = `${(state.enemy / state.enemyMax) * 100}%`;
    elements.turnCounter.textContent = `TURN ${state.turn}`;
    elements.burstCount.textContent = state.burst;
    elements.burstButton.disabled = state.burst <= 0 || state.resolving;
  }

  function addLog(message) {
    const item = document.createElement("li");
    item.textContent = message;
    elements.battleLog.prepend(item);
    while (elements.battleLog.children.length > 5) {
      elements.battleLog.lastElementChild.remove();
    }
  }

  function showCallout(text, miss) {
    elements.resultCallout.textContent = text;
    elements.resultCallout.classList.remove("is-hidden", "is-miss");
    if (miss) elements.resultCallout.classList.add("is-miss");
    void elements.resultCallout.offsetWidth;
    window.setTimeout(() => elements.resultCallout.classList.add("is-hidden"), 650);
  }

  function flashScene(type) {
    elements.sceneFlash.className = `scene-flash is-${type}`;
    window.setTimeout(() => {
      elements.sceneFlash.className = "scene-flash";
    }, 340);
  }

  function changeScene(src) {
    if (elements.sceneImage.getAttribute("src") === src) {
      return;
    }
    elements.sceneImage.classList.add("is-changing");
    window.setTimeout(() => {
      elements.sceneImage.src = src;
      elements.sceneImage.classList.remove("is-changing");
    }, 180);
  }

  function renderGallery() {
    elements.galleryGrid.replaceChildren();
    let unlockedCount = 0;

    galleryItems.forEach((item) => {
      const figure = document.createElement("figure");
      figure.className = "gallery-item";

      if (state.unlocked.has(item.id)) {
        unlockedCount += 1;
        const image = document.createElement("img");
        image.src = item.src;
        image.alt = item.label;
        const caption = document.createElement("figcaption");
        caption.textContent = item.label;
        figure.append(image, caption);
      } else {
        figure.classList.add("is-locked");
        figure.setAttribute("aria-label", "未解放");
        figure.textContent = "×";
      }

      elements.galleryGrid.append(figure);
    });

    elements.galleryProgress.textContent = `${unlockedCount} / ${galleryItems.length} 解放`;
  }

  function openGallery() {
    renderGallery();
    elements.galleryDialog.showModal();
  }

  function closeGallery() {
    elements.galleryDialog.close();
  }

  function returnToTitle() {
    state.active = false;
    state.resolving = false;
    cancelAnimationFrame(state.animationId);
    showScreen("title");
  }

  function toggleSound() {
    state.sound = !state.sound;
    elements.soundButton.textContent = state.sound ? "♪" : "×";
    elements.soundButton.setAttribute("aria-label", state.sound ? "効果音をオフにする" : "効果音をオンにする");
    if (state.sound) playTone(520, 0.06, "sine");
  }

  function playTone(frequency, duration, type) {
    if (!state.sound) return;
    try {
      audioContext ||= new AudioContext();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration);
    } catch {
      state.sound = false;
    }
  }

  function playVictory() {
    [440, 554, 659].forEach((frequency, index) => {
      window.setTimeout(() => playTone(frequency, 0.16, "square"), index * 115);
    });
  }

  elements.startButton.addEventListener("click", startGame);
  elements.retryButton.addEventListener("click", startGame);
  elements.strikeButton.addEventListener("click", strike);
  elements.burstButton.addEventListener("click", toggleBurst);
  elements.soundButton.addEventListener("click", toggleSound);
  elements.quitButton.addEventListener("click", returnToTitle);
  elements.endingTitleButton.addEventListener("click", returnToTitle);
  elements.titleGalleryButton.addEventListener("click", openGallery);
  elements.gameGalleryButton.addEventListener("click", openGallery);
  elements.endingGalleryButton.addEventListener("click", openGallery);
  elements.galleryCloseButton.addEventListener("click", closeGallery);
  elements.galleryDialog.addEventListener("click", (event) => {
    if (event.target === elements.galleryDialog) closeGallery();
  });

  window.addEventListener("keydown", (event) => {
    if (event.code === "Space" && state.screen === "game" && !elements.galleryDialog.open) {
      event.preventDefault();
      strike();
    } else if (event.code === "KeyB" && state.screen === "game" && !elements.galleryDialog.open) {
      toggleBurst();
    } else if (event.code === "Escape" && elements.galleryDialog.open) {
      closeGallery();
    }
  });

  loadProgress();
  renderGallery();
})();
