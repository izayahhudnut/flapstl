"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const WORLD = {
  width: 420,
  height: 640,
  groundHeight: 92,
};

const PHYSICS = {
  gravity: 1700,
  flapImpulse: -470,
  maxFall: 650,
};

const PIPE = {
  width: 72,
  gap: 170,
  speed: 190,
  interval: 1.45,
  minY: 90,
};

const PIPE_SPRITE_CROP = {
  x: 420,
  y: 0,
  width: 360,
  height: 860,
};

const HIGH_SCORE_KEY = "flappy-high-score";

const STL_NEIGHBORHOODS = [
  "The Hill",
  "Soulard",
  "Cherokee",
  "The Grove",
  "CWE",
  "The Loop",
  "Tower Grove",
  "Lafayette Square",
  "Benton Park",
  "Shaw",
  "Dogtown",
  "Dutchtown",
  "Carondelet",
  "Marine Villa",
  "Gravois Park",
  "Fox Park",
  "McKinley Heights",
  "LaSalle Park",
  "Skinker DeBaliviere",
  "Botanical Heights",
  "Forest Park SE",
  "The Gate District",
  "Old North",
  "Columbus Square",
  "Hyde Park",
  "Compton Heights",
  "Southampton",
  "Princeton Heights",
  "Clifton Heights",
  "Lindenwood Park",
  "Holly Hills",
  "Marquette-Cherokee",
  "Patch",
  "Tower Grove East",
  "Tower Grove South",
  "Tiffany",
  "Kosciusko",
  "Bevo Mill",
  "St. Louis Hills",
  "Ellendale",
];

function createBird() {
  return {
    x: 120,
    y: WORLD.height / 2,
    radius: 19,
    velocityY: 0,
    rotation: 0,
  };
}

function createAudioContext() {
  return new (window.AudioContext || window.webkitAudioContext)();
}

function playWingSound(audioCtx) {
  if (!audioCtx) return;
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  oscillator.frequency.value = 200;
  oscillator.type = 'sine';

  gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

  oscillator.start(audioCtx.currentTime);
  oscillator.stop(audioCtx.currentTime + 0.1);
}

function playPointSound(audioCtx) {
  if (!audioCtx) return;
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  oscillator.frequency.value = 800;
  oscillator.type = 'square';

  gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);

  oscillator.start(audioCtx.currentTime);
  oscillator.stop(audioCtx.currentTime + 0.15);
}

function playHitSound(audioCtx) {
  if (!audioCtx) return;
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  oscillator.frequency.value = 100;
  oscillator.type = 'sawtooth';

  gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);

  oscillator.start(audioCtx.currentTime);
  oscillator.stop(audioCtx.currentTime + 0.2);
}

function playDieSound(audioCtx) {
  if (!audioCtx) return;
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  oscillator.frequency.setValueAtTime(400, audioCtx.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.4);
  oscillator.type = 'sine';

  gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);

  oscillator.start(audioCtx.currentTime);
  oscillator.stop(audioCtx.currentTime + 0.4);
}

function isCircleRectCollision(circleX, circleY, radius, rectX, rectY, rectW, rectH) {
  const nearestX = Math.max(rectX, Math.min(circleX, rectX + rectW));
  const nearestY = Math.max(rectY, Math.min(circleY, rectY + rectH));
  const dx = circleX - nearestX;
  const dy = circleY - nearestY;

  return dx * dx + dy * dy < radius * radius;
}

