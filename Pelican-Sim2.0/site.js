const $ = selector => document.querySelector(selector);
const model = 'Pelican-Sim 2.0';
const featured = [
  { icon: 'globe', metric: 0, label: 'SV Score · G2 Core', title: 'Action fidelity',
    text: 'WorldOracle compares predictions with real robot executions. Pelican-Sim 2.0 leads the listed models in all five settings, with its largest gain on AgiBot G2 Policy (+10.53 SV points). The submission is unranked on the public leaderboard.' },
  { icon: 'scan', metric: 1, label: 'RMFA · RoboTwin T2', title: 'Motion under new controls',
    text: 'RoboTwin T2 tests actions transferred between tasks. T3 varies who provides the actions. Pelican-Sim 2.0 leads on both tracks, while Ctrl-World leads on calibration and grounding. The overall mean is the report’s average of the four tracks.' },
  { icon: 'layers', metric: 0, label: 'EWMScore', title: 'Multi-turn instructions',
    text: 'HTEWorld tests whether a simulator preserves scene and object states across successive instructions. Pelican-Sim 2.0 leads on 15 of 16 component metrics. Their mean, EWMScore, is 3.02 points above WEM (Wan2.2).' },
  { icon: 'cube', metric: 0, label: 'Tri-view consistency', title: 'Synchronized camera views',
    text: 'The simulator predicts a head view and two wrist views of the same task. It ranked first in tri-view consistency and task alignment, and 14th overall among 79 entries on December 13, 2026. The chart shows the subset of models in the report.' }
];
const axes = [
  [0, 0, 'WorldOracle · Core'], [0, 1, 'WorldOracle · Policy'],
  [0, 2, 'WorldOracle · Long'], [2, 0, 'HTEWorld'],
  [3, 1, 'TriWorld · Alignment'], [3, 0, 'TriWorld · Consistency'],
  [1, 2, 'WorldSimProbe · T3'], [1, 1, 'WorldSimProbe · T2']
];
const fmt = n => n.toFixed(2);
function scores(b, m) {
  return Object.entries(benchmarks[b].rows)
    .map(([name, row]) => ({name, value: row[m]}))
    .filter(entry => entry.value !== null)
    .sort((a, b) => b.value - a.value);
}
function highlight(b, m) {
  const values = scores(b, m);
  const ours = benchmarks[b].rows[model][m];
  const best = values.find(entry => entry.name !== model);
  return {values, ours, best, gain: fmt(ours - best.value)};
}
function drawRadar() {
  const data = axes.map(([b, m]) => highlight(b, m));
  const indices = axes.map((_, i) => i);
  const pos = (i, r) => [Math.sin(i * Math.PI/4)*r, -Math.cos(i * Math.PI/4)*r];
  const polygon = radius => indices.map(i => pos(i, radius(i)).join(',')).join(' ');
  const line = (i, a, b) => {
    const [x1,y1] = pos(i,a), [x2,y2] = pos(i,b);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  };
  // Each axis measures the gap to Pelican-Sim, in score points.
  const outer = 150;
  const gaps = [0, 5, 10, 15, 20];
  const radius = gap => outer * (1 - gap / gaps.at(-1));
  const base = i => radius(data[i].ours - data[i].best.value);
  const labels = [[0,-192],[132,-127],[177,0],[132,127],[0,192],[-132,127],[-177,0],[-132,-127]];
  $('#radar').innerHTML = `
    <svg viewBox="-325 -220 650 440" role="group" aria-label="Pelican-Sim 2.0 sets the outer ring on each axis. Each ring inward is five points below its score.">
      <defs>
        <radialGradient id="aura"><stop stop-color="#006aff" stop-opacity=".25"/><stop offset="1" stop-color="#0377ff" stop-opacity="0"/></radialGradient>
        <linearGradient id="wash" x2=".15" y2="1"><stop stop-color="#49ebff" stop-opacity=".44"/><stop offset="1" stop-color="#216eff" stop-opacity=".24"/></linearGradient>
      </defs>
      <circle r="218" fill="url(#aura)"/>
      <g class="grid">
        <circle r="${outer}" stroke-opacity=".6"/>
        <g class="ticks">${Array.from({length:160},(_,i) => line(i/20, outer-(i%5 ? 3 : 7), outer)).join('')}</g>
        ${gaps.slice(1,-1).map(gap=>`<polygon points="${polygon(()=>radius(gap))}"/>`).join('')}
        ${indices.map(i => line(i,0,outer)).join('')}
      </g>
      <g class="plot">
        <polygon class="ours" fill="url(#wash)" points="${polygon(()=>outer)}"/>
        <polygon class="baseline" points="${polygon(base)}"/>
        ${indices.map(i=>{
          const [x,y] = pos(i,outer), [bx,by] = pos(i,base(i));
          return `<circle class="base-point" cx="${bx}" cy="${by}" r="3"/>
            <circle class="halo" cx="${x}" cy="${y}" r="10"/>
            <circle class="point" cx="${x}" cy="${y}" r="4.6"/>`;
        }).join('')}
      </g>
      <g class="scale">${gaps.map(gap=>`<text x="10" y="${radius(gap)+4}">${gap ? '−'+gap : '0'}</text>`).join('')}</g>
      ${axes.map(([b,m,label],i)=>{
        const {ours,best,gain}=data[i];
        const [x,y]=labels[i], [px,py]=pos(i,outer), [bx,by]=pos(i,base(i));
        const detail=`${benchmarks[b].name} · ${benchmarks[b].metrics[m]}`;
        return `<a href="#benchmarks" data-b="${b}" data-m="${m}" aria-label="${detail}, ${fmt(ours)} versus ${best.name} ${fmt(best.value)}">
          <circle cx="${px}" cy="${py}" r="16" fill="transparent"/>
          <circle cx="${bx}" cy="${by}" r="11" fill="transparent"/>
          <g transform="translate(${x},${y})" text-anchor="${x===0?'middle':x>0?'start':'end'}">
            <text y="-5">${label}</text><text class="reading" y="17">${fmt(ours)}<tspan class="gain" dx="6">+${gain}</tspan></text>
          </g>
        </a>`;
      }).join('')}
    </svg><div class="tooltip" hidden></div>`;
  const tip = $('.tooltip');
  $('#radar').querySelectorAll('a').forEach((link,i)=>{
    const {ours,best}=data[i];
    const [b,m]=axes[i];
    const gain=data[i].gain;
    const show = () => {
      tip.innerHTML=`<strong>${benchmarks[b].metrics[m]}</strong><br>${model} · ${fmt(ours)}<br>${best.name} · ${fmt(best.value)}<br><b>+${gain} points</b>`;
      tip.hidden=false;
    };
    link.addEventListener('pointerenter',show);
    link.addEventListener('focus',show);
    for(const type of ['pointerleave','blur','click']) link.addEventListener(type,()=>tip.hidden=true);
  });
}
function drawCards() {
  $('#highlights').innerHTML = featured.map(({icon, metric, label}, b) => {
    const {values,ours,best,gain}=highlight(b,metric);
    const bars = values.reverse().map(({name,value})=>
      `<i title="${name} · ${fmt(value)}" style="height:${value}%"></i>`).join('');
    return `<a href="#benchmarks" class="card bench-${b}" data-b="${b}" data-m="${metric}" aria-label="${benchmarks[b].name}, ${label}, ${fmt(ours)}, +${gain} vs ${best.name}">
      <div class="card-title"><svg><use href="#${icon}"/></svg>${benchmarks[b].name}<svg><use href="#arrow"/></svg></div>
      <div class="number">${fmt(ours)}<small>+${gain}</small></div>
      <div class="measure">${label}</div>
      <div class="bars" aria-hidden="true">${bars}</div>
    </a>`;
  }).join('');
}
let current = 0;
function renderRanking(){
  const values=scores(current,Number($('#metric').value));
  $('#ranking').innerHTML = values.map(({name,value})=>
    `<div class="row ${name===model?'winner':''}"><span>${name}</span><i style="width:${100*value/values[0].value}%"></i><b>${fmt(value)}</b></div>`).join('');
}
function selectTest(b,metric=featured[b].metric) {
  current=b;
  $('.choices').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',i===b));
  $('#test-name').textContent=featured[b].title;
  $('#description').textContent=featured[b].text;
  $('#metric').innerHTML=benchmarks[b].metrics.map((name,i)=>`<option value="${i}">${name}</option>`).join('');
  $('#metric').value=metric;
  renderRanking();
}
drawRadar();
drawCards();
benchmarks.forEach(({name},i)=>{
  const choice=document.createElement('button');
  choice.textContent=name;
  choice.onclick=()=>selectTest(i);
  $('.choices').append(choice);
});
selectTest(0);
$('#metric').onchange=renderRanking;
document.querySelectorAll('[data-b]').forEach(el=>{
  el.addEventListener('click',()=>selectTest(Number(el.dataset.b),Number(el.dataset.m)));
});

const menu = $('#menu');
const nav = $('#links');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('open',open);
}
menu.onclick = ()=>toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click', e=>{if(!menu.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){toggleMenu(false); $('.tooltip').hidden=true}
});
const links=[...nav.children];
const sections=links.map(a=>$(a.hash));
function onScroll(){
  $('header').classList.toggle('solid',scrollY>18);
  let active=sections.findLastIndex(s=>s.getBoundingClientRect().top<=innerHeight*.32);
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)active=links.length-1;
  links.forEach((a,i)=>a.classList.toggle('active',i===active));
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onScroll);
onScroll();
const dialog=$('dialog');
$('.diagram').onclick=()=>dialog.showModal();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
