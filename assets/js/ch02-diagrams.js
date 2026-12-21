/* ==========================================================================
   Chapter 2 Interactive Animated Diagrams
   1. True 3D Orbit Cluster Topology (5 Node Roles + Live Failover & Routing)
   2. Animated Doc-to-Shard Hash Router (synced with Primary/Replica/Node sliders)
   3. Interactive Lucene Segment Lifecycle (In-Memory → Flush → Tombstone → Merge)
   4. Network Ports & End-to-End TLS / Static vs Dynamic Settings Flow
   ========================================================================== */
(function () {
  'use strict';
  const D = window.OSDiagrams;
  if (!D) return;

  /* ------------------------------------------------------------------------
     1. True 3D Orbit OpenSearch Cluster Topology
     ------------------------------------------------------------------------ */
  function initCluster3D() {
    const canvas = document.getElementById('ch2-cluster-canvas');
    if (!canvas) return;

    const modeBtns = Array.from(document.querySelectorAll('[data-c2-mode]'));
    const resetBtn = document.getElementById('ch2-cluster-reset');
    const captionEl = document.getElementById('ch2-cluster-caption');
    const hudMode = document.getElementById('ch2-hud-mode');
    const hudPort = document.getElementById('ch2-hud-port');
    const hudHealth = document.getElementById('ch2-hud-health');

    const nodes = [
      { id: 'cm', label: 'Cluster Manager\n(state & quorum)', pos: [0, 32, -98], h: 68, col: '#fbbf24', role: 'cluster_manager' },
      { id: 'coord', label: 'Coordinating\n(route & merge)', pos: [0, 14, 102], h: 46, col: '#818cf8', role: 'coordinating_only' },
      { id: 'ingest', label: 'Ingest\n(pipelines)', pos: [-122, 18, 22], h: 52, col: '#f97316', role: 'ingest' },
      { id: 'ml', label: 'ML Node\n(train / infer)', pos: [122, 18, 22], h: 52, col: '#f472b6', role: 'ml' },
      { id: 'd1', label: 'Data Node 1\nP0 P1 · R2', pos: [-68, 26, -18], h: 62, col: '#38bdf8', role: 'data' },
      { id: 'd2', label: 'Data Node 2\nP2 · R0 R1', pos: [68, 26, -18], h: 62, col: '#34d399', role: 'data' }
    ];
    const byId = Object.fromEntries(nodes.map(n => [n.id, n]));

    let mode = 'search'; // 'search' | 'write' | 'quorum' | 'failover'

    function updateMeta() {
      const info = {
        search: ['Scatter-Gather', '9200 → 9300', 'GREEN', '<strong>Search Flow:</strong> Client hits <strong>Coordinating</strong> on <code>:9200</code> → fans out parallel queries to <strong>Data Nodes 1 &amp; 2</strong> over <code>:9300</code> → merges top hits back to the client.'],
        write: ['Index & Replicate', '9200 → 9300', 'GREEN', '<strong>Write Pipeline:</strong> Incoming JSON passes through <strong>Ingest</strong> preprocessing → routed to Primary shard on <strong>Data Node 1</strong> → replicated synchronously to Replica on <strong>Data Node 2</strong>.'],
        quorum: ['Quorum Sync', 'Port 9300', 'GREEN', '<strong>Cluster Manager State Sync:</strong> The elected <code>cluster_manager</code> broadcasts cluster state metadata, shard allocation maps, and heartbeats over internal transport port <code>9300</code>.'],
        failover: ['Node 2 Down!', 'Auto-Recover', 'YELLOW', '<strong>Node Failure Simulation:</strong> Data Node 2 drops offline. Cluster Manager detects missed heartbeats, promotes surviving replicas on Node 1, and marks missing replicas <strong>unassigned (YELLOW)</strong> until a new node joins.']
      }[mode];

      hudMode.textContent = info[0];
      hudPort.textContent = info[1];
      hudHealth.textContent = info[2];
      hudHealth.parentElement.className = `dg-metric ${info[2] === 'GREEN' ? 'is-green' : 'is-warn'}`;
      captionEl.innerHTML = info[3];
    }

    const scene = D.createScene3D(canvas, {
      yaw: -0.35,
      pitch: 0.44,
      camDist: 540,
      fov: 710,
      autoRotate: 0.08,
      onClickHit: (hit) => {
        const n = byId[hit.id];
        if (!n) return;
        captionEl.innerHTML = `<strong>Inspecting <code>${n.role}</code>:</strong> ${n.label.replace('\n', ' — ')}. Click a flow button above or drag to orbit the cluster.`;
      }
    });

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.c2Mode;
      modeBtns.forEach(x => x.classList.toggle('is-active', x === b));
      updateMeta();
    }));
    if (resetBtn) resetBtn.addEventListener('click', () => scene.resetCamera());
    updateMeta();

    D.mountLoop(canvas, (elapsed, dt) => {
      scene.beginFrame(dt);
      scene.drawFloorGrid(190, 38, -28, 'rgba(56,189,248,0.10)');

      // Cluster boundary slab
      scene.drawSlab(0, -24, -4, 320, 2, 270, mode === 'failover' ? '#fbbf24' : '#38bdf8', {
        alpha: 0.06, borderAlpha: 0.28, dash: [6, 5], label: 'CLUSTER · tech-books-lab', depthBias: 500
      });

      const node2Dead = mode === 'failover';

      // Base links
      const links = [
        ['coord', 'd1'], ['coord', 'd2'], ['ingest', 'd1'], ['ml', 'd2'],
        ['d1', 'd2'], ['cm', 'd1'], ['cm', 'd2'], ['cm', 'coord'], ['cm', 'ingest'], ['cm', 'ml']
      ];
      links.forEach(([a, b]) => {
        const deadLink = node2Dead && (a === 'd2' || b === 'd2');
        scene.drawLine3D(
          [byId[a].pos[0], 0, byId[a].pos[2]],
          [byId[b].pos[0], 0, byId[b].pos[2]],
          deadLink ? '#f87171' : '#334155',
          deadLink ? 1.2 : 1.0,
          deadLink ? [4, 6] : [3, 4],
          deadLink ? 0.35 : 0.45
        );
      });

      // Active animated traffic arcs per scenario
      const p1 = (elapsed * 0.65) % 1;
      const p2 = (elapsed * 0.65 + 0.5) % 1;

      if (mode === 'search') {
        const cTop = [0, 32, 102];
        const d1Top = [-68, 42, -18];
        const d2Top = [68, 42, -18];
        scene.drawArc3D(cTop, d1Top, 28, '#818cf8', 2.1, null, 0.8);
        scene.drawArc3D(cTop, d2Top, 28, '#818cf8', 2.1, null, 0.8);
        scene.drawPacketArc(cTop, d1Top, 28, p1, '#38bdf8', 4.5);
        scene.drawPacketArc(cTop, d2Top, 28, p1, '#34d399', 4.5);
        scene.drawPacketArc(d1Top, cTop, 10, p2, '#a5b4fc', 3.8);
        scene.drawPacketArc(d2Top, cTop, 10, p2, '#a5b4fc', 3.8);
        // ML side assist
        scene.drawArc3D(d2Top, [122, 34, 22], 18, '#f472b6', 1.5, [4, 4], 0.55);
      } else if (mode === 'write') {
        const ing = [-122, 36, 22];
        const d1 = [-68, 42, -18];
        const d2 = [68, 42, -18];
        scene.drawArc3D(ing, d1, 24, '#f97316', 2.3, null, 0.9);
        scene.drawPacketArc(ing, d1, 24, p1, '#fbbf24', 4.8);
        scene.drawArc3D(d1, d2, 34, '#34d399', 2.3, null, 0.9);
        scene.drawPacketArc(d1, d2, 34, p2, '#34d399', 4.8);
      } else if (mode === 'quorum') {
        const cmTop = [0, 56, -98];
        ['d1', 'd2', 'coord', 'ingest', 'ml'].forEach((tid, i) => {
          const dest = [byId[tid].pos[0], 30, byId[tid].pos[2]];
          scene.drawArc3D(cmTop, dest, 22, '#fbbf24', 1.7, [5, 3], 0.72);
          scene.drawPacketArc(cmTop, dest, 22, (elapsed * 0.55 + i * 0.18) % 1, '#fbbf24', 4.0);
        });
      } else if (mode === 'failover') {
        const cmTop = [0, 56, -98];
        const d1Top = [-68, 42, -18];
        scene.drawArc3D(cmTop, d1Top, 28, '#fbbf24', 2.4, null, 0.92);
        scene.drawPacketArc(cmTop, d1Top, 28, p1, '#fbbf24', 4.8);
        scene.drawRing3D(68, -20, -18, 34 + Math.sin(elapsed * 5) * 4, '#f87171', 2.2, 0.85, elapsed * 24);
      }

      // Leader halo on Cluster Manager
      scene.drawRing3D(0, -21, -98, 36 + Math.sin(elapsed * 2.4) * 3, '#fbbf24', 1.8, 0.72, -elapsed * 16);

      // Render 3D Node Towers + stacked mini shard cubes inside data nodes
      nodes.forEach(n => {
        const isDead = node2Dead && n.id === 'd2';
        const col = isDead ? '#475569' : n.col;
        const bob = (n.id === 'cm' || n.id === 'coord') ? Math.sin(elapsed * 1.8 + n.pos[0]) * 2 : 0;

        scene.drawBox(n.pos[0], n.h / 2 - 22 + bob, n.pos[2], 42, n.h, 42, col, {
          alpha: isDead ? 0.36 : 0.72,
          edgeHex: isDead ? '#f87171' : col,
          edgeAlpha: isDead ? 0.9 : 0.7,
          glow: !isDead && n.id === 'cm',
          hitId: n.id,
          label: isDead ? 'Data Node 2\n[OFFLINE]' : n.label,
          labelOffsetY: 20
        });

        // Stacked glowing shard cubes floating inside / beside Data Nodes
        if (n.id === 'd1') {
          scene.drawBox(-68, -6, -18, 22, 12, 22, '#38bdf8', { alpha: 0.95, edgeHex: '#fff' });
          scene.drawBox(-68, 10, -18, 22, 12, 22, '#38bdf8', { alpha: 0.95, edgeHex: '#fff' });
          scene.drawBox(-68, 26, -18, 22, 12, 22, node2Dead ? '#fbbf24' : '#34d399', { alpha: 0.95, edgeHex: '#fff' });
        } else if (n.id === 'd2' && !isDead) {
          scene.drawBox(68, -6, -18, 22, 12, 22, '#34d399', { alpha: 0.95, edgeHex: '#fff' });
          scene.drawBox(68, 10, -18, 22, 12, 22, '#38bdf8', { alpha: 0.95, edgeHex: '#fff' });
          scene.drawBox(68, 26, -18, 22, 12, 22, '#34d399', { alpha: 0.95, edgeHex: '#fff' });
        }
      });

      scene.endFrame();
    });
  }

  /* ------------------------------------------------------------------------
     2. Animated Document-to-Shard Hash Router (hooks onto existing sliders!)
     ------------------------------------------------------------------------ */
  function initShardRouter() {
    const btn = document.getElementById('ch2-route-doc');
    const out = document.getElementById('ch2-route-log');
    const rngP = document.getElementById('rng-p');
    const rngR = document.getElementById('rng-r');
    const rngN = document.getElementById('rng-n');
    if (!btn || !out || !rngP) return;

    const docs = ['dress-123456', 'order-88412', 'shoe-90210', 'log-2026-a9', 'review-4412', 'sku-10733LF'];
    let i = 0;

    function simpleHash(str) {
      let h = 0;
      for (let k = 0; k < str.length; k++) {
        h = (h * 31 + str.charCodeAt(k)) | 0;
      }
      return Math.abs(h);
    }

    btn.addEventListener('click', () => {
      const p = Number(rngP.value);
      const r = Number(rngR.value);
      const n = Number(rngN.value);
      const docId = docs[i % docs.length];
      i++;
      const targetShard = simpleHash(docId) % p;
      const primaryNode = targetShard % n;

      const repNodes = [];
      for (let copy = 1; copy <= r; copy++) {
        if (n > copy) repNodes.push(`Node ${((primaryNode + copy) % n) + 1}`);
      }

      // Flash destination shard badges inside #sim-grid
      document.querySelectorAll('#sim-grid .shard-pill').forEach(el => {
        el.style.transform = '';
        el.style.boxShadow = '';
        if (el.textContent === `P${targetShard}`) {
          el.style.transform = 'scale(1.22)';
          el.style.boxShadow = '0 0 18px rgba(56,189,248,0.95)';
          setTimeout(() => { el.style.transform = ''; el.style.boxShadow = ''; }, 900);
        } else if (el.textContent === `R${targetShard}`) {
          el.style.transform = 'scale(1.18)';
          el.style.boxShadow = el.classList.contains('shard-unassigned')
            ? '0 0 14px rgba(251,191,36,0.9)'
            : '0 0 18px rgba(52,211,153,0.95)';
          setTimeout(() => { el.style.transform = ''; el.style.boxShadow = ''; }, 1050);
        }
      });

      const repMsg = r === 0
        ? 'No replicas configured'
        : repNodes.length
          ? `replicated → <strong>R${targetShard}</strong> on ${repNodes.join(', ')}`
          : `<strong>R${targetShard} unassigned</strong> (need ≥ ${r + 1} nodes!)`;

      out.innerHTML = `<code>POST /fashion/_doc/${docId}</code> → <code>hash("${docId}") % ${p} = <strong>${targetShard}</strong></code> → Primary <strong>P${targetShard}</strong> on <strong>Node ${primaryNode + 1}</strong> · ${repMsg}`;
    });
  }

  /* ------------------------------------------------------------------------
     3. Interactive Lucene Segment Lifecycle Visualizer
     ------------------------------------------------------------------------ */
  function initSegments() {
    const memEl = document.getElementById('ch2-seg-mem');
    const diskEl = document.getElementById('ch2-seg-disk');
    const statusEl = document.getElementById('ch2-seg-status');
    const btnAdd = document.getElementById('ch2-seg-add');
    const btnFlush = document.getElementById('ch2-seg-flush');
    const btnUpdate = document.getElementById('ch2-seg-upd');
    const btnMerge = document.getElementById('ch2-seg-merge');
    if (!memEl || !diskEl) return;

    let nextDoc = 1;
    let nextSeg = 0;
    let memDocs = ['D1', 'D2'];
    let diskSegs = [
      { name: '_0', docs: [{ id: 'A1', dead: false }, { id: 'A2', dead: true }], merged: false },
      { name: '_1', docs: [{ id: 'B1', dead: false }, { id: 'B2', dead: false }], merged: false }
    ];

    function render(msg) {
      memEl.innerHTML = '';
      for (let i = 0; i < 8; i++) {
        const d = memDocs[i];
        const slot = document.createElement('div');
        slot.className = d ? 'dg-doc-slot is-filled' : 'dg-doc-slot';
        slot.textContent = d || 'free';
        memEl.appendChild(slot);
      }

      diskEl.innerHTML = '';
      diskSegs.forEach(seg => {
        const slab = document.createElement('div');
        slab.className = `dg-seg-slab ${seg.merged ? 'is-merged' : ''}`;
        const live = seg.docs.filter(x => !x.dead).length;
        const dead = seg.docs.length - live;
        slab.innerHTML = `
          <div class="dg-seg-slab-title"><span>${seg.name}</span><span>${live}✓ ${dead ? dead + '×' : ''}</span></div>
          <div class="dg-seg-cells">${seg.docs.map(x => `<span class="dg-cell ${x.dead ? 'is-dead' : ''}">${x.id}</span>`).join('')}</div>
        `;
        diskEl.appendChild(slab);
      });

      if (statusEl && msg) statusEl.innerHTML = msg;
    }

    function doFlush() {
      if (!memDocs.length) return;
      const segName = `_${nextSeg++}`;
      diskSegs.push({
        name: segName,
        docs: memDocs.map(id => ({ id, dead: false })),
        merged: false
      });
      memDocs = [];
      render(`<strong>Flushed to Disk:</strong> Immutable segment <code>${segName}</code> persisted for durability across restarts.`);
    }

    btnAdd && btnAdd.addEventListener('click', () => {
      const id = `D${nextDoc++ + 2}`;
      memDocs.push(id);
      if (memDocs.length >= 6) {
        doFlush();
        render(`<strong>Auto-Flush Triggered!</strong> Buffer reached threshold → flushed into immutable on-disk segment <code>_${nextSeg - 1}</code>.`);
      } else {
        render(`<strong>Indexed <code>${id}</code>:</strong> Written to fast in-memory buffer first for near-real-time visibility.`);
      }
    });

    btnFlush && btnFlush.addEventListener('click', doFlush);

    btnUpdate && btnUpdate.addEventListener('click', () => {
      const liveRefs = [];
      diskSegs.forEach(s => s.docs.forEach(d => { if (!d.dead) liveRefs.push({ s, d }); }));
      if (!liveRefs.length) {
        render('<strong>No live docs on disk:</strong> Flush some documents first to simulate an immutable update/delete.');
        return;
      }
      const target = liveRefs[0];
      target.d.dead = true;
      const newId = target.d.id + "'";
      memDocs.push(newId);
      render(`<strong>Immutable Update:</strong> Marked old <code>${target.d.id}</code> obsolete (red tombstone <code>.liv</code>) in <code>${target.s.name}</code> and wrote <code>${newId}</code> to memory buffer!`);
    });

    btnMerge && btnMerge.addEventListener('click', () => {
      if (diskSegs.length < 2) {
        render('<strong>Need ≥ 2 segments:</strong> Index &amp; flush more docs to watch background merging compact them.');
        return;
      }
      const kept = [];
      let purged = 0;
      diskSegs.forEach(s => s.docs.forEach(d => {
        if (d.dead) purged++;
        else kept.push({ id: d.id, dead: false });
      }));
      const mergedName = `_${nextSeg++}`;
      diskSegs = [{ name: mergedName, docs: kept, merged: true }];
      render(`<strong>Segment Merge Complete:</strong> Combined small slabs into compact <code>${mergedName}</code> and permanently reclaimed <strong>${purged} deleted tombstone(s)</strong>!`);
    });

    nextSeg = 2;
    render('Click <strong>+ Index Doc</strong>, <strong>Flush</strong>, <strong>Update/Delete</strong>, or <strong>Merge Segments</strong> to watch Lucene immutability in action.');
  }

  /* ------------------------------------------------------------------------
     4. Animated Ports & TLS End-to-End Security Visualizer
     ------------------------------------------------------------------------ */
  function initPortsTLS() {
    const svg = document.getElementById('ch2-tls-svg');
    if (!svg) return;

    const btnPlain = document.getElementById('ch2-tls-off');
    const btnTls = document.getElementById('ch2-tls-on');
    const caption = document.getElementById('ch2-tls-caption');
    const lockBadges = Array.from(svg.querySelectorAll('.tls-lock'));
    const wires = Array.from(svg.querySelectorAll('.tls-wire'));
    const packets = [
      { el: document.getElementById('ch2-tp1'), path: document.getElementById('ch2-tw1'), spd: 0.48, off: 0 },
      { el: document.getElementById('ch2-tp2'), path: document.getElementById('ch2-tw2'), spd: 0.55, off: 0.3 },
      { el: document.getElementById('ch2-tp3'), path: document.getElementById('ch2-tw3'), spd: 0.62, off: 0.6 },
      { el: document.getElementById('ch2-tp4'), path: document.getElementById('ch2-tw4'), spd: 0.42, off: 0.15 }
    ];

    let tlsOn = true;

    function applyMode() {
      wires.forEach(w => {
        w.setAttribute('stroke', tlsOn ? '#34d399' : '#fbbf24');
        w.setAttribute('stroke-dasharray', tlsOn ? 'none' : '6 5');
      });
      lockBadges.forEach(b => {
        b.style.opacity = tlsOn ? '1' : '0.18';
      });
      packets.forEach(p => {
        if (p.el) p.el.setAttribute('fill', tlsOn ? '#34d399' : '#fbbf24');
      });
      if (btnPlain && btnTls) {
        btnTls.classList.toggle('is-active', tlsOn);
        btnPlain.classList.toggle('is-active', !tlsOn);
      }
      if (caption) {
        caption.innerHTML = tlsOn
          ? '<strong>Production TLS + AuthN/AuthZ ON:</strong> Client trusts CA cert (HTTP TLS on <code>:9200</code>), nodes verify JKS keystore/truststore (Transport TLS on <code>:9300</code>), and AuthN checks Basic/LDAP/Kerberos/SAML/OIDC.'
          : '<strong>Local Dev Mode (<code>plugins.security.disabled: true</code>):</strong> Traffic flows in plaintext HTTP without TLS certificates—convenient for local labs, <em>never use demo/disabled security in production</em>.';
      }
    }

    btnPlain && btnPlain.addEventListener('click', () => { tlsOn = false; applyMode(); });
    btnTls && btnTls.addEventListener('click', () => { tlsOn = true; applyMode(); });
    applyMode();

    D.mountLoop(svg, (elapsed) => {
      packets.forEach(p => D.placePacketOnPath(p.el, p.path, elapsed * p.spd + p.off));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initCluster3D();
    initShardRouter();
    initSegments();
    initPortsTLS();
  });
})();
