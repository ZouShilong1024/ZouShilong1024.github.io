(() => {
  // The two halves of each MP4
  // share a frame clock, including when seeking or changing playback speed.
  const examples = [
    [
      // WorldOracle Core · AgiBot G2 12k, YAM 4k.
      ['g2-hangtowel20', 'Hang the towels'],
      ['yam-pulldrawer10', 'Pull the drawer'],
      ['g2-pourwater39', 'Pour water'],
      ['yam-pickfruit20', 'Pick up fruit'],
      ['yam-hangtowel11', 'Hang the towels'],
      ['g2-pulldrawer26', 'Pull the drawer'],
      ['g2-pickfruit40', 'Pick up fruit'],
      ['yam-pulldrawer14', 'Pull the drawer']
    ].map(([id,name]) => {
      const g2 = id.startsWith('g2');
      const key = (g2 ? 'G2' : 'YAM') + ' · ' + id.slice(-2);
      return {id,name,key,frames:900,fps:30,
        source:(g2 ? 'AgiBot G2' : 'YAM') + ' · Core · Episode ' + id.slice(-2)};
    }),
    [
      // RoboTwin · T2 5k, T3 replay 26k.
      ['t3-046','Move the pill bottle to the pad','Teleoperation 04',244],
      ['t2-001','Microwave motion in a bottle scene','Cross-task replay',610],
      ['t3-074','Move the stapler to the pad','Late policy',400],
      ['t2-096','Switch motion in a stamp scene','Cross-task replay',94],
      ['t3-000','Adjust the green bottle','Teleoperation 01',191],
      ['t2-039','Shoe placement in a two-bottle scene','Cross-task replay',173],
      ['t3-019','Adjust the dark bottle','Teleoperation 01',201],
      ['t2-041','Stapler motion in a placement scene','Cross-task replay',116]
    ].map(([id,name,control,frames]) => {
      const task = id.slice(0,2).toUpperCase();
      const sample = id.slice(-3);
      return {id,name,frames,fps:10,key:task+' · '+sample,
        source:'RoboTwin '+task+' · Sample '+sample+' · '+control};
    }),
    [
      // TriWorldBench · 40k.
      [93,'Stack the blue bowls',470],
      [53,'Pack the drink cans',290],
      [12,'Ring the bell',76],
      [31,'Place the stapler on the mat',155],
      [71,'Set the phone on its stand',133],
      [26,'Move the can beside the pot',158],
      [55,'Place the bowl on the plate',164],
      [41,'Position the bell beside the tea box',155]
    ].map(([ep,name,frames]) => ({
      id:'tri-'+ep, name,frames,fps:30,key:'Ep. '+ep,
      source:'RoboTwin · Episode '+ep+' · Three views'
    }))
  ];
  const reel = document.querySelector('#rollouts');
  const find = selector => reel.querySelector(selector);
  const tabs = [...reel.querySelectorAll('.reel-tabs button')];
  const cameras = [...reel.querySelectorAll('#cameras button')];
  const strip = find('#case-strip');
  const viewer = find('.viewer');
  const video = find('video');
  const play = find('#play-clip');
  const scrub = find('#scrub');
  const speed = find('#speed');
  const readout = find('#frame-readout');
  const pad = n => String(n).padStart(2,'0');
  const time = seconds => Math.floor(seconds/60)+':'+pad(Math.floor(seconds%60));
  const folder = 'assets/validation/';
  let group = 0, index = 0, camera = 'all', visible = false;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;
  let frame = 0;
  const item = () => examples[group][index];
  const frameAt = seconds => Math.min(item().frames-1, Math.floor(seconds*item().fps+0.0001));

  function renderTime() {
    scrub.value = frame;
    scrub.style.setProperty('--played', (100*frame/(item().frames-1))+'%');
    scrub.setAttribute('aria-valuetext', 'Frame '+(frame+1)+' of '+item().frames);
    find('#elapsed').textContent = time(frame/item().fps);
    scrub.title = 'Frame '+(frame+1)+' / '+item().frames;
    readout.textContent = scrub.title;
  }
  function seek(next) {
    frame = Math.min(item().frames-1, Math.max(0,next));
    // Seek just inside the frame, avoiding rounding to the preceding frame.
    if (video.readyState) video.currentTime = (frame+.01)/item().fps;
    renderTime();
  }
  function updateButton() {
    const paused = video.paused;
    play.setAttribute('aria-label',paused ? 'Play' : 'Pause');
    play.querySelector('path').setAttribute('d',paused ? 'M6 4v16l13-8Z' : 'M8 5v14M16 5v14');
  }
  function resume() {
    if (!visible || !playing || document.hidden) return;
    video.play().catch(e => {
      if (e.name !== 'AbortError') { playing = false; updateButton(); }
    });
  }
  function loadPair() {
    const clip = item();
    const view = group===2 ? '-'+camera : '';
    const label = group!==2 ? '' : camera==='all' ? 'Head above left and right wrists' : cameras.find(b=>b.dataset.view===camera).textContent;
    video.setAttribute('aria-label',[clip.name,label,'Pelican-Sim 2.0 on the left, ground truth on the right'].filter(Boolean).join(' · '));
    find('#clip-error').hidden = true;
    video.src = folder+clip.id+view+'.mp4';
    video.playbackRate = Number(speed.value);
    video.load();
    updateButton();
    resume();
  }
  video.onloadedmetadata = () => { if (frame) seek(frame); };
  video.onplay = video.onpause = updateButton;
  video.ontimeupdate = () => {
    if (!video.readyState || video.seeking) return;
    frame = frameAt(video.currentTime);
    renderTime();
  };
  video.onerror = () => { find('#clip-error').hidden = false; updateButton(); };
  play.onclick = video.onclick = () => {
    playing = video.paused;
    if (playing) resume(); else video.pause();
  };
  speed.onchange = () => { video.playbackRate = Number(speed.value); };
  scrub.oninput = () => seek(Number(scrub.value));
  function step(delta) {
    playing = false;
    video.pause();
    seek(frameAt(video.currentTime)+delta);
    updateButton();
  }
  find('#frame-back').onclick = () => step(-1);
  find('#frame-next').onclick = () => step(1);
  const expand = find('#expand-clip');
  if (!viewer.requestFullscreen && !video.webkitEnterFullscreen) expand.hidden = true;
  expand.onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (viewer.requestFullscreen) viewer.requestFullscreen();
    else video.webkitEnterFullscreen();
  };

  function selectClip(i) {
    const list = examples[group];
    index = (i+list.length)%list.length;
    const clip = item();
    frame = 0;
    find('#case-name').textContent = clip.name;
    find('#case-source').textContent = clip.source;
    find('#case-number').textContent = pad(index+1)+' / '+pad(list.length);
    find('#clip-end').textContent = time(clip.frames/clip.fps);
    scrub.max = clip.frames-1;
    renderTime();
    [...strip.children].forEach((button,k)=>button.setAttribute('aria-pressed',k===index));
    const active = strip.children[index];
    if (strip.scrollWidth>strip.clientWidth) strip.scrollLeft = active.offsetLeft-(strip.clientWidth-active.offsetWidth)/2;
    if (visible) loadPair();
    else { video.removeAttribute('src'); video.load(); }
  }
  function selectGroup(g) {
    group = g;
    camera = 'all';
    reel.classList.toggle('tri-series',g===2);
    updateCamera();
    tabs.forEach((tab,k)=>tab.setAttribute('aria-pressed',k===g));
    find('#cameras').hidden = g!==2;
    strip.replaceChildren(...examples[g].map((clip,k) => {
      const button = document.createElement('button');
      const thumb = clip.id+(g===2 ? '-head' : '');
      button.innerHTML = '<img loading="lazy" src="'+folder+thumb+'.jpg" alt=""><span>'+clip.key+'</span>';
      button.title = clip.name+' · '+clip.source;
      button.setAttribute('aria-label',button.title);
      button.onclick = () => selectClip(k);
      return button;
    }));
    selectClip(0);
  }
  function updateCamera() {
    viewer.classList.toggle('three-view',group===2 && camera==='all');
    cameras.forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===camera));
  }
  cameras.forEach(button => {
    button.onclick = () => {
      if (camera===button.dataset.view) return;
      camera = button.dataset.view;
      updateCamera();
      if (video.readyState) frame = frameAt(video.currentTime);
      loadPair();
    };
  });
  tabs.forEach((button,g)=>button.onclick = () => { if (g!==group) selectGroup(g); });
  find('#prev-case').onclick = () => selectClip(index-1);
  find('#next-case').onclick = () => selectClip(index+1);
  const initial = new URLSearchParams(location.search).get('benchmark');
  selectGroup(Math.max(0,tabs.findIndex(tab=>tab.textContent===initial)));
  function syncVisibility() {
    if (!visible || document.hidden) video.pause();
    else if (!video.hasAttribute('src')) loadPair();
    else resume();
  }
  document.addEventListener('visibilitychange',syncVisibility);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncVisibility();
  }).observe(viewer);
})();
