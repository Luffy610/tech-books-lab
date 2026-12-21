/* ==========================================================================
   Chapter 1 Interactive Animated Diagrams
   1. 5-Stage Ingestion & Search Pipeline (with Kafka Burst Simulator)
   2. Live English Text Analyzer Conveyor & Inverted Index Builder
   3. True 3D Orbit Vector Embedding Space (Exact k-NN vs HNSW vs Hybrid)
   4. Live NASA Apache Log-to-Insight Streaming Visualizer
   ========================================================================== */
(function () {
  'use strict';
  const D = window.OSDiagrams;
  if (!D) return;

  /* ------------------------------------------------------------------------
     1. Animated 5-Stage Search Pipeline (SVG + Burst Spike Queue)
     ------------------------------------------------------------------------ */
  function initPipeline() {
    const svg = document.getElementById('ch1-pipe-svg');
    if (!svg) return;

    const detailEl = document.getElementById('pipeDetail');
    const burstBtn = document.getElementById('ch1-burst-btn');
    const pauseBtn = document.getElementById('ch1-pipe-pause');
    const bufferFill = document.getElementById('ch1-buf-fill');
    const rateHud = document.getElementById('ch1-pipe-rate');
    const queueHud = document.getElementById('ch1-pipe-queue');

    const paths = [
      document.getElementById('ch1-p1'),
      document.getElementById('ch1-p2'),
      document.getElementById('ch1-p3'),
      document.getElementById('ch1-p4')
    ];

    const packetGroup = document.getElementById('ch1-packets');
    const nodes = Array.from(svg.querySelectorAll('.dg-svg-node'));

    let burst = false;
    let paused = false;
    let queueLevel = 0.28;
    let packets = [];
    let spawnAcc = 0;

    function spawnPacket(stage, color) {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('r', burst && stage < 2 ? '5.2' : '4.4');
      c.setAttribute('fill', color || '#38bdf8');
      c.setAttribute('filter', 'url(#ch1Glow)');
      packetGroup.appendChild(c);
      packets.push({ el: c, stage, t: 0, speed: stage < 2 ? (burst ? 0.95 : 0.62) : 0.56 });
    }

    // Seed initial packets across pipeline
    for (let s = 0; s < 4; s++) {
      spawnPacket(s, s === 2 ? '#34d399' : s === 3 ? '#a5b4fc' : '#38bdf8');
    }

    nodes.forEach((n) => {
      n.addEventListener('click', () => {
        nodes.forEach(x => x.setAttribute('data-selected', '0'));
        n.setAttribute('data-selected', '1');
        if (detailEl && n.dataset.info) {
          detailEl.innerHTML = n.dataset.info;
        }
        nodes.forEach(x => {
          const ring = x.querySelector('.stage-ring');
          if (ring) {
            ring.setAttribute('stroke', x === n ? '#38bdf8' : 'rgba(129,140,248,0.42)');
            ring.setAttribute('stroke-width', x === n ? '2.6' : '1.4');
          }
        });
      });
    });

    if (burstBtn) {
      burstBtn.addEventListener('click', () => {
        burst = !burst;
        burstBtn.classList.toggle('is-active', burst);
        burstBtn.textContent = burst ? 'Stop Traffic Burst' : 'Simulate Burst Spike';
      });
    }

    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        paused = !paused;
        pauseBtn.textContent = paused ? 'Resume' : 'Pause';
        pauseBtn.classList.toggle('is-active', paused);
      });
    }

    D.mountLoop(svg, (_elapsed, dt) => {
      if (!paused) {
        const safeDt = dt || 0.016;
        spawnAcc += safeDt;
        const interval = burst ? 0.24 : 0.85;
        if (spawnAcc >= interval) {
          spawnAcc = 0;
          spawnPacket(0, burst ? '#fbbf24' : '#38bdf8');
        }

        const targetQ = burst ? 0.88 : 0.28;
        queueLevel = D.lerp(queueLevel, targetQ, safeDt * 1.6);

        for (let i = packets.length - 1; i >= 0; i--) {
          const p = packets[i];
          const spd = p.stage < 2 ? (burst ? 1.05 : 0.65) : 0.62;
          p.t += safeDt * spd;
          if (p.t >= 1) {
            if (p.stage < 3) {
              p.stage += 1;
              p.t = 0;
              if (p.stage === 2) p.el.setAttribute('fill', '#34d399');
              if (p.stage === 3) p.el.setAttribute('fill', '#a5b4fc');
            } else {
              p.el.remove();
              packets.splice(i, 1);
              continue;
            }
          }
          D.placePacketOnPath(p.el, paths[p.stage], p.t);
        }
      }

      if (bufferFill) {
        const maxH = 38;
        const h = Math.round(maxH * queueLevel);
        bufferFill.setAttribute('height', String(h));
        bufferFill.setAttribute('y', String(118 - h));
        bufferFill.setAttribute('fill', queueLevel > 0.65 ? '#fbbf24' : '#34d399');
      }
      if (rateHud) rateHud.textContent = burst ? '8,400 docs/s' : '1,200 docs/s';
      if (queueHud) queueHud.textContent = `${Math.round(queueLevel * 100)}% buffered`;
    });
  }

  /* ------------------------------------------------------------------------
     2. Live English Text Analyzer Conveyor & Inverted Index Builder
     ------------------------------------------------------------------------ */
  function initAnalyzer() {
    const root = document.getElementById('ch1-analyzer');
    if (!root) return;

    const input = document.getElementById('ch1-az-input');
    const runBtn = document.getElementById('ch1-az-run');
    const colTok = document.getElementById('ch1-az-tok');
    const colStop = document.getElementById('ch1-az-stop');
    const colStem = document.getElementById('ch1-az-stem');
    const postBody = document.getElementById('ch1-az-post');
    const stageCols = Array.from(root.querySelectorAll('.dg-stage-col'));
    const presets = Array.from(root.querySelectorAll('[data-az-preset]'));

    const STOP_WORDS = new Set([
      'a','an','and','are','as','at','be','but','by','for','if','in','into',
      'is','it','no','not','of','on','or','such','that','the','their','then',
      'there','these','they','this','to','was','will','with'
    ]);

    function simpleStem(word) {
      // Exact showcase matches for book's example + reasonable English stemmer
      const map = {
        jumped: 'jump', jumping: 'jump', jumps: 'jump',
        lazy: 'lazi', running: 'run', runner: 'runner', runners: 'runner',
        foxes: 'fox', dresses: 'dress', floral: 'floral',
        searching: 'search', searches: 'search', searched: 'search',
        products: 'product', stories: 'stori', movies: 'movi',
        families: 'famili', shoes: 'shoe', bags: 'bag', jackets: 'jacket'
      };
      if (map[word]) return map[word];
      if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3);
      if (word.length > 4 && word.endsWith('ed')) return word.slice(0, -2);
      if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'i';
      if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
      return word;
    }

    const corpusDocs = [
      { id: 'doc_1', tokens: ['quick', 'brown', 'fox', 'jump', 'over', 'lazi', 'dog'] },
      { id: 'doc_2', tokens: ['blue', 'cocktail', 'dress', 'lace', 'summer'] },
      { id: 'doc_3', tokens: ['run', 'shoe', 'marathon', 'runner', 'comfort'] },
      { id: 'doc_4', tokens: ['fox', 'jump', 'forest', 'quick'] }
    ];

    let animTimers = [];
    function clearTimers() {
      animTimers.forEach(clearTimeout);
      animTimers = [];
    }

    function runAnalysis(text) {
      clearTimers();
      colTok.innerHTML = '';
      colStop.innerHTML = '';
      colStem.innerHTML = '';
      postBody.innerHTML = '';
      stageCols.forEach(c => c.classList.remove('is-active'));

      const raw = (text || '').trim();
      const tokens = raw.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
      if (!tokens.length) return;

      // Compute all 4 stages synchronously so timeouts always have full data
      const kept = tokens.filter(t => !STOP_WORDS.has(t));
      const stems = kept.map(simpleStem);
      const indexMap = new Map();
      Array.from(new Set(stems)).forEach(term => {
        const docs = ['new_doc'];
        corpusDocs.forEach(d => { if (d.tokens.includes(term)) docs.push(d.id); });
        indexMap.set(term, docs);
      });

      // Stage 1: Tokenizer
      stageCols[0].classList.add('is-active');
      tokens.forEach((t, i) => {
        animTimers.push(setTimeout(() => {
          const el = document.createElement('span');
          el.className = 'dg-tok';
          el.textContent = t;
          colTok.appendChild(el);
        }, i * 65));
      });

      // Stage 2: Stop-word Filter
      const t2 = tokens.length * 65 + 180;
      animTimers.push(setTimeout(() => {
        stageCols[0].classList.remove('is-active');
        stageCols[1].classList.add('is-active');
        tokens.forEach((t, i) => {
          const isStop = STOP_WORDS.has(t);
          animTimers.push(setTimeout(() => {
            const el = document.createElement('span');
            el.className = isStop ? 'dg-tok is-stop' : 'dg-tok';
            el.textContent = isStop ? `${t} ×` : t;
            colStop.appendChild(el);
          }, i * 55));
        });
      }, t2));

      // Stage 3: Stemmer
      const t3 = t2 + tokens.length * 55 + 200;
      animTimers.push(setTimeout(() => {
        stageCols[1].classList.remove('is-active');
        stageCols[2].classList.add('is-active');
        stems.forEach((s, i) => {
          animTimers.push(setTimeout(() => {
            const el = document.createElement('span');
            el.className = 'dg-tok is-stemmed';
            el.textContent = kept[i] !== s ? `${kept[i]} → ${s}` : s;
            colStem.appendChild(el);
          }, i * 65));
        });
      }, t3));

      // Stage 4: Inverted Index Posting List
      const t4 = t3 + stems.length * 65 + 200;
      animTimers.push(setTimeout(() => {
        stageCols[2].classList.remove('is-active');
        stageCols[3].classList.add('is-active');
        Array.from(indexMap.entries()).slice(0, 7).forEach(([term, docs], i) => {
          animTimers.push(setTimeout(() => {
            const tr = document.createElement('tr');
            tr.className = docs.length > 1 ? 'dg-posting-row is-hit' : 'dg-posting-row';
            tr.innerHTML = `<td><strong>${term}</strong></td><td>[${docs.join(', ')}]</td>`;
            postBody.appendChild(tr);
          }, i * 55));
        });
      }, t4));
    }

    presets.forEach(btn => {
      btn.addEventListener('click', () => {
        input.value = btn.dataset.azPreset;
        presets.forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        runAnalysis(input.value);
      });
    });

    if (runBtn) {
      runBtn.addEventListener('click', () => runAnalysis(input.value));
    }
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') runAnalysis(input.value);
      });
    }

    runAnalysis(input ? input.value : 'the quick brown fox jumped over the lazy dog');
  }

  /* ------------------------------------------------------------------------
     3. True 3D Orbit Vector Embedding Space & HNSW Graph Visualizer
     ------------------------------------------------------------------------ */
  function initVector3D() {
    const canvas = document.getElementById('ch1-vec-canvas');
    if (!canvas) return;

    const modeBtns = Array.from(document.querySelectorAll('[data-vec-mode]'));
    const queryBtns = Array.from(document.querySelectorAll('[data-vec-query]'));
    const resetBtn = document.getElementById('ch1-vec-reset');
    const captionEl = document.getElementById('ch1-vec-caption');
    const hudMode = document.getElementById('ch1-vec-hud-mode');
    const hudVisited = document.getElementById('ch1-vec-hud-visited');
    const hudLatency = document.getElementById('ch1-vec-hud-lat');
    const barsEl = document.getElementById('ch1-vec-bars');

    const points = [
      // Animals cluster
      { id: 'dog', label: 'dog', pos: [-106, 20, -48], col: '#38bdf8', group: 'Animals' },
      { id: 'puppy', label: 'puppy', pos: [-72, 46, -24], col: '#38bdf8', group: 'Animals' },
      { id: 'kitten', label: 'kitten', pos: [-122, -4, -12], col: '#38bdf8', group: 'Animals' },
      { id: 'wolf', label: 'wolf', pos: [-136, 40, -78], col: '#38bdf8', group: 'Animals' },
      // Fashion cluster
      { id: 'dress', label: 'cocktail dress', pos: [74, 52, -16], col: '#34d399', group: 'Fashion' },
      { id: 'gown', label: 'party gown', pos: [122, 30, -46], col: '#34d399', group: 'Fashion' },
      { id: 'evening', label: 'evening wear', pos: [62, 12, -62], col: '#34d399', group: 'Fashion' },
      { id: 'scarf', label: 'silk scarf', pos: [134, 62, 22], col: '#34d399', group: 'Fashion' },
      // Architecture cluster
      { id: 'tower', label: 'skyscraper', pos: [-26, -42, 86], col: '#818cf8', group: 'Buildings' },
      { id: 'bridge', label: 'bridge', pos: [28, -56, 102], col: '#818cf8', group: 'Buildings' },
      { id: 'arch', label: 'cathedral', pos: [-72, -26, 62], col: '#818cf8', group: 'Buildings' },
      // Exact SKU outlier
      { id: 'sku', label: 'Eastman 10733LF', pos: [104, -52, 88], col: '#fbbf24', group: 'Exact SKU' }
    ];

    const queries = {
      puppy: {
        label: 'Q: "loyal young canine"',
        pos: [-86, 30, -39],
        neighbors: ['puppy', 'dog', 'kitten', 'wolf'],
        bm25: 38, semantic: 91, hybrid: 94,
        note: 'Dense embeddings place <strong>"loyal young canine"</strong> right beside <code>puppy</code> &amp; <code>dog</code> even with zero overlapping keywords.'
      },
      gown: {
        label: 'Q: "blue evening gown"',
        pos: [86, 30, -32],
        neighbors: ['gown', 'dress', 'evening', 'scarf'],
        bm25: 52, semantic: 88, hybrid: 95,
        note: 'Semantic k-NN captures style intent (<code>party gown</code>, <code>cocktail dress</code>); Hybrid adds exact color/attribute precision.'
      },
      sku: {
        label: 'Q: "Eastman 10733LF"',
        pos: [64, -34, 62],
        neighbors: ['sku', 'bridge', 'tower', 'evening'],
        bm25: 99, semantic: 34, hybrid: 97,
        note: '<strong>Why Hybrid wins:</strong> Exact part number <code>Eastman 10733LF</code> has weak semantic context (34%), but BM25 locks on with 99% exact token match!'
      }
    };

    const hnswEdges = [
      ['dog', 'puppy'], ['dog', 'kitten'], ['dog', 'wolf'], ['puppy', 'kitten'],
      ['dress', 'gown'], ['dress', 'evening'], ['gown', 'scarf'], ['gown', 'evening'],
      ['tower', 'bridge'], ['tower', 'arch'], ['bridge', 'sku'],
      ['dog', 'dress'], ['dress', 'tower'], ['evening', 'arch']
    ];

    let mode = 'hnsw'; // 'exact' | 'hnsw' | 'hybrid'
    let activeQ = 'puppy';
    let selectedPt = null;
    const byId = Object.fromEntries(points.map(p => [p.id, p]));

    function updateBars() {
      const q = queries[activeQ];
      const rows = [
        { name: 'BM25 Lexical Score', val: q.bm25, col: 'linear-gradient(90deg,#38bdf8,#0284c7)' },
        { name: 'Semantic Dense k-NN', val: q.semantic, col: 'linear-gradient(90deg,#818cf8,#6366f1)' },
        { name: 'Hybrid Normalized (BM25 + k-NN)', val: q.hybrid, col: 'linear-gradient(90deg,#34d399,#10b981)' }
      ];
      barsEl.innerHTML = rows.map(r => `
        <div class="dg-bar-card">
          <div class="dg-bar-label"><span>${r.name}</span><strong>${r.val}%</strong></div>
          <div class="dg-bar-track"><div class="dg-bar-fill" style="width:${r.val}%;background:${r.col};"></div></div>
        </div>
      `).join('');

      if (mode === 'exact') {
        hudMode.textContent = 'Exact k-NN';
        hudVisited.textContent = '12 / 12 vectors';
        hudLatency.textContent = '~180 ms (O(N))';
        captionEl.innerHTML = `<strong>Exact k-NN Scan:</strong> Compares query vector against <em>every single vector</em> for 100% recall, at high latency on million-scale catalogs. ${q.note}`;
      } else if (mode === 'hnsw') {
        hudMode.textContent = 'ANN · HNSW';
        hudVisited.textContent = '4 / 12 hops';
        hudLatency.textContent = '~4 ms (O(log N))';
        captionEl.innerHTML = `<strong>HNSW Multi-Layer Graph:</strong> Starts on sparse Layer 2 and greedily hops down to dense Layer 0 in milliseconds. ${q.note}`;
      } else {
        hudMode.textContent = 'Hybrid BM25+k-NN';
        hudVisited.textContent = 'Parallel Fuse';
        hudLatency.textContent = '~9 ms (+14–17%)';
        captionEl.innerHTML = `<strong>Hybrid Search Fusion:</strong> Merges BM25 exact token matches with dense vector neighbors for <strong>14–17% higher benchmark accuracy</strong>. ${q.note}`;
      }
    }

    const scene = D.createScene3D(canvas, {
      yaw: -0.45,
      pitch: 0.36,
      camDist: 500,
      fov: 680,
      autoRotate: 0.14,
      onClickHit: (hit) => {
        selectedPt = hit.id;
        const pt = byId[hit.id];
        if (pt && captionEl) {
          captionEl.innerHTML = `<strong>Selected Vector: <code>${pt.label}</code></strong> (${pt.group} cluster) · 3D projection of a 384/768/1536-dim transformer embedding. Drag to orbit or switch query above.`;
        }
      }
    });

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.vecMode;
      modeBtns.forEach(x => x.classList.toggle('is-active', x === b));
      updateBars();
    }));

    queryBtns.forEach(b => b.addEventListener('click', () => {
      activeQ = b.dataset.vecQuery;
      queryBtns.forEach(x => x.classList.toggle('is-active', x === b));
      updateBars();
    }));

    if (resetBtn) resetBtn.addEventListener('click', () => scene.resetCamera());

    updateBars();

    D.mountLoop(canvas, (elapsed, dt) => {
      scene.beginFrame(dt);
      const q = queries[activeQ];

      // Draw HNSW 3 translucent stacked layers when in HNSW mode
      if (mode === 'hnsw') {
        scene.drawSlab(0, -68, 0, 290, 2, 230, '#38bdf8', { alpha: 0.08, borderAlpha: 0.36, label: 'LAYER 0 · Dense Graph', depthBias: 400 });
        scene.drawSlab(0, 8, 0, 240, 2, 180, '#818cf8', { alpha: 0.06, borderAlpha: 0.3, dash: [5, 4], label: 'LAYER 1 · Express Hops', depthBias: 300 });
        scene.drawSlab(0, 74, 0, 180, 2, 130, '#34d399', { alpha: 0.06, borderAlpha: 0.34, dash: [4, 4], label: 'LAYER 2 · Sparse Entry', depthBias: 200 });

        // Animate vertical greedy descent beam
        const entry = [0, 74, 0];
        const mid = [q.pos[0] * 0.55, 8, q.pos[2] * 0.55];
        const dest = byId[q.neighbors[0]].pos;
        scene.drawLine3D(entry, mid, '#34d399', 1.8, [4, 4], 0.72);
        scene.drawLine3D(mid, dest, '#38bdf8', 2.0, null, 0.85);
        scene.drawSphere(entry[0], entry[1], entry[2], 5.5, '#34d399', { label: 'Entry', labelDy: 14 });
        scene.drawSphere(mid[0], mid[1], mid[2], 5, '#818cf8', { label: 'Hop', labelDy: 14 });
        const segT = (elapsed * 0.65) % 2;
        if (segT < 1) {
          scene.drawPacketArc(entry, mid, 12, segT, '#34d399', 4.5);
        } else {
          scene.drawPacketArc(mid, dest, 12, segT - 1, '#38bdf8', 4.5);
        }
      } else {
        scene.drawFloorGrid(160, 40, -76, 'rgba(56,189,248,0.11)');
      }

      // Draw HNSW neighbor graph edges
      hnswEdges.forEach(([a, b]) => {
        const pa = byId[a], pb = byId[b];
        const isHitEdge = q.neighbors.includes(a) && q.neighbors.includes(b);
        scene.drawLine3D(
          pa.pos, pb.pos,
          isHitEdge ? '#34d399' : '#64748b',
          isHitEdge ? 2.0 : 1.0,
          isHitEdge ? null : [3, 4],
          isHitEdge ? 0.82 : 0.25
        );
      });

      // Exact k-NN brute-force scan beam hitting ALL points sequentially
      if (mode === 'exact') {
        const activeIdx = Math.floor(elapsed * 2.2) % points.length;
        points.forEach((pt, idx) => {
          const scanning = idx === activeIdx;
          scene.drawLine3D(
            q.pos, pt.pos,
            scanning ? '#fbbf24' : '#38bdf8',
            scanning ? 2.4 : 0.9,
            scanning ? null : [3, 5],
            scanning ? 0.95 : 0.26
          );
          if (scanning) {
            scene.drawPacketArc(q.pos, pt.pos, 8, (elapsed * 2.2) % 1, '#fbbf24', 4.2);
          }
        });
      }

      // Hybrid dual arcs from query to top-2 semantic + exact SKU match
      if (mode === 'hybrid') {
        const topSem = byId[q.neighbors[0]];
        scene.drawArc3D(q.pos, topSem.pos, 22, '#818cf8', 2.2, null, 0.88);
        scene.drawPacketArc(q.pos, topSem.pos, 22, elapsed * 0.7, '#818cf8', 4.4);
        const lexTarget = activeQ === 'sku' ? byId.sku : byId[q.neighbors[1]];
        scene.drawArc3D(q.pos, lexTarget.pos, -18, '#38bdf8', 2.2, [5, 3], 0.88);
        scene.drawPacketArc(q.pos, lexTarget.pos, -18, (elapsed * 0.7 + 0.5) % 1, '#34d399', 4.4);
        scene.drawRing3D(q.pos[0], q.pos[1], q.pos[2], 24 + Math.sin(elapsed * 3) * 4, '#34d399', 1.6, 0.55);
      }

      // Query orb
      scene.drawRing3D(q.pos[0], -75, q.pos[2], 18 + Math.sin(elapsed * 2.5) * 3, '#f472b6', 1.5, 0.55, -elapsed * 18);
      scene.drawLine3D(q.pos, [q.pos[0], -75, q.pos[2]], '#f472b6', 1, [3, 3], 0.45);
      scene.drawSphere(q.pos[0], q.pos[1], q.pos[2], 10, '#f472b6', {
        glow: 22,
        pulse: Math.sin(elapsed * 3.4) * 0.1,
        label: q.label,
        labelDy: 19
      });

      // Cluster embedding orbs
      points.forEach(pt => {
        const isNeighbor = q.neighbors.slice(0, 2).includes(pt.id);
        const isSelected = selectedPt === pt.id;
        scene.drawLine3D(pt.pos, [pt.pos[0], -75, pt.pos[2]], pt.col, 0.8, [2, 4], 0.22);
        scene.drawSphere(pt.pos[0], pt.pos[1], pt.pos[2], isNeighbor ? 9.5 : 7.5, pt.col, {
          glow: isNeighbor ? 20 : 10,
          ringColor: isSelected ? '#ffffff' : (isNeighbor ? '#34d399' : null),
          hitId: pt.id,
          label: pt.label,
          labelDy: 15
        });
      });

      scene.endFrame();
    });
  }

  /* ------------------------------------------------------------------------
     4. Live NASA Apache Log-to-Insight Streaming Visualizer
     ------------------------------------------------------------------------ */
  function initLogStream() {
    const feed = document.getElementById('ch1-log-feed');
    if (!feed) return;

    const histEl = document.getElementById('ch1-log-hist');
    const toggleBtn = document.getElementById('ch1-log-toggle');
    const spikeBtn = document.getElementById('ch1-log-spike');
    const kpiTotal = document.getElementById('ch1-kpi-total');
    const kpiErr = document.getElementById('ch1-kpi-err');
    const kpiBytes = document.getElementById('ch1-kpi-bytes');

    const sampleLogs = [
      { ip: '192.168.81.55', req: 'GET /history/apollo/', status: 200, bytes: 6245, geo: 'US-FL' },
      { ip: '203.14.92.11', req: 'GET /shuttle/countdown/', status: 200, bytes: 14820, geo: 'JP-TK' },
      { ip: '10.42.8.19', req: 'GET /images/apollo11.gif', status: 200, bytes: 42100, geo: 'DE-BE' },
      { ip: '172.16.4.201', req: 'GET /missing/mission.txt', status: 404, bytes: 312, geo: 'UK-LN' },
      { ip: '198.51.100.7', req: 'GET /api/telemetry', status: 200, bytes: 8890, geo: 'US-VA' },
      { ip: '192.0.2.88', req: 'POST /auth/token', status: 500, bytes: 518, geo: 'IN-MH' }
    ];

    let buckets = [24, 38, 30, 52, 44, 60, 48, 34];
    let errFlags = [false, false, false, false, true, false, false, false];
    let total = 1420;
    let errors = 42;
    let bytesSum = 1420 * 13800;
    let playing = true;
    let errMode = false;
    let idx = 0;

    function renderHist() {
      const max = Math.max(...buckets, 10);
      histEl.innerHTML = buckets.map((v, i) => `
        <div class="dg-hist-bar ${errFlags[i] ? 'has-err' : ''}" style="height:${Math.round((v / max) * 100)}%;" title="${v} reqs"></div>
      `).join('');
    }

    function pushLog() {
      const base = errMode
        ? sampleLogs[Math.random() > 0.45 ? 5 : 3]
        : sampleLogs[idx % sampleLogs.length];
      idx++;
      total++;
      bytesSum += base.bytes;
      const isErr = base.status >= 400;
      if (isErr) errors++;

      const row = document.createElement('div');
      row.className = `dg-log-row is-${base.status}`;
      const statusCls = base.status >= 500 ? 'is-err' : base.status >= 400 ? 'is-warn' : 'is-ok';
      row.innerHTML = `
        <div style="opacity:0.78;">${base.ip} - - [01/Jul/1995:00:00:0${idx % 9}] "${base.req}" ${base.status} ${base.bytes}</div>
        <div class="dg-log-json">
          <span class="dg-chip-kv">host:${base.ip}</span>
          <span class="dg-chip-kv ${statusCls}">status:${base.status}</span>
          <span class="dg-chip-kv">bytes:${base.bytes}</span>
          <span class="dg-chip-kv">geo:${base.geo}</span>
        </div>
      `;
      feed.prepend(row);
      while (feed.children.length > 4) feed.lastElementChild.remove();

      buckets.shift();
      errFlags.shift();
      buckets.push(errMode ? 76 + Math.round(Math.random() * 24) : 28 + Math.round(Math.random() * 44));
      errFlags.push(isErr);
      renderHist();

      kpiTotal.textContent = total.toLocaleString();
      kpiErr.textContent = `${((errors / total) * 100).toFixed(1)}%`;
      kpiBytes.textContent = `${(bytesSum / total / 1024).toFixed(1)} KB`;
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        playing = !playing;
        toggleBtn.textContent = playing ? 'Pause Stream' : 'Resume Stream';
        toggleBtn.classList.toggle('is-active', !playing);
      });
    }
    if (spikeBtn) {
      spikeBtn.addEventListener('click', () => {
        errMode = !errMode;
        spikeBtn.classList.toggle('is-active', errMode);
        spikeBtn.textContent = errMode ? 'Stop 500 Spike' : 'Inject 4xx/5xx Spike';
      });
    }

    renderHist();
    pushLog();
    pushLog();
    pushLog();

    if (!D.reducedMotion) {
      let acc = 0;
      D.mountLoop(feed, (_el, dt) => {
        if (!playing) return;
        acc += dt;
        if (acc >= 1.75) {
          acc = 0;
          pushLog();
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPipeline();
    initAnalyzer();
    initVector3D();
    initLogStream();
  });
})();
