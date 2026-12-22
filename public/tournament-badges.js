// The Founding Invitational's own badges: championship pennants and metallic
// laurels (artwork approved by Chef, 22 Dec 2026). They are a separate set from
// the Ladder's rank badges and are never mixed with them.
//
// The drawing code below is the approved artwork as delivered. The one change is
// `pass`: METAL draws everything that holds still, LIGHT draws only the glints
// and sparks. The metal is drawn once and kept, so an animated badge costs a
// picture copy and a few glints a frame instead of a full redraw.
//
//   TournamentBadge.still(design, px)          -> data URL, cached
//   TournamentBadge.live(canvas, design, px)   -> animates while on screen
//   TournamentBadge.designOf(row, final)       -> which badge a standings row wears
//
// No dependencies, no network, one global.
(() => {
  'use strict';
  const PI = Math.PI; const FULL = 0; const METAL = 1; const LIGHT = 2;

  // ---- artwork ------------------------------------------------------------
  function P(h) {
    var s = h.charAt(0) === '#' ? h.slice(1) : h;
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16), 1];
  }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]; }
  function css(c, m) {
    var a = c[3] * (m == null ? 1 : m);
    return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')';
  }
  function rnd(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  var pearl=P('#ffffff'), night=P('#07061b'), gilt=P('#ffc35b');
  function cut(g,x,y,r,stretch,c,phase,metal,grade,pass) {
    g.save();g.translate(x,y);g.scale(r,r*stretch);
    var pts=[[0,-1],[.72,-.36],[.72,.28],[0,1],[-.72,.28],[-.72,-.36]];
    function fill(p,col){g.beginPath();poly(g,p);g.fillStyle=css(col);g.fill()}
    if(pass!==LIGHT){
    g.lineJoin='round';fill(pts,night);
    g.strokeStyle='#090715';g.lineWidth=.48;g.stroke();
    g.strokeStyle=css(metal);g.lineWidth=.28;g.stroke();
    g.strokeStyle='#25142f';g.lineWidth=.1;g.stroke();
    var inner=pts.map(function(p){return [p[0]*.55,p[1]*.54]});
    for(var j=0;j<6;j++){
      var n=(j+1)%6,z=[.12,.68,.54,.79,.36,.94][j];
      fill([pts[j],pts[n],inner[n],inner[j]],mix(c,j%2?night:pearl,.24+.68*z));
      fill([inner[j],inner[n],[0,.06]],mix(c,j<3?night:pearl,.09+.63*(1-z)));
      if(grade>2)fill([pts[j],inner[j],inner[n]],mix(c,pearl,.06+.7*z*z))
    }
    }
    if (phase == null) { g.restore(); return; }
    // A moving reflection inside the crystal leaves the bezel untouched.
    g.beginPath();poly(g,pts);g.clip();
    var travel=phase * 2.8 - 1.4;
    var gloss=g.createLinearGradient(travel-.48,0,travel+.48,.32);
    gloss.addColorStop(0,'#ffffff00');gloss.addColorStop(.38,'#ffffff89');
    gloss.addColorStop(.55,'#ffffffff');gloss.addColorStop(1,'#ffffff00');
    g.fillStyle=gloss;g.fillRect(-1,-1,2,2);
    g.restore();
  }
  function inset(pts, d) {
    var n = pts.length, L = [], out = [], i;
    for (i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      dx /= l; dy /= l; L.push([a[0] - dy * d, a[1] + dx * d, dx, dy]);
    }
    for (i = 0; i < n; i++) {
      var p = L[(i + n - 1) % n], q = L[i], cr = p[2] * q[3] - p[3] * q[2];
      var t = ((q[0] - p[0]) * q[3] - (q[1] - p[1]) * q[2]) / (cr || 1e-6);
      out.push([p[0] + p[2] * t, p[1] + p[3] * t]);
    }
    return out;
  }
  function poly(ctx, pts) { ctx.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }
  function star(ctx, x, y, s, col, a) {
    if (s < .4) return;
    ctx.beginPath(); ctx.moveTo(x, y - s);
    for (var i = 1; i <= 4; i++) {
      var an = i * PI / 2 - PI / 2, am = an - PI / 4;
      ctx.quadraticCurveTo(x + Math.cos(am) * s * .16, y + Math.sin(am) * s * .16, x + Math.cos(an) * s * (i % 2 ? .72 : 1), y + Math.sin(an) * s * (i % 2 ? .72 : 1));
    }
    ctx.closePath(); ctx.fillStyle = css(col, a); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, s * .16, 0, PI * 2); ctx.fillStyle = 'rgba(255,255,255,' + (a * .9).toFixed(3) + ')'; ctx.fill();
  }
