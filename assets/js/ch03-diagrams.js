/* ==========================================================================
   Chapter 3 Interactive Animated Diagrams
   1. True 3D Orbit Amazon OpenSearch Service Managed Domain (Fig 3.1)
   2. Animated 4-Stage AWS Integrations River (Fig 3.2)
   3. Interactive Rightsizing Calculator + Vertical vs Horizontal Scaling
   4. Animated ISM Lifecycle Conveyor: Hot → UltraWarm → Cold → Delete (Fig 3.3)
   5. True 3D Orbit Amazon OpenSearch Serverless + OCU Autoscaler (Fig 3.4)
   6. Interactive Managed vs Serverless Workload Recommender
   ========================================================================== */
(function () {
  'use strict';
  const D = window.OSDiagrams;
  if (!D) return;

  /* ------------------------------------------------------------------------
     1. True 3D Managed Cluster Domain Architecture (Figure 3.1)
     ------------------------------------------------------------------------ */
  function initManaged3D() {
    const canvas = document.getElementById('ch3-managed-canvas');
    if (!canvas) return;

    const modeBtns = Array.from(document.querySelectorAll('[data-m3-mode]'));
    const azBtns = Array.from(document.querySelectorAll('[data-m3-az]'));
    const resetBtn = document.getElementById('ch3-managed-reset');
    const captionEl = document.getElementById('ch3-managed-caption');
    const hudAz = document.getElementById('ch3-hud-az');
    const hudSla = document.getElementById('ch3-hud-sla');
    const hudLeader = document.getElementById('ch3-hud-leader');

    let azCount = 3;
    let mode = 'search'; // 'search' | 'write' | 'failover' | 'snapshot'
    let leaderIdx = 0;

    function setMeta() {
      hudAz.textContent = `${azCount}-AZ`;
      hudSla.textContent = azCount === 3 ? '99.99% SLA' : azCount === 2 ? '99.9% SLA' : 'Dev (No HA)';
      hudLeader.textContent = `CM-${leaderIdx + 1} Active`;
      const msgs = {
        search: '<strong>Search Flow:</strong> Dashboards &amp; REST APIs hit the <strong>Application Load Balancer</strong> → optional <strong>Coordinator nodes</strong> → parallel queries across <strong>Hot Data</strong> &amp; <strong>UltraWarm</strong> nodes inside your VPC.',
        write: `<strong>Cross-AZ Replication:</strong> Writes land on primary shards in AZ-1 and replicate synchronously across <strong>${azCount} Availability Zone(s)</strong> for fault tolerance and self-healing.`,
        failover: `<strong>Cluster Manager Leader Failover:</strong> Active leader switched to <strong>CM-${leaderIdx + 1}</strong>! Dedicated 3-node cluster managers maintain quorum stability and protect metadata during incidents.`,
        snapshot: '<strong>Hourly S3 Snapshots:</strong> AWS automatically captures hourly snapshots (retained for 2 weeks) and lets you push manual backups straight to your own <strong>Amazon S3</strong> bucket.'
      };
      captionEl.innerHTML = msgs[mode];
    }

    const scene = D.createScene3D(canvas, {
      yaw: -0.32,
      pitch: 0.42,
      camDist: 560,
      fov: 720,
      autoRotate: 0.06
    });

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.m3Mode;
      if (mode === 'failover') leaderIdx = (leaderIdx + 1) % 3;
      modeBtns.forEach(x => x.classList.toggle('is-active', x === b));
      setMeta();
    }));

    azBtns.forEach(b => b.addEventListener('click', () => {
      azCount = Number(b.dataset.m3Az);
      azBtns.forEach(x => x.classList.toggle('is-active', x === b));
      setMeta();
    }));

    if (resetBtn) resetBtn.addEventListener('click', () => scene.resetCamera());
    setMeta();

    D.mountLoop(canvas, (elapsed, dt) => {
      scene.beginFrame(dt);
      scene.drawFloorGrid(200, 40, -32, 'rgba(56,189,248,0.09)');

      // Outer AWS VPC Boundary
      scene.drawSlab(0, -28, 0, 350, 2, 250, '#818cf8', {
        alpha: 0.06, borderAlpha: 0.42, dash: [7, 5], label: 'AWS VPC · OpenSearch Service Domain', depthBias: 600
      });

      // AZ Lanes
      const azZ = [-72, 0, 72];
      const azColors = ['#38bdf8', '#34d399', '#a5b4fc'];
      for (let i = 0; i < azCount; i++) {
        scene.drawSlab(20, -24, azZ[i], 270, 2, 58, azColors[i], {
          alpha: 0.08, borderAlpha: 0.34, label: `AZ-${i + 1}`, labelColor: azColors[i], depthBias: 450
        });
      }

      // Left entry: ALB
      scene.drawBox(-134, 4, 0, 30, 52, 34, '#818cf8', {
        alpha: 0.9, edgeHex: '#e0e7ff', glow: true, label: 'ALB\n(TLS)', labelOffsetY: 16
      });

      // Optional Coordinator nodes
      const coords = [[-78, -32], [-78, 32]];
      coords.forEach(([x, z], i) => {
        scene.drawBox(x, -2, z, 24, 38, 24, '#a5b4fc', {
          alpha: 0.85, edgeHex: '#e0e7ff', label: i === 0 ? 'Coordinator\n(opt)' : null, labelOffsetY: 16
        });
      });

      // Hot Data Nodes across AZs
      const dataPos = [];
      for (let i = 0; i < azCount; i++) {
        const dp = [-8, 6, azZ[i]];
        dataPos.push(dp);
        scene.drawBox(dp[0], dp[1], dp[2], 32, 54, 30, '#38bdf8', {
          alpha: 0.9, edgeHex: '#e0f2fe', label: i === 0 ? 'Hot Data\n(EBS/SSD)' : `Data ${i + 1}`, labelOffsetY: 16
        });
      }

      // UltraWarm Nodes
      const warmPos = [[58, 2, -36], [58, 2, 36]];
      warmPos.forEach((wp, i) => {
        scene.drawBox(wp[0], wp[1], wp[2], 30, 44, 28, '#14b8a6', {
          alpha: 0.85, edgeHex: '#ccfbf1', label: i === 0 ? 'UltraWarm\n(S3-backed)' : null, labelOffsetY: 16
        });
      });

      // 3 Dedicated Cluster Manager Nodes (with active leader halo)
      const cmPos = [[124, 8, -72], [124, 8, 0], [124, 8, 72]];
      cmPos.forEach((cp, i) => {
        const isLeader = i === leaderIdx;
        if (isLeader) {
          scene.drawRing3D(cp[0], -20, cp[2], 24 + Math.sin(elapsed * 3) * 3, '#fbbf24', 2.2, 0.9, -elapsed * 18);
        }
        scene.drawBox(cp[0], cp[1], cp[2], 26, 48, 26, isLeader ? '#fbbf24' : '#64748b', {
          alpha: isLeader ? 0.96 : 0.72,
          edgeHex: isLeader ? '#fef3c7' : '#cbd5e1',
          glow: isLeader,
          label: isLeader ? `CM-${i + 1} ★\nLeader` : `CM-${i + 1}`,
          labelOffsetY: 16
        });
      });

      // S3 Snapshots Bucket outside VPC front-right
      scene.drawCylinder(144, -4, 148, 20, 40, '#34d399', {
        alpha: 0.92, label: 'Amazon S3\nSnapshots (Hourly)'
      });

      // Animated flows
      const t1 = (elapsed * 0.65) % 1;
      const t2 = (elapsed * 0.65 + 0.5) % 1;

      if (mode === 'search') {
        scene.drawArc3D([-134, 22, 0], [-78, 16, -32], 18, '#a5b4fc', 1.8, null, 0.75);
        scene.drawArc3D([-134, 22, 0], [-78, 16, 32], 18, '#a5b4fc', 1.8, null, 0.75);
        scene.drawPacketArc([-134, 22, 0], [-78, 16, -32], 18, t1, '#38bdf8', 4.2);
        scene.drawPacketArc([-134, 22, 0], [-78, 16, 32], 18, t2, '#38bdf8', 4.2);
        dataPos.forEach((dp, i) => {
          const from = i % 2 === 0 ? [-78, 16, -32] : [-78, 16, 32];
          scene.drawArc3D(from, [dp[0], 26, dp[2]], 18, '#38bdf8', 1.8, null, 0.65);
          scene.drawPacketArc(from, [dp[0], 26, dp[2]], 18, (elapsed * 0.7 + i * 0.25) % 1, '#34d399', 3.8);
        });
        scene.drawArc3D([-78, 16, 32], [58, 22, 36], 24, '#14b8a6', 1.5, [4, 4], 0.58);
        scene.drawPacketArc([-78, 16, 32], [58, 22, 36], 24, t1, '#2dd4bf', 3.8);
      } else if (mode === 'write') {
        scene.drawArc3D([-134, 22, 0], [dataPos[0][0], 26, dataPos[0][2]], 28, '#38bdf8', 2.2, null, 0.9);
        scene.drawPacketArc([-134, 22, 0], [dataPos[0][0], 26, dataPos[0][2]], 28, t1, '#fbbf24', 4.6);
        for (let i = 1; i < dataPos.length; i++) {
          scene.drawArc3D([dataPos[0][0], 26, dataPos[0][2]], [dataPos[i][0], 26, dataPos[i][2]], 30, '#34d399', 2.2, null, 0.9);
          scene.drawPacketArc([dataPos[0][0], 26, dataPos[0][2]], [dataPos[i][0], 26, dataPos[i][2]], 30, (elapsed * 0.65 + i * 0.3) % 1, '#34d399', 4.4);
        }
      } else if (mode === 'failover') {
        const lPos = cmPos[leaderIdx];
        cmPos.forEach((cp, i) => {
          if (i !== leaderIdx) {
            scene.drawArc3D([lPos[0], 30, lPos[2]], [cp[0], 30, cp[2]], 22, '#fbbf24', 2.0, [4, 3], 0.85);
            scene.drawPacketArc([lPos[0], 30, lPos[2]], [cp[0], 30, cp[2]], 22, t1, '#fbbf24', 4.2);
          }
        });
        dataPos.forEach(dp => {
          scene.drawArc3D([lPos[0], 30, lPos[2]], [dp[0], 26, dp[2]], 28, '#fbbf24', 1.6, [5, 4], 0.65);
        });
      } else if (mode === 'snapshot') {
        dataPos.forEach((dp, i) => {
          scene.drawArc3D([dp[0], 26, dp[2]], [144, 20, 148], 40, '#34d399', 2.0, null, 0.82);
          scene.drawPacketArc([dp[0], 26, dp[2]], [144, 20, 148], 40, (elapsed * 0.55 + i * 0.3) % 1, '#34d399', 4.3);
        });
        warmPos.forEach(wp => {
          scene.drawArc3D([wp[0], 22, wp[2]], [144, 20, 148], 26, '#14b8a6', 1.6, [4, 4], 0.72);
        });
      }

      scene.endFrame();
    });
  }

  /* ------------------------------------------------------------------------
     2. Animated 4-Stage AWS Integrations River (Figure 3.2)
     ------------------------------------------------------------------------ */
  function initIntegrations() {
    const svg = document.getElementById('ch3-int-svg');
    if (!svg) return;

    const captionEl = document.getElementById('ch3-int-caption');
    const paths = [
      document.getElementById('ch3-iw1'),
      document.getElementById('ch3-iw2'),
      document.getElementById('ch3-iw3')
    ];
    const dots = [
      { el: document.getElementById('ch3-id1'), p: 0, off: 0 },
      { el: document.getElementById('ch3-id2'), p: 0, off: 0.5 },
      { el: document.getElementById('ch3-id3'), p: 1, off: 0.2 },
      { el: document.getElementById('ch3-id4'), p: 1, off: 0.7 },
      { el: document.getElementById('ch3-id5'), p: 2, off: 0.1 },
      { el: document.getElementById('ch3-id6'), p: 2, off: 0.6 }
    ];

    const chips = Array.from(svg.querySelectorAll('.dg-svg-node'));
    chips.forEach(ch => {
      ch.addEventListener('click', () => {
        chips.forEach(x => x.classList.remove('is-dimmed'));
        const activeId = ch.dataset.group;
        chips.forEach(x => {
          if (activeId && x.dataset.group && x.dataset.group !== activeId && x.dataset.group !== 'all') {
            x.classList.add('is-dimmed');
          }
        });
        if (captionEl && ch.dataset.info) captionEl.innerHTML = ch.dataset.info;
      });
    });

    const resetChip = document.getElementById('ch3-int-reset');
    if (resetChip) {
      resetChip.addEventListener('click', () => {
        chips.forEach(x => x.classList.remove('is-dimmed'));
        if (captionEl) captionEl.innerHTML = 'Click any AWS/OSS tool above to spotlight its pipeline stage from <strong>Figure 3.2</strong>: Collection &rarr; Buffering &rarr; Transformation &rarr; Query &amp; Visualization.';
      });
    }

    D.mountLoop(svg, (elapsed) => {
      dots.forEach(d => D.placePacketOnPath(d.el, paths[d.p], elapsed * 0.46 + d.off));
    });
  }

  /* ------------------------------------------------------------------------
     3. Live Rightsizing Calculator + Vertical vs Horizontal Scaling
     ------------------------------------------------------------------------ */
  function initRightsizing() {
    const rawIn = document.getElementById('ch3-calc-raw');
    const ovIn = document.getElementById('ch3-calc-ov');
    const repIn = document.getElementById('ch3-calc-rep');
    const wlBtns = Array.from(document.querySelectorAll('[data-ch3-wl]'));
    if (!rawIn || !ovIn || !repIn) return;

    let workload = 'search'; // 'search' (30GB) | 'timeseries' (50GB)

    function update() {
      const raw = Number(rawIn.value);
      const ovPct = Number(ovIn.value);
      const rep = Number(repIn.value);

      document.getElementById('ch3-lbl-raw').textContent = `${raw} GB`;
      document.getElementById('ch3-lbl-ov').textContent = `${ovPct >= 0 ? '+' : ''}${ovPct}%`;
      document.getElementById('ch3-lbl-rep').textContent = `${rep}`;

      const unreplicated = raw * (1 + ovPct / 100);
      const withReplicas = unreplicated * (1 + rep);
      const total = withReplicas * 1.25;

      const shardTarget = workload === 'search' ? 30 : 50;
      const primaries = Math.max(1, Math.ceil(unreplicated / shardTarget));
      const activeShards = primaries * (1 + rep);
      const vcpus = Math.ceil(activeShards * 1.5);
      const minNodes = Math.max(rep + 1, Math.ceil(vcpus / 8));
      const heap = Math.min(32, Math.max(4, Math.ceil((total / minNodes) * 0.25)));

      const ovGb = Math.round(raw * ovPct / 100);
      const ovStr = ovGb >= 0 ? `+ ${ovGb} GB` : `− ${Math.abs(ovGb)} GB`;
      document.getElementById('ch3-formula-out').innerHTML =
        `(${raw} GB ${ovStr}) &times; (1 + ${rep}) &times; 1.25 = <strong>${total.toFixed(0)} GB</strong>`;
      document.getElementById('ch3-res-total').textContent = `${total.toFixed(0)} GB`;
      document.getElementById('ch3-res-shards').textContent = `${primaries}P / ${activeShards} Total`;
      document.getElementById('ch3-res-cpu').textContent = `${vcpus} vCPUs`;
      document.getElementById('ch3-res-heap').textContent = `${heap} GB / node`;
    }

    [rawIn, ovIn, repIn].forEach(el => el.addEventListener('input', update));
    wlBtns.forEach(b => b.addEventListener('click', () => {
      workload = b.dataset.ch3Wl;
      wlBtns.forEach(x => x.classList.toggle('is-active', x === b));
      update();
    }));
    update();

    // Animated Vertical vs Horizontal comparison
    const scaleBtnV = document.getElementById('ch3-scale-v');
    const scaleBtnH = document.getElementById('ch3-scale-h');
    const scaleOut = document.getElementById('ch3-scale-out');
    function showScale(type) {
      if (!scaleOut) return;
      if (scaleBtnV && scaleBtnH) {
        scaleBtnV.classList.toggle('is-active', type === 'v');
        scaleBtnH.classList.toggle('is-active', type === 'h');
      }
      if (type === 'v') {
        scaleOut.innerHTML = `
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
            <div style="flex:0 0 110px;height:78px;border-radius:12px;background:linear-gradient(155deg,rgba(251,191,36,0.28),rgba(15,23,42,0.95));border:2px solid #fbbf24;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 24px rgba(251,191,36,0.25);">
              <strong style="color:#fde68a;font-size:0.86rem;">BIG Node</strong>
              <span style="font-size:0.68rem;color:#cbd5e1;">Resize EC2 / EBS</span>
            </div>
            <div style="flex:1;min-width:220px;">
              <div class="dg-bar-label"><span>Single-Node Recovery Time (Higher Data / Node)</span><strong style="color:#fbbf24;">Slower</strong></div>
              <div class="dg-bar-track"><div class="dg-bar-fill" style="width:86%;background:linear-gradient(90deg,#fbbf24,#f97316);"></div></div>
              <p style="font-size:0.8rem;color:#cbd5e1;margin-top:6px;">Good for quick CPU/EBS boosts, but concentrating more data on one node slows recovery after failure.</p>
            </div>
          </div>`;
      } else {
        scaleOut.innerHTML = `
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;flex:0 0 auto;">
              ${[1, 2, 3, 4].map(i => `<div style="width:46px;height:66px;border-radius:9px;background:linear-gradient(155deg,rgba(52,211,153,0.26),rgba(15,23,42,0.95));border:1.5px solid #34d399;display:flex;flex-direction:column;align-items:center;justify-content:center;animation:dgTokenPop ${0.22 + i * 0.08}s ease both;"><strong style="color:#6ee7b7;font-size:0.7rem;">N${i}</strong></div>`).join('')}
            </div>
            <div style="flex:1;min-width:220px;">
              <div class="dg-bar-label"><span>Parallel Recovery Speed (Preferred!)</span><strong style="color:#34d399;">Fast</strong></div>
              <div class="dg-bar-track"><div class="dg-bar-fill" style="width:92%;background:linear-gradient(90deg,#34d399,#0284c7);"></div></div>
              <p style="font-size:0.8rem;color:#cbd5e1;margin-top:6px;">Breaks past node-local limits (storage, heap, queues, shards/node). Watch for slight inter-node scatter-gather overhead.</p>
            </div>
          </div>`;
      }
    }
    scaleBtnV && scaleBtnV.addEventListener('click', () => showScale('v'));
    scaleBtnH && scaleBtnH.addEventListener('click', () => showScale('h'));
    showScale('h');
  }

  /* ------------------------------------------------------------------------
     4. Animated ISM Lifecycle Conveyor (Figure 3.3)
     ------------------------------------------------------------------------ */
  function initISM() {
    const svg = document.getElementById('ch3-ism-svg');
    if (!svg) return;

    const btnRoll = document.getElementById('ch3-ism-roll');
    const btnPause = document.getElementById('ch3-ism-pause');
    const caption = document.getElementById('ch3-ism-caption');
    const blocksGroup = document.getElementById('ch3-ism-blocks');

    // Moving index blocks across Hot (180) -> UltraWarm (390) -> Cold (600) -> Delete (770)
    let blocks = [
      { id: 'logs-0004', x: 118, stage: 'Hot' },
      { id: 'logs-0003', x: 310, stage: 'Warm' },
      { id: 'logs-0002', x: 525, stage: 'Cold' },
      { id: 'logs-0001', x: 710, stage: 'Delete' }
    ];
    let nextNum = 5;
    let paused = false;

    function colorForX(x) {
      if (x < 285) return { fill: '#f97316', stroke: '#fed7aa', state: 'Hot (R/W)' };
      if (x < 495) return { fill: '#14b8a6', stroke: '#99f6e4', state: 'UltraWarm' };
      if (x < 685) return { fill: '#38bdf8', stroke: '#bae6fd', state: 'Cold (S3)' };
      return { fill: '#f87171', stroke: '#fecaca', state: 'Deleting' };
    }

    function drawBlocks() {
      blocksGroup.innerHTML = '';
      blocks.forEach(b => {
        const c = colorForX(b.x);
        const alpha = b.x > 700 ? Math.max(0.15, 1 - (b.x - 700) / 85) : 1;
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('transform', `translate(${b.x.toFixed(1)}, 122)`);
        g.setAttribute('opacity', alpha.toFixed(2));
        g.innerHTML = `
          <rect x="-42" y="-22" width="84" height="44" rx="9" fill="${c.fill}" fill-opacity="0.22" stroke="${c.stroke}" stroke-width="1.8" />
          <text x="0" y="-3" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="800" font-family="ui-monospace, monospace">${b.id}</text>
          <text x="0" y="12" text-anchor="middle" fill="${c.stroke}" font-size="9" font-weight="700">${c.state}</text>
        `;
        blocksGroup.appendChild(g);
      });
    }

    function triggerRollover() {
      const id = `logs-${String(nextNum++).padStart(4, '0')}`;
      blocks.unshift({ id, x: 108, stage: 'Hot' });
      blocks.forEach((b, idx) => {
        if (idx > 0) b.x = Math.min(770, b.x + 175);
      });
      blocks = blocks.filter(b => b.x < 775);
      drawBlocks();
      if (caption) {
        caption.innerHTML = `<strong>Rollover Triggered!</strong> Condition met (<code>min_size: "40gb"</code> or <code>min_index_age: "10d"</code>). Created new write index <code>${id}</code>; older indices advance toward UltraWarm &rarr; Cold S3 &rarr; Delete. <em>Tip: explicitly mark rolled-over indices read-only.</em>`;
      }
    }

    btnRoll && btnRoll.addEventListener('click', triggerRollover);
    btnPause && btnPause.addEventListener('click', () => {
      paused = !paused;
      btnPause.textContent = paused ? 'Resume' : 'Pause';
      btnPause.classList.toggle('is-active', paused);
    });

    drawBlocks();
    D.mountLoop(svg, (_el, dt) => {
      if (!paused && dt > 0) {
        blocks.forEach(b => { b.x += dt * 26; });
        if (blocks.length && blocks[0].x > 265) {
          const id = `logs-${String(nextNum++).padStart(4, '0')}`;
          blocks.unshift({ id, x: 96, stage: 'Hot' });
        }
        blocks = blocks.filter(b => b.x < 780);
        drawBlocks();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. True 3D Orbit OpenSearch Serverless Architecture (Figure 3.4)
     ------------------------------------------------------------------------ */
  function initServerless3D() {
    const canvas = document.getElementById('ch3-sl-canvas');
    if (!canvas) return;

    const modeBtns = Array.from(document.querySelectorAll('[data-sl-mode]'));
    const redBtn = document.getElementById('ch3-sl-red');
    const resetBtn = document.getElementById('ch3-sl-reset');
    const hudIdx = document.getElementById('ch3-sl-idx');
    const hudSrc = document.getElementById('ch3-sl-src');
    const hudTot = document.getElementById('ch3-sl-tot');
    const caption = document.getElementById('ch3-sl-caption');

    const scenarios = {
      idle: { idx: 2, src: 2, label: 'Idle Baseline', note: '<strong>Default Baseline:</strong> First collection deploys <strong>4 OCUs</strong> (2 Indexing + 2 Search; each = <code>1 vCPU · 6 GB RAM · 120 GB</code>). Disable redundancy for <strong>4 half-OCUs</strong> to cut dev/test cost in half!' },
      ingest: { idx: 6, src: 2, label: 'Ingest Burst', note: '<strong>Decoupled Ingest Scaling:</strong> A massive log burst hits the Indexing path—ONLY <strong>Indexing OCUs</strong> scale vertically to 6 while Search OCUs stay flat &amp; cheap!' },
      search: { idx: 2, src: 6, label: 'Search Spike', note: '<strong>Decoupled Search Scaling:</strong> Black Friday query traffic spikes—ONLY <strong>Search OCUs</strong> scale up to 6 with zero impact on indexing throughput or latency!' },
      surge: { idx: 6, src: 6, label: 'Dual Surge', note: '<strong>Dual Workload Surge:</strong> Both independent paths auto-scale to peak capacity simultaneously, persisting shards to shared <strong>Amazon S3</strong>.' }
    };

    let mode = 'idle';
    let redundant = true;
    let dispIdx = 2;
    let dispSrc = 2;

    function updateMeta() {
      const s = scenarios[mode];
      const mult = redundant ? 1 : 0.5;
      const iVal = s.idx * mult;
      const qVal = s.src * mult;
      hudIdx.textContent = `${iVal} OCU`;
      hudSrc.textContent = `${qVal} OCU`;
      hudTot.textContent = `${(iVal + qVal)} OCU (${redundant ? 'HA' : 'No-HA'})`;
      caption.innerHTML = s.note;
    }

    const scene = D.createScene3D(canvas, {
      yaw: -0.34,
      pitch: 0.32,
      camDist: 560,
      fov: 700,
      autoRotate: 0.06
    });

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.slMode;
      modeBtns.forEach(x => x.classList.toggle('is-active', x === b));
      updateMeta();
    }));

    redBtn && redBtn.addEventListener('click', () => {
      redundant = !redundant;
      redBtn.textContent = redundant ? 'Redundancy: ON (Full OCUs)' : 'Redundancy: OFF (Half-OCUs)';
      redBtn.classList.toggle('is-active', !redundant);
      updateMeta();
    });

    resetBtn && resetBtn.addEventListener('click', () => scene.resetCamera());
    updateMeta();

    D.mountLoop(canvas, (elapsed, dt) => {
      const s = scenarios[mode];
      const ease = dt > 0 ? Math.min(1, dt * 4.5) : 1;
      dispIdx = D.lerp(dispIdx, s.idx, ease);
      dispSrc = D.lerp(dispSrc, s.src, ease);

      scene.beginFrame(dt);
      scene.drawFloorGrid(190, 38, -86, 'rgba(56,189,248,0.09)');

      // Bottom shared S3 layer
      scene.drawSlab(0, -76, 0, 310, 4, 150, '#34d399', {
        alpha: 0.14, borderAlpha: 0.52, label: 'Amazon S3 · Decoupled Durable Storage', labelColor: '#6ee7b7', depthBias: 500
      });
      scene.drawCylinder(-72, -56, 0, 18, 34, '#34d399', { alpha: 0.9, label: 'Index\n(Col 1)' });
      scene.drawCylinder(0, -56, 0, 18, 34, '#10b981', { alpha: 0.9 });
      scene.drawCylinder(72, -56, 0, 18, 34, '#34d399', { alpha: 0.9, label: 'Index\n(Col 2)' });

      // Top API Gateway
      scene.drawBox(0, 96, 0, 62, 24, 34, '#818cf8', {
        alpha: 0.94, edgeHex: '#e0e7ff', glow: true, label: 'API Gateway\n(Split Read / Write)', labelOffsetY: 16
      });

      // Compute Pools Platforms (left = Indexing, right = Search)
      scene.drawSlab(-88, -12, 0, 128, 2, 118, '#f97316', {
        alpha: 0.08, borderAlpha: 0.42, label: 'INDEXING POOL', labelColor: '#fdba74', depthBias: 350
      });
      scene.drawSlab(88, -12, 0, 128, 2, 118, '#38bdf8', {
        alpha: 0.08, borderAlpha: 0.42, label: 'SEARCH POOL', labelColor: '#7dd3fc', depthBias: 350
      });

      // Coordinators
      scene.drawBox(-88, 64, 0, 42, 18, 30, '#fbbf24', { alpha: 0.92, label: 'Ingest Coord', labelOffsetY: 16 });
      scene.drawBox(88, 64, 0, 42, 18, 30, '#a5b4fc', { alpha: 0.92, label: 'Search Coord', labelOffsetY: 16 });

      // Render dynamic 3D OCU cube stacks for Indexing & Search
      const idxCount = Math.max(1, Math.round(dispIdx));
      const srcCount = Math.max(1, Math.round(dispSrc));
      const ocuColorI = redundant ? '#f97316' : '#fbbf24';
      const ocuColorS = redundant ? '#38bdf8' : '#818cf8';
      const cubeH = redundant ? 14 : 9;

      for (let i = 0; i < idxCount; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cx = col === 0 ? -108 : -68;
        const cz = col === 0 ? -16 : 16;
        const cy = -4 + row * (cubeH + 4);
        scene.drawBox(cx, cy, cz, 26, cubeH, 24, ocuColorI, {
          alpha: 0.92, edgeHex: '#ffedd5', glow: i >= 2
        });
      }
      scene.drawLabel(-88, -4 + Math.ceil(idxCount / 2) * (cubeH + 4) + 8, 0, `${idxCount * (redundant ? 1 : 0.5)} OCU`, {
        borderHex: ocuColorI, fontSize: 10
      });

      for (let i = 0; i < srcCount; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cx = col === 0 ? 68 : 108;
        const cz = col === 0 ? -16 : 16;
        const cy = -4 + row * (cubeH + 4);
        scene.drawBox(cx, cy, cz, 26, cubeH, 24, ocuColorS, {
          alpha: 0.92, edgeHex: '#e0f2fe', glow: i >= 2
        });
      }
      scene.drawLabel(88, -4 + Math.ceil(srcCount / 2) * (cubeH + 4) + 8, 0, `${srcCount * (redundant ? 1 : 0.5)} OCU`, {
        borderHex: ocuColorS, fontSize: 10
      });

      // Flowing beams
      const speedI = mode === 'ingest' || mode === 'surge' ? 1.25 : 0.45;
      const speedS = mode === 'search' || mode === 'surge' ? 1.25 : 0.45;

      scene.drawArc3D([0, 96, 0], [-88, 70, 0], 18, '#f97316', 2.1, null, 0.85);
      scene.drawArc3D([0, 96, 0], [88, 70, 0], 18, '#38bdf8', 2.1, null, 0.85);
      scene.drawPacketArc([0, 96, 0], [-88, 70, 0], 18, elapsed * speedI, '#fbbf24', 4.6);
      scene.drawPacketArc([0, 96, 0], [88, 70, 0], 18, (elapsed * speedS + 0.4) % 1, '#38bdf8', 4.6);

      // Compute -> S3 vertical persistence beams
      scene.drawLine3D([-88, -12, 0], [-72, -38, 0], '#34d399', 1.8, [4, 3], 0.72);
      scene.drawLine3D([88, -12, 0], [72, -38, 0], '#34d399', 1.8, [4, 3], 0.72);
      scene.drawPacketArc([-88, -12, 0], [-72, -38, 0], 0, elapsed * speedI, '#34d399', 4.0);
      scene.drawPacketArc([72, -38, 0], [88, -12, 0], 0, elapsed * speedS, '#7dd3fc', 4.0);

      scene.endFrame();
    });
  }

  /* ------------------------------------------------------------------------
     6. Interactive Workload Recommender (Managed vs Serverless)
     ------------------------------------------------------------------------ */
  function initRecommender() {
    const pills = Array.from(document.querySelectorAll('[data-rec-wl]'));
    const out = document.getElementById('ch3-rec-out');
    if (!pills.length || !out) return;

    const data = {
      ecommerce: {
        pick: 'Managed Clusters (OpenSearch Service Domain)',
        col: '#38bdf8',
        why: 'Steady predictable traffic benefits from dedicated EC2 resources, deep shard/index tuning, newest OpenSearch versions, and tight latency vs. cost trade-offs.'
      },
      logs: {
        pick: 'Managed Clusters + UltraWarm / Cold Storage',
        col: '#14b8a6',
        why: 'High-volume time-series logging pairs naturally with ISM rollover policies, UltraWarm S3-backed nodes, and Cold Storage tiering to slash retention costs.'
      },
      iot: {
        pick: 'Amazon OpenSearch Serverless',
        col: '#34d399',
        why: 'Intermittent, bursty, or unpredictable event-driven/IoT workloads thrive on automatic OCU scaling and pay-per-use pricing with zero cluster babysitting.'
      },
      rag: {
        pick: 'Amazon OpenSearch Serverless (Vector Collection)',
        col: '#a5b4fc',
        why: 'Seamless native integration with <strong>Amazon Bedrock Knowledge Bases</strong> for Generative AI RAG apps, auto-scaling vector search without managing shards.'
      },
      multicloud: {
        pick: 'Partner-Managed: Bonsai (Multi-Cloud) / Instaclustr / Aiven / OCI',
        col: '#fbbf24',
        why: 'If you need AWS + GCP + Azure replication (<strong>Bonsai</strong>), Kubernetes-backed ops (<strong>Instaclustr / Aiven</strong>), or OCI-native integration (<strong>Oracle Cloud</strong>), hosting partners fit best.'
      }
    };

    pills.forEach(p => p.addEventListener('click', () => {
      pills.forEach(x => x.classList.remove('is-active'));
      p.classList.add('is-active');
      const d = data[p.dataset.recWl];
      out.style.borderColor = d.col;
      out.innerHTML = `<strong style="color:${d.col};">Recommended: ${d.pick}</strong><br>${d.why}`;
    }));
  }

  document.addEventListener('DOMContentLoaded', () => {
    initManaged3D();
    initIntegrations();
    initRightsizing();
    initISM();
    initServerless3D();
    initRecommender();
  });
})();