export default function FlappyGame() {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);

  const birdRef = useRef(createBird());
  const pipesRef = useRef([]);
  const spawnTimerRef = useRef(0);
  const groundOffsetRef = useRef(0);
  const backgroundOffsetRef = useRef(0);
  const spritesRef = useRef({
    background: null,
    background2: null,
    bird: null,
    pipe: null,
    fleur: null,
    cara: null,
    kitch: null,
  });

  const audioCtxRef = useRef(null);

  const [gameState, setGameState] = useState("ready");
  const gameStateRef = useRef("ready");

  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);

  const [highScore, setHighScore] = useState(0);
  const highScoreRef = useRef(0);

  const [finalScore, setFinalScore] = useState(0);
  const [showHighScorePopup, setShowHighScorePopup] = useState(false);

  const meteorsRef = useRef([]);

  const setMode = useCallback((nextMode) => {
    gameStateRef.current = nextMode;
    setGameState(nextMode);
  }, []);

  const resetRound = useCallback(() => {
    scoreRef.current = 0;
    setScore(0);

    spawnTimerRef.current = 0;
    pipesRef.current = [];
    groundOffsetRef.current = 0;
    backgroundOffsetRef.current = 0;
    meteorsRef.current = [];

    birdRef.current = createBird();
  }, []);

  const startGame = useCallback(
    (flapOnStart = true) => {
      resetRound();
      setMode("running");

      if (flapOnStart) {
        birdRef.current.velocityY = PHYSICS.flapImpulse;
      }
    },
    [resetRound, setMode],
  );

  const showGameOver = useCallback(() => {
    playHitSound(audioCtxRef.current);
    setTimeout(() => playDieSound(audioCtxRef.current), 100);

    setMode("gameover");
    setFinalScore(scoreRef.current);

    if (scoreRef.current > highScoreRef.current) {
      highScoreRef.current = scoreRef.current;
      setHighScore(scoreRef.current);
      window.localStorage.setItem(HIGH_SCORE_KEY, String(scoreRef.current));
      setShowHighScorePopup(true);
      setTimeout(() => setShowHighScorePopup(false), 4000);
    }
  }, [setMode]);

  const flap = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = createAudioContext();
    }

    const mode = gameStateRef.current;

    if (mode === "ready" || mode === "gameover") {
      startGame(true);
      playWingSound(audioCtxRef.current);
      return;
    }

    if (mode === "running") {
      birdRef.current.velocityY = PHYSICS.flapImpulse;
      playWingSound(audioCtxRef.current);
    }
  }, [startGame]);

  const createPipe = useCallback(() => {
    const playableHeight = WORLD.height - WORLD.groundHeight;
    const maxTopHeight = playableHeight - PIPE.minY - PIPE.gap;
    const range = Math.max(40, maxTopHeight - PIPE.minY);
    const topHeight = PIPE.minY + Math.random() * range;

    const randomNeighborhood = STL_NEIGHBORHOODS[Math.floor(Math.random() * STL_NEIGHBORHOODS.length)];

    pipesRef.current.push({
      x: WORLD.width + PIPE.width,
      topHeight,
      counted: false,
      neighborhood: randomNeighborhood,
    });
  }, []);

  useEffect(() => {
    const loadImage = (src) =>
      new Promise((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = src;
      });

    let active = true;

    Promise.all([
      loadImage("/background.svg"),
      loadImage("/background2.svg"),
      loadImage("/bird.svg"),
      loadImage("/pipe.png"),
      loadImage("/fleur.png"),
      loadImage("/cara.png"),
      loadImage("/kitch.png")
    ]).then(
      ([background, background2, bird, pipe, fleur, cara, kitch]) => {
        if (!active) {
          return;
        }

        console.log("Loaded background:", background);
        console.log("Loaded background2:", background2);

        spritesRef.current = {
          background,
          background2,
          bird,
          pipe,
          fleur,
          cara,
          kitch,
        };
      },
    );

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const stored = Number(window.localStorage.getItem(HIGH_SCORE_KEY) || 0);
    if (Number.isFinite(stored) && stored > 0) {
      highScoreRef.current = stored;
      setHighScore(stored);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.code === "Space" || event.code === "ArrowUp") {
        event.preventDefault();
        flap();
      }

      if (event.code === "Enter" && gameStateRef.current === "gameover") {
        flap();
      }
    };

    window.addEventListener("keydown", onKeyDown, { passive: false });
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [flap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return undefined;
    }

    const drawCloud = (x, y, size) => {
      ctx.beginPath();
      ctx.ellipse(x, y, size * 0.5, size * 0.34, 0, 0, Math.PI * 2);
      ctx.ellipse(x + size * 0.35, y - size * 0.08, size * 0.38, size * 0.28, 0, 0, Math.PI * 2);
      ctx.ellipse(x - size * 0.35, y - size * 0.03, size * 0.32, size * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawHill = (x, y, width, height) => {
      ctx.beginPath();
      ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    const isKitchensMode = () => {
      const tenRange = Math.floor(scoreRef.current / 10);
      return tenRange % 2 === 1;
    };

    const drawBackground = () => {
      const kitchensActive = isKitchensMode();
      const bg1 = spritesRef.current.background;
      const bg2 = spritesRef.current.background2;
      const bg = kitchensActive ? bg2 : bg1;

      console.log("Kitchens Active:", kitchensActive, "Score:", scoreRef.current);
      console.log("Using background:", kitchensActive ? "background2" : "background");
      console.log("bg1 loaded:", !!bg1, "bg2 loaded:", !!bg2);

      if (bg) {
        const scale = 0.5;
        const scaledWidth = bg.width * scale;
        const scaledHeight = bg.height * scale;

        const offset = backgroundOffsetRef.current % scaledWidth;
        const tilesX = Math.ceil(WORLD.width / scaledWidth) + 2;
        const tilesY = Math.ceil(WORLD.height / scaledHeight) + 1;

        for (let y = 0; y < tilesY; y++) {
          for (let x = -1; x < tilesX; x++) {
            ctx.drawImage(
              bg,
              x * scaledWidth - offset,
              y * scaledHeight,
              scaledWidth,
              scaledHeight
            );
          }
        }
        return;
      }

      const skyGradient = ctx.createLinearGradient(0, 0, 0, WORLD.height);
      skyGradient.addColorStop(0, "#84d8ff");
      skyGradient.addColorStop(0.54, "#65b7ff");
      skyGradient.addColorStop(1, "#3f84d8");

      ctx.fillStyle = skyGradient;
      ctx.fillRect(0, 0, WORLD.width, WORLD.height);

      ctx.fillStyle = "rgba(255,255,255,0.38)";
      drawCloud(70, 110, 50);
      drawCloud(290, 170, 66);
      drawCloud(170, 250, 42);

      ctx.globalAlpha = 0.18;
      ctx.fillStyle = "#173f69";
      drawHill(50, WORLD.height - WORLD.groundHeight + 16, 105, 48);
      drawHill(200, WORLD.height - WORLD.groundHeight + 20, 145, 68);
      drawHill(360, WORLD.height - WORLD.groundHeight + 14, 88, 42);
      ctx.globalAlpha = 1;
    };

    const drawPipes = () => {
      const pipeSprite = spritesRef.current.pipe;
      const fleurSprite = spritesRef.current.fleur;
      const groundY = WORLD.height - WORLD.groundHeight;

      for (const pipe of pipesRef.current) {
        const x = pipe.x;
        const topHeight = pipe.topHeight;
        const bottomY = topHeight + PIPE.gap;

        if (pipeSprite) {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.drawImage(
            pipeSprite,
            PIPE_SPRITE_CROP.x,
            PIPE_SPRITE_CROP.y,
            PIPE_SPRITE_CROP.width,
            PIPE_SPRITE_CROP.height,
            x - 6,
            0,
            PIPE.width + 12,
            topHeight,
          );
          ctx.restore();

          const bottomHeight = groundY - bottomY;
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.translate(0, bottomY + bottomHeight);
          ctx.scale(1, -1);
          ctx.drawImage(
            pipeSprite,
            PIPE_SPRITE_CROP.x,
            PIPE_SPRITE_CROP.y,
            PIPE_SPRITE_CROP.width,
            PIPE_SPRITE_CROP.height,
            x - 6,
            0,
            PIPE.width + 12,
            bottomHeight,
          );
          ctx.restore();
        } else {
          const pipeGradient = ctx.createLinearGradient(x, 0, x + PIPE.width, 0);
          pipeGradient.addColorStop(0, "#4bd37b");
          pipeGradient.addColorStop(1, "#2aa65a");
          ctx.fillStyle = pipeGradient;

          ctx.fillRect(x, 0, PIPE.width, topHeight);
          ctx.fillRect(x - 6, topHeight - 18, PIPE.width + 12, 18);

          ctx.fillRect(x, bottomY, PIPE.width, groundY - bottomY);
          ctx.fillRect(x - 6, bottomY, PIPE.width + 12, 18);
        }

        ctx.save();
        ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
        ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
        ctx.lineWidth = 2;
        ctx.font = "bold 7px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const topTextY = topHeight / 2 - 8;
        ctx.strokeText(pipe.neighborhood, x + PIPE.width / 2, topTextY);
        ctx.fillText(pipe.neighborhood, x + PIPE.width / 2, topTextY);

        if (fleurSprite) {
          const fleurSize = 16;
          ctx.drawImage(
            fleurSprite,
            x + (PIPE.width - fleurSize) / 2,
            topTextY + 4,
            fleurSize,
            fleurSize
          );
        }
        ctx.restore();

        ctx.save();
        ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
        ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
        ctx.lineWidth = 2;
        ctx.font = "bold 7px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const bottomTextY = bottomY + (groundY - bottomY) / 2 - 8;
        ctx.strokeText(pipe.neighborhood, x + PIPE.width / 2, bottomTextY);
        ctx.fillText(pipe.neighborhood, x + PIPE.width / 2, bottomTextY);

        if (fleurSprite) {
          const fleurSize = 16;
          ctx.drawImage(
            fleurSprite,
            x + (PIPE.width - fleurSize) / 2,
            bottomTextY + 4,
            fleurSize,
            fleurSize
          );
        }
        ctx.restore();
      }
    };

    const drawGround = () => {
      const y = WORLD.height - WORLD.groundHeight;

      const groundGradient = ctx.createLinearGradient(0, y, 0, WORLD.height);
      groundGradient.addColorStop(0, "#b6d95f");
      groundGradient.addColorStop(1, "#789f35");

      ctx.fillStyle = groundGradient;
      ctx.fillRect(0, y, WORLD.width, WORLD.groundHeight);

      ctx.fillStyle = "#739637";
      const offset = groundOffsetRef.current;
      for (let x = -offset; x < WORLD.width + 48; x += 48) {
        ctx.fillRect(x, y + 10, 24, 6);
        ctx.fillRect(x + 24, y + 22, 24, 6);
        ctx.fillRect(x, y + 34, 24, 6);
        ctx.fillRect(x + 24, y + 46, 24, 6);
      }
    };

    const drawBird = () => {
      const bird = birdRef.current;
      const birdSprite = spritesRef.current.bird;

      ctx.save();
      ctx.translate(bird.x, bird.y);
      ctx.rotate(bird.rotation);

      if (birdSprite) {
        const drawWidth = bird.radius * 2.75;
        const drawHeight = (drawWidth * birdSprite.height) / birdSprite.width;
        const wingShift = Math.sin(performance.now() / 110) * 2;
        ctx.drawImage(birdSprite, -drawWidth / 2, -drawHeight / 2 + wingShift, drawWidth, drawHeight);
        ctx.restore();
        return;
      }

      ctx.fillStyle = "#ffe46d";
      ctx.beginPath();
      ctx.arc(0, 0, bird.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ff9f1c";
      const wingOffset = Math.sin(performance.now() / 85) * 3;
      ctx.beginPath();
      ctx.ellipse(-6, 6 + wingOffset, 10, 6.5, 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(6, -6, 5.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1f334d";
      ctx.beginPath();
      ctx.arc(8, -6, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f07a24";
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(30, 4);
      ctx.lineTo(16, 8);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    const drawReadyHint = () => {
      if (gameStateRef.current !== "ready") {
        return;
      }

      ctx.fillStyle = "rgba(8, 22, 43, 0.35)";
      ctx.fillRect(70, 280, 280, 52);

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "700 20px Trebuchet MS";
      ctx.fillText("Press Space or Tap", WORLD.width / 2, 313);
    };

    const drawMeteors = () => {
      for (const meteor of meteorsRef.current) {
        ctx.save();
        ctx.translate(meteor.x, meteor.y);
        ctx.rotate(meteor.angle);

        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, meteor.size);
        gradient.addColorStop(0, "rgba(255, 140, 0, 1)");
        gradient.addColorStop(0.4, "rgba(255, 69, 0, 0.8)");
        gradient.addColorStop(1, "rgba(139, 0, 0, 0.3)");
        ctx.fillStyle = gradient;

        ctx.beginPath();
        ctx.arc(0, 0, meteor.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 200, 0, 0.6)";
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(
            -meteor.size - i * 8,
            Math.sin(performance.now() / 100 + i) * 3,
            meteor.size * 0.5,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }

        ctx.restore();
      }
    };

    const update = (delta) => {
      if (gameStateRef.current !== "running") {
        return;
      }

      const bird = birdRef.current;
      bird.velocityY += PHYSICS.gravity * delta;
      bird.velocityY = Math.min(bird.velocityY, PHYSICS.maxFall);
      bird.y += bird.velocityY * delta;
      bird.rotation = Math.min(Math.PI / 2.4, Math.max(-0.55, bird.velocityY / 620));

      spawnTimerRef.current += delta;
      if (spawnTimerRef.current >= PIPE.interval) {
        spawnTimerRef.current = 0;
        createPipe();
      }

      for (const pipe of pipesRef.current) {
        pipe.x -= PIPE.speed * delta;

        if (!pipe.counted && pipe.x + PIPE.width < bird.x) {
          pipe.counted = true;
          scoreRef.current += 1;
          setScore(scoreRef.current);
          playPointSound(audioCtxRef.current);
        }
      }

      pipesRef.current = pipesRef.current.filter((pipe) => pipe.x + PIPE.width > -8);

      const groundY = WORLD.height - WORLD.groundHeight;
      if (bird.y + bird.radius >= groundY || bird.y - bird.radius <= 0) {
        showGameOver();
        return;
      }

      for (const pipe of pipesRef.current) {
        const topPipeCollision = isCircleRectCollision(
          bird.x,
          bird.y,
          bird.radius,
          pipe.x,
          0,
          PIPE.width,
          pipe.topHeight,
        );

        const bottomPipeY = pipe.topHeight + PIPE.gap;
        const bottomPipeCollision = isCircleRectCollision(
          bird.x,
          bird.y,
          bird.radius,
          pipe.x,
          bottomPipeY,
          PIPE.width,
          groundY - bottomPipeY,
        );

        if (topPipeCollision || bottomPipeCollision) {
          showGameOver();
          return;
        }
      }

      if (isKitchensMode()) {
        if (Math.random() < 0.05) {
          meteorsRef.current.push({
            x: Math.random() * WORLD.width,
            y: -20,
            velocityX: (Math.random() - 0.5) * 100,
            velocityY: 200 + Math.random() * 150,
            size: 8 + Math.random() * 12,
            angle: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 4,
          });
        }

        for (const meteor of meteorsRef.current) {
          meteor.x += meteor.velocityX * delta;
          meteor.y += meteor.velocityY * delta;
          meteor.angle += meteor.rotationSpeed * delta;
        }

        meteorsRef.current = meteorsRef.current.filter((meteor) => meteor.y < WORLD.height + 50);
      } else {
        meteorsRef.current = [];
      }

      groundOffsetRef.current = (groundOffsetRef.current + PIPE.speed * delta) % 48;
      backgroundOffsetRef.current += (PIPE.speed * 0.5) * delta;
    };

    const draw = () => {
      ctx.clearRect(0, 0, WORLD.width, WORLD.height);
      drawBackground();
      drawMeteors();
      drawPipes();
      drawGround();
      drawBird();
      drawReadyHint();
    };

    const loop = (time) => {
      const delta = Math.min(0.033, (time - lastTimeRef.current) / 1000);
      lastTimeRef.current = time;

      update(delta);
      draw();

      rafRef.current = window.requestAnimationFrame(loop);
    };

    lastTimeRef.current = performance.now();
    rafRef.current = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
    };
  }, [createPipe, showGameOver]);

  return (
    <section className="relative z-10 w-full max-w-[460px] text-center">
      <h1 className="mb-3 font-pixel text-base tracking-[0.05em] text-[#fff9dd] [text-shadow:0_4px_0_rgba(0,0,0,0.2)] sm:text-xl">
        Flappy Bird Saint Louis Edition
      </h1>

      <div className="relative overflow-hidden rounded-[18px] border-[3px] border-white/25 bg-gradient-to-b from-skytop via-skymid to-skybottom shadow-shell">
        <canvas
          ref={canvasRef}
          width={WORLD.width}
          height={WORLD.height}
          onPointerDown={flap}
          className="block h-auto w-full touch-manipulation"
        />

        <div className="pointer-events-none absolute left-3 right-3 top-3 flex justify-between gap-2 font-bold text-white [text-shadow:0_2px_0_rgba(0,0,0,0.25)]">
          <p className="m-0 rounded-full bg-[rgba(9,33,66,0.72)] px-3 py-2 text-sm backdrop-blur-[2px] sm:text-[0.92rem]">
            Score: <span>{score}</span>
          </p>
          <p className="m-0 rounded-full bg-[rgba(9,33,66,0.72)] px-3 py-2 text-sm backdrop-blur-[2px] sm:text-[0.92rem]">
            Best: <span>{highScore}</span>
          </p>
        </div>

        {gameState === "ready" ? (
          <div className="absolute inset-0 grid place-content-center content-center gap-3 bg-[radial-gradient(circle_at_center,rgba(7,26,52,0.3),rgba(6,14,28,0.82))] p-6 text-center">
            <h2 className="m-0 font-pixel text-base leading-relaxed text-[#fff9dd] sm:text-lg">Tap To Fly</h2>
            <p className="m-0 text-sm text-[#d2e6ff]">Space / Click / Touch</p>
            <button
              type="button"
              onClick={flap}
              className="rounded-full bg-gradient-to-b from-[#ffd166] to-[#ffb703] px-5 py-3 font-bold text-[#133053] shadow-[0_8px_16px_rgba(0,0,0,0.24)] transition hover:-translate-y-0.5 hover:brightness-105"
            >
              Start Game
            </button>
          </div>
        ) : null}

        {gameState === "gameover" ? (
          <div className="absolute inset-0 grid place-content-center content-center gap-3 bg-[radial-gradient(circle_at_center,rgba(7,26,52,0.3),rgba(6,14,28,0.82))] p-6 text-center">
            <h2 className="m-0 font-pixel text-base leading-relaxed text-[#fff9dd] sm:text-lg">Game Over</h2>
            <p className="m-0 text-sm text-[#d2e6ff]">Score: {finalScore}</p>
            <p className="m-0 text-sm text-[#d2e6ff]">Best: {highScore}</p>
            <button
              type="button"
              onClick={flap}
              className="rounded-full bg-gradient-to-b from-[#ffd166] to-[#ffb703] px-5 py-3 font-bold text-[#133053] shadow-[0_8px_16px_rgba(0,0,0,0.24)] transition hover:-translate-y-0.5 hover:brightness-105"
            >
              Play Again
            </button>
          </div>
        ) : null}

        {showHighScorePopup ? (
          <>
            <div className="pointer-events-none absolute right-3 top-3 h-32 w-32">
              {[...Array(12)].map((_, i) => {
                const angle = (i * 360) / 12;
                const tx = Math.cos((angle * Math.PI) / 180) * 80;
                const ty = Math.sin((angle * Math.PI) / 180) * 80;
                const hue = (i * 360) / 12;
                return (
                  <div
                    key={i}
                    className="absolute left-1/2 top-1/2 -ml-1 -mt-1"
                    style={{
                      animation: `firework 0.8s ease-out ${i * 0.05}s infinite`,
                    }}
                  >
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{
                        background: `hsl(${hue}, 100%, 60%)`,
                        boxShadow: `0 0 10px hsl(${hue}, 100%, 60%)`,
                        transform: `translate(${tx}px, ${ty}px)`,
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="absolute inset-0 z-50 grid place-content-center content-center gap-4 bg-[radial-gradient(circle_at_center,rgba(255,215,0,0.2),rgba(255,140,0,0.3))] p-6 text-center backdrop-blur-sm">
              <div className="animate-bounce">
                <img
                  src="/cara.png"
                  alt="Cara"
                  className="mx-auto h-32 w-32 rounded-full border-4 border-yellow-400 shadow-[0_0_30px_rgba(255,215,0,0.8)]"
                />
              </div>
              <h2 className="m-0 animate-pulse font-pixel text-2xl leading-relaxed text-[#ffd700] [text-shadow:0_0_10px_rgba(255,215,0,0.8),0_4px_0_rgba(0,0,0,0.3)] sm:text-3xl">
                NEW HIGH SCORE!
              </h2>
              <p className="m-0 text-xl font-bold text-[#fff9dd]">{highScore}</p>
              <p className="m-0 text-sm italic text-[#ffe9a0]">Cara Spencer acknowledges your feats</p>
            </div>
          </>
        ) : null}

        {score >= 10 && Math.floor(score / 10) % 2 === 1 ? (
          <div className="pointer-events-none absolute right-3 top-3 flex flex-col items-center gap-2">
            <img
              src="/kitch.png"
              alt="Kitchens Mode"
              className="h-24 w-24 animate-[fierce-bounce_0.4s_ease-in-out_infinite] rounded-lg border-4 border-orange-500 shadow-[0_0_30px_rgba(255,69,0,0.8)]"
            />
            <h3 className="m-0 animate-[pulse-size_0.8s_ease-in-out_infinite] font-pixel text-xl font-bold text-orange-500 [text-shadow:0_0_15px_rgba(255,69,0,1),0_4px_0_rgba(0,0,0,0.5)]">
              KITCHENS MODE
            </h3>
          </div>
        ) : null}
      </div>

      <p className="mt-3 text-sm tracking-[0.02em] text-[#e3efff] sm:text-base">Avoid pipes. Keep flapping.</p>
    </section>
  );
}