function tournament(g,id,t,sequence=9,small=false,pass=FULL){
 const light=pass===LIGHT, still=pass===METAL
 const kind=id<2?0:1,champ=id===5, finish=champ?sequence:-1
 const sat=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=sat(v);return v*v*(3-2*v)}
 const upgrade=ease((finish-1.7)/1.5), crowned=ease((finish-4)/.85), pop=(t0,d)=>Math.sin(Math.PI*sat((finish-t0)/d))
 const scale=kind===0?.91:id===2?.84:id===3?.92:1
 g.save();g.scale(scale,scale)

 const pi=Math.PI,TAU=2*pi, ink='#060811',snow=(id===2?'#ffe9cd':id===3?'#faffff':'#fff8dd'),gold=(id===2?'#ed813f':id===3?'#d6ebff':'#ffb530'),shade=(id===2?'#52210f':id===3?'#354362':'#703408'),accent=['#22f2d0','#ba85ff','#ff7430','#67daff','#ff2358','#ff2358'][id],depth=['#003436','#372163','#56240f','#133155','#52091c','#52091c'][id]
 const line=(a,b,w,col)=>{if(light)return;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 function fill(p,c,edge,w){g.beginPath();poly(g,p);if(light)return;g.fillStyle=c;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}}
 function grad(x,y,X,Y,c){let a=g.createLinearGradient(x,y,X,Y);c.forEach((v,i)=>a.addColorStop(i/(c.length-1),v));return a}
 const metal=(x,y,X,Y)=>grad(x,y,X,Y,[shade,gold,snow,(id===2?'#cf6731':id===3?'#8ca1bf':'#da8315'),(id===2?'#76331d':id===3?'#50687a':'#7f3905'),(id===2?'#e78444':id===3?'#9eb2cf':'#ffb52c'),(id===2?'#ffdeb0':id===3?'#ffffff':'#fff9bf'),(id===2?'#904720':id===3?'#688498':'#c87b1c')])
 function arc(r,start,end,w,c){if(light)return;g.beginPath();g.arc(0,0,r,start,end);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function halo(x,y,r,col,intensity){if(light)return;g.save();g.globalAlpha*=intensity;let h=g.createRadialGradient(x,y,0,x,y,r);h.addColorStop(0,col);h.addColorStop(1,col+'00');g.fillStyle=h;g.fillRect(x-r,y-r,r*2,r*2);g.restore()}
 function blade(p,b=3,face){
   if(p.reduce((a,v,i)=>{let n=p[(i+1)%p.length];return a+v[0]*n[1]-n[0]*v[1]},0)<0)p.reverse()
   let q=inset(p,b),y=Math.min(...p.map(v=>v[1])),h=Math.max(...p.map(v=>v[1]))-y
   fill(p,shade,ink,3)
   for(let i=0;i<p.length;i++){let j=(i+1)%p.length,a=p[i],e=p[j],s=Math.cos(Math.atan2(e[1]-a[1],e[0]-a[0])+.65);fill([a,e,q[j],q[i]],s>.5?snow:s>0?gold:s>-.75?(id===2?'#8d3412':id===3?'#596780':'#b1610b'):shade)}
   fill(q,face||grad(0,y,7,y+h,[snow,(id===2?'#ffaf70':id===3?'#bdcfe5':'#ffda6c'),(id===2?'#ca6332':id===3?'#91b0d4':'#ed9912'),(id===2?'#702c15':id===3?'#405070':'#7e3504'),(id===2?'#ff9353':id===3?'#cfdff3':'#ffbd3b'),(id===2?'#ffc28a':id===3?'#fefeff':'#fff1ae')]),gold,.7)
   g.save();g.clip()
   let val=((t+id*1.7+Math.abs(p[0][0])*.041)%12)
   if(!still&&val<1.15){let x=-135+val*245;g.fillStyle=grad(x-24,0,x+24,13,['#ffffff00','#ffffff95','#ffffff00']);g.fillRect(-150,-150,300,300)}
   g.restore()
 }
 function stone(x,y,r,i,c=accent){
  const z=(t+((i*3.37+id*1.3)%11))%11
  const lit=!still&&z<1
  if(!light||lit)cut(g,x,y,r,1.15,P(c),lit?z:null,P(gold),5,pass)
  if(lit)star(g,x+r*.23,y-r*.45,1.14*r*Math.pow(Math.sin(z*pi),5),pearl,.95)
 }
 function one(){
  blade([[-30,-28],[-5,-47],[15,-47],[15,25],[31,25],[31,43],[-31,43],[-31,25],[-10,25],[-10,-18],[-30,-6]],4)
 }
 function trophy(){
  for(let side of [-1,1]){
   g.save();g.scale(side,1)
   blade([[22,-37],[53,-37],[48,-10],[33,3],[16,7],[19,-4],[32,-10],[39,-25],[22,-25]],2)
   g.restore()
  }
  blade([[-6,4],[6,4],[8,27],[23,31],[26,39],[-26,39],[-23,31],[-8,27]],2)
  blade([[-32,-41],[32,-41],[27,-11],[17,5],[0,15],[-17,5],[-27,-11]],4,metal(-29,-7,34,-6))
  blade([[-36,-49],[36,-49],[36,-39],[-36,-39]],2)
  stone(0,-17,11,1)
 }
 function laurel(s,extra){
  if(light)return
  g.save();g.scale(s,1)
  arc(83,id===2?-.36:id===3?-.57:-.78,1.47,2,metal(0,-70,0,85))
  for(let j=0;j<(id===2?8:id===3?9:10);j++){
   g.save();g.rotate(1.41-j*.218);g.translate(83,0)
   let R=16+Math.sin(j*.35)*11+6*upgrade
   for(let sign of [1,-1]){
    g.save();g.scale(sign>0?1:-.61,1)
    fill([[0,0],[6,-16],[R,-25],[R*.55,-6]],metal(0,2,R,-26),ink,1.5)
    fill([[0,0],[6,-16],[R,-25]],grad(0,0,R,-23,[(id===2?'#773414':id===3?'#364768':'#7e3a06'),gold,snow]))
    line([0,0],[R,-25],.75,(id===2?'#fdb071':id===3?'#dbe9f9':'#ffe4a1'))
    g.restore()
   }g.restore()
  }g.restore()
 }
 g.save();g.lineJoin='round'
 halo(0,0,122,accent,champ?.22:.11)
 // Drawn behind the metal, so over a stored picture they go underneath it.
 if(light)g.globalCompositeOperation='destination-over'
 if((id>=3)&&!small&&!still)for(let i=0;i< (id===5?42:13);i++){
 let phase=(rnd(i)+t*(.046+.04*rnd(i+4)))%1,a=rnd(i*12+3)*TAU,r=83+48*phase
 star(g,Math.cos(a)*r,Math.sin(a)*r,1+2*rnd(i+31),i%3?gilt:pearl,Math.sin(phase*pi)*.75)
 }
 if(light)g.globalCompositeOperation='source-over'
 function banner(){
   for(let s of [-1,1]){
     g.save();g.scale(s,1)
     fill([[42,-63],[78,-63],[78,79],[67,61],[49,92]],grad(48,0,82,0,[ink,depth,accent,depth]),gold,1.1)
     g.restore()
   }
   blade([[-61,-75],[61,-75],[61,59],[0,106],[-61,59]],3,grad(-60,0,61,0,[depth,'#071116',depth,'#0b0b17',depth]))
   for(let s of [-1,1]){
    line([s*53,-69],[s*53,54],1.4,accent);line([s*53,54],[0,95],1.4,accent)
    for(let j=0;j<20;j++)line([s*48,-53+j*5],[s*48,-51+j*5],.55,'#fbe7ad77')
   }
   blade([[-93,-81],[93,-81],[93,-72],[-93,-72]],2)
   for(let s of [-1,1]){stone(93*s,-76,7,s+1);blade([[32*s,-89],[43*s,-89],[43*s,-62],[32*s,-62]],2)}
   stone(0,68,11,4)
 }
 function icon(n){
  if(n===4||n===5)one()
  else if(n===3)blade([[-31,-43],[19,-43],[33,-30],[33,-3],[21,9],[-12,9],[-12,23],[34,23],[34,43],[-34,43],[-34,1],[-22,-11],[12,-11],[12,-23],[-31,-23]],3.7)
  else if(n===2)blade([[-33,-43],[18,-43],[32,-29],[32,-9],[22,0],[32,10],[32,29],[18,43],[-33,43],[-33,25],[11,25],[11,10],[-15,10],[-15,-9],[11,-9],[11,-24],[-33,-24]],3.5)
  else if(n===1)blade([[-42,-40],[-17,-40],[0,-16],[17,-40],[42,-40],[14,0],[42,40],[17,40],[0,16],[-17,40],[-42,40],[-14,0]],3.7)
  else{
    g.save();g.transform(1,0,-.13,1,0,0)
    blade([[-32,-39],[36,-39],[24,-21],[-10,-21],[-10,-7],[18,-7],[7,11],[-10,11],[-10,39],[-32,39]],3)
    blade([[25,-7],[42,-7],[42,39],[25,39]],3)
    g.restore()
  }
 }
 if(kind===0){
  banner();g.save();g.translate(0,-6);icon(id);g.restore()
  if(id===1)for(let s of [-1,1])stone(s*66,1,9,s+5)
 }else{
  if(champ&&finish>1.6){
    g.save();g.globalAlpha=upgrade
    let sweep=ease((finish-1.65)/1.35)
    g.translate(0,-96);g.scale(.85,Math.max(.001,sweep*1.18));g.translate(0,76)
    // The banner stays still: its glints would show through the trophy in front.
    if(!light)banner();g.restore()
    for(let j=0;j<48;j++){
      let a=j*TAU/48,r=112+rnd(j)*28
      line([Math.cos(a)*96,Math.sin(a)*96],[Math.cos(a)*r,Math.sin(a)*r],j%4===0?1.2:.55,'rgba(255,184,60,'+(.26*upgrade)+')')
    }
  }
  halo(0,0,76,ink,.95);halo(0,0,65,depth,.71)
  arc(67,0,TAU,3,metal(-61,-67,63,59))
  arc(62,0,TAU,1,'#e8e5bd66')
  for(let i=0;i<48;i++)arc(64,i*TAU/48,i*TAU/48+.029,1.7,'#ffe6b36b')
  for(let s of [-1,1])laurel(s,champ)
  if(!champ||finish<2.65){
   g.save();g.globalAlpha=1-ease((finish-1.7)/.95);g.scale(1-ease((finish-1.7)/.95)*.94,1);icon(id);g.restore()
  }
  if(champ&&finish>2.4){
    g.save();let k=ease((finish-2.4)/.92);g.globalAlpha=k
    g.translate(0,(1-k)*-46+4);g.scale(k*1.09,1.09);trophy();g.restore()
    for(let i=0;i<3;i++){
      let q=ease((finish-3.05-.27*i)/.54),a=pi/2+(i-1)*.41
      {g.save();g.globalAlpha=q;stone(Math.cos(a)*82,Math.sin(a)*82-20*(1-q),i===1?13:8,6+i);g.restore()}
    }
    g.save();g.globalAlpha=crowned;g.translate(0,-(1-crowned)*39+2*pop(4.85,.28))
    blade([[-44,-96],[-18,-82],[0,-109],[18,-82],[44,-96],[32,-65],[-32,-65]],3,metal(-44,0,42,0))
    blade([[-35,-69],[35,-69],[32,-60],[-32,-60]],2)
    stone(0,-81,10,8)
    for(let s of [-1,1])stone(s*42,-95,5,9+s)
    g.restore()
    let v=sat((finish-4.8)/1.6)
    if(v>0&&v<1){
      arc(80+v*61,0,TAU,3*(1-v),'rgba(255,220,145,'+(1-v)*.56+')')
      for(let i=0;i<68;i++){
        let a=i*2.4,r=68+(52+rnd(i)*42)*Math.pow(v,.65)
        star(g,Math.cos(a)*r,Math.sin(a)*r,2+rnd(i)*5,pearl,Math.sin(v*pi))
      }
    }
    halo(0,-74,64,'#ffb337',pop(4.67,.78)*.78)
  }
  if(finish<3.3){g.save();g.globalAlpha=1-ease((finish-2)/1.3);stone(0,83,13,0);stone(0,-67,9,1);g.restore()}
  if(champ){
    let v=pop(2,.98)
    halo(0,0,88,'#ffb12c',v*.83);star(g,0,0,v*53,pearl,v)
  }
 }
 g.restore();g.restore()
}

  // ---- end of artwork -----------------------------------------------------

  const DESIGNS = ['capper', 'topten', 'third', 'second', 'leader', 'champion'];
  const NAMES = { capper: 'Founding Capper', topten: 'Top Ten', third: 'Third place', second: 'Second place', leader: 'Leader', champion: 'Founding Invitational Champion' };
  const BOX = 292; // the artwork's square, centred on 0,0
  const SETTLED = 9; // the champion's reveal, finished

  function paint(g, design, px, seconds, pass) {
    g.save(); g.translate(px / 2, px / 2); g.scale(px / BOX, px / BOX);
    tournament(g, DESIGNS.indexOf(design), seconds, SETTLED, px < 200, pass);
    g.restore();
  }
  const metals = new Map();
  function metal(design, px) {
    const key = `${design}:${px}`;
    if (!metals.has(key)) {
      const c = document.createElement('canvas'); c.width = px; c.height = px;
      paint(c.getContext('2d'), design, px, 0, METAL);
      metals.set(key, c);
    }
    return metals.get(key);
  }
  const urls = new Map();
  function still(design, px) {
    const key = `${design}:${px}`;
    if (!urls.has(key)) urls.set(key, metal(design, px).toDataURL('image/png'));
    return urls.get(key);
  }

  // What a row wears. Nobody without a settled pick wears a place, the final
  // board only honours cappers who qualified, and the champion's badge appears
  // only on standings the server says are certified.
  function designOf(row, final) {
    if (!row || !(row.picks > 0) || (final && !row.qualified)) return 'capper';
    if (row.place === 1) return final ? 'champion' : 'leader';
    if (row.place === 2) return 'second';
    if (row.place === 3) return 'third';
    return row.place <= 10 ? 'topten' : 'capper';
  }

  // One loop for every moving badge: at most 30 frames a second, and stopped
  // when none is on screen, the tab is hidden or the visitor asks for less motion.
  const calm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const items = new Set(); let raf = 0; let last = 0; let clock = 0;
  const running = () => !calm.matches && !document.hidden && [...items].some((i) => i.seen);
  function draw(i, moving) {
    const { g, px, design } = i;
    g.clearRect(0, 0, px, px); g.drawImage(metal(design, px), 0, 0);
    if (moving) paint(g, design, px, clock, LIGHT);
  }
  function tick(now) {
    raf = 0;
    if (!running()) return;
    if (now - last >= 32) {
      clock += Math.min((now - last) / 1000, 0.1); last = now;
      for (const i of items) if (i.seen) draw(i, true);
    }
    raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && running()) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  const watch = 'IntersectionObserver' in window ? new IntersectionObserver((list) => {
    for (const e of list) for (const i of items) if (i.canvas === e.target) i.seen = e.isIntersecting;
    wake();
  }) : null;
  document.addEventListener('visibilitychange', wake);
  if (calm.addEventListener) calm.addEventListener('change', () => { for (const i of items) draw(i, false); wake(); });

  function live(canvas, design, px) {
    canvas.width = px; canvas.height = px;
    const item = { canvas, g: canvas.getContext('2d'), design, px, seen: !watch };
    draw(item, false); items.add(item);
    if (watch) watch.observe(canvas); else wake();
    return () => { items.delete(item); if (watch) watch.unobserve(canvas); };
  }

  window.TournamentBadge = { version: '1.0.0', DESIGNS, NAMES, designOf, still, live, paint, FULL, METAL, LIGHT };
})();
