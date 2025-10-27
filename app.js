const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

const spawnEl = document.getElementById("spawn");
const failEl = document.getElementById("fail");

const queuedEl = document.getElementById("queued");
const inflightEl = document.getElementById("inflight");
const doneEl = document.getElementById("done");
const failedEl = document.getElementById("failed");
const retriedEl = document.getElementById("retried");

const stages = [
  { name: "Ingest", x: 140 },
  { name: "Transform", x: 520 },
  { name: "Publish", x: 900 }
];

let running = false;
let jobs = [];
let nextId = 1;
let counters = { done: 0, failed: 0, retried: 0 };
let spawnTick = 0;

function makeJob() {
  return {
    id: nextId++,
    stage: 0,
    progress: 0,
    retries: 0,
    state: "active",
    y: 160 + (Math.random() * 360)
  };
}

function enqueueMany(n) {
  for (let i = 0; i < n; i += 1) jobs.push(makeJob());
}

function update(dt) {
  if (running) {
    spawnTick += dt;
    const rate = Number(spawnEl.value);
    if (spawnTick > 1 / rate) {
      spawnTick = 0;
      jobs.push(makeJob());
    }
  }

  const failChance = Number(failEl.value) / 100;

  jobs.forEach((job) => {
    if (job.state !== "active") return;

    job.progress += dt * (0.32 + job.stage * 0.08);

    if (job.progress >= 1) {
      if (Math.random() < failChance && job.retries < 2) {
        job.retries += 1;
        counters.retried += 1;
        job.stage = Math.max(0, job.stage - 1);
        job.progress = 0;
        return;
      }

      if (Math.random() < failChance * 0.35 && job.retries >= 2) {
        job.state = "failed";
        counters.failed += 1;
        return;
      }

      job.stage += 1;
      job.progress = 0;

      if (job.stage >= stages.length) {
        job.state = "done";
        counters.done += 1;
      }
    }
  });
}

function drawPipeline() {
  ctx.fillStyle = "#0b0f1a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  stages.forEach((s, i) => {
    const boxW = 220;
    const boxH = 120;
    const x = s.x;
    const y = 60;

    ctx.fillStyle = "#1f2a46";
    ctx.strokeStyle = "#5d73a4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e8efff";
    ctx.font = "600 24px sans-serif";
    ctx.fillText(s.name, x + 20, y + 42);

    if (i < stages.length - 1) {
      ctx.strokeStyle = "#8095c6";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + boxW, y + boxH / 2);
      ctx.lineTo(stages[i + 1].x, y + boxH / 2);
      ctx.stroke();
    }
  });
}

function drawJobs() {
  jobs.forEach((job) => {
    if (job.state === "done" || job.state === "failed") return;

    const sx = stages[job.stage].x + 30;
    const ex = stages[job.stage].x + 190;
    const x = sx + (ex - sx) * job.progress;

    ctx.fillStyle = job.retries ? "#ffd66f" : "#65d7ff";
    ctx.beginPath();
    ctx.arc(x, job.y, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d8e3ff";
    ctx.font = "12px monospace";
    ctx.fillText(`#${job.id}`, x + 12, job.y + 4);
  });
}

function draw() {
  drawPipeline();
  drawJobs();
}

function updateStats() {
  const active = jobs.filter((j) => j.state === "active").length;
  queuedEl.textContent = `Queued: ${jobs.length}`;
  inflightEl.textContent = `Inflight: ${active}`;
  doneEl.textContent = `Done: ${counters.done}`;
  failedEl.textContent = `Failed: ${counters.failed}`;
  retriedEl.textContent = `Retried: ${counters.retried}`;
}

let last = 0;
function loop(ts) {
  if (!last) last = ts;
  const dt = Math.min(0.05, (ts - last) / 1000);
  last = ts;

  update(dt);
  draw();
  updateStats();
  requestAnimationFrame(loop);
}

document.getElementById("start").addEventListener("click", () => { running = true; });
document.getElementById("pause").addEventListener("click", () => { running = false; });
document.getElementById("burst").addEventListener("click", () => { enqueueMany(20); });
document.getElementById("reset").addEventListener("click", () => {
  running = false;
  jobs = [];
  counters = { done: 0, failed: 0, retried: 0 };
});

enqueueMany(12);
requestAnimationFrame(loop);
