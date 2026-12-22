// Tournament badges, three directions. Five steps: invited, qualified, ten, podium, champion.
(function(){
const LV={
 invited:{n:'Invited',i:0,e:['#2c2c33','#131317','#050506'],m:['#8d8d97','#d9d9e2','#55555e']},
 qualified:{n:'Qualified',i:1,e:['#fbf5e4','#e3d8bb','#a99a72'],m:['#c9bd99','#fffdf3','#81754f'],dark:1},
 ten:{n:'Top ten',i:2,e:['#18916a','#0b5a41','#03271c'],m:['#d8b25a','#fff0b8','#8a6420']},
 podium:{n:'Podium',i:3,e:['#c2223f','#7c1026','#30040d'],m:['#e2b04a','#fff2bf','#8f6419']},
 leader:{n:'Leader',i:4,e:['#2a2140','#120c22','#040208'],m:['#f7c548','#fffbe0','#b57712']},
 champion:{n:'Champion',i:4,e:['#2a2140','#120c22','#040208'],m:['#f7c548','#fffbe0','#b57712']}};
let id=0; const P=(r,a)=>{const t=(a-90)*Math.PI/180;return [256+r*Math.cos(t),256+r*Math.sin(t)]};
const f=n=>n.toFixed(1), pt=p=>f(p[0])+','+f(p[1]);
function defs(k,L){return `<defs>
<radialGradient id="e${k}" cx=".5" cy=".28" r=".85"><stop offset="0" stop-color="${L.e[0]}"/><stop offset=".55" stop-color="${L.e[1]}"/><stop offset="1" stop-color="${L.e[2]}"/></radialGradient>
<linearGradient id="m${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${L.m[1]}"/><stop offset=".3" stop-color="${L.m[0]}"/><stop offset=".5" stop-color="${L.m[2]}"/><stop offset=".7" stop-color="${L.m[1]}"/><stop offset="1" stop-color="${L.m[2]}"/></linearGradient>
<linearGradient id="v${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.m[1]}"/><stop offset=".5" stop-color="${L.m[0]}"/><stop offset="1" stop-color="${L.m[2]}"/></linearGradient>
<linearGradient id="g${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="s${k}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#000" flood-opacity=".75"/></filter>
<filter id="b${k}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="22"/></filter></defs>`}
function laurel(k,r,n,from,to,size){let o='';for(const s of [1,-1])for(let i=0;i<n;i++){const a=180-(from+(to-from)*i/(n-1));const [x,y]=P(r,s*a);const z=size*(1-.35*i/(n-1));
 for(const side of [1,-1])o+=`<path transform="translate(${f(x)} ${f(y)}) rotate(${f(s*a-s*90+s*side*32)}) scale(${f(s*1)} 1)" d="M0 0C${f(-z*.3)} ${f(-z*.34)} ${f(-z*.8)} ${f(-z*.3)} ${f(-z)} 0C${f(-z*.8)} ${f(z*.22)} ${f(-z*.3)} ${f(z*.2)} 0 0Z" fill="url(#m${k})" stroke="#0a0602" stroke-width="1.6"/>`}return o}
const star=(x,y,r,fill)=>{let d='';for(let i=0;i<10;i++){const q=i%2?r*.42:r,t=(i*36-90)*Math.PI/180;d+=(i?'L':'M')+f(x+q*Math.cos(t))+' '+f(y+q*Math.sin(t))}return `<path d="${d}Z" fill="${fill}" stroke="#0a0602" stroke-width="1.5"/>`};
const crown=(k,y,s)=>`<g transform="translate(256 ${y}) scale(${s})" filter="url(#s${k})"><path d="M-62 26L-74 -30L-38 -4L0 -52L38 -4L74 -30L62 26Z" fill="url(#m${k})" stroke="#1a0f02" stroke-width="3" stroke-linejoin="round"/><path d="M-62 32H62V46H-62Z" fill="url(#m${k})" stroke="#1a0f02" stroke-width="3"/><circle cx="-74" cy="-34" r="8" fill="#fff3c0"/><circle cx="74" cy="-34" r="8" fill="#fff3c0"/><circle cx="0" cy="-58" r="10" fill="#e0314f" stroke="#fff3c0" stroke-width="3"/></g>`;
const flask=(k,fill,y=256,s=1)=>`<g transform="translate(256 ${y}) scale(${s})"><path d="M-18 -62H18M-11 -60V-18L-46 44Q-52 60 -34 60H34Q52 60 46 44L11 -18V-60" fill="none" stroke="${fill}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/><path d="M-26 28L0 6L26 28M-26 46L0 24L26 46" fill="none" stroke="${fill}" stroke-width="8"/></g>`;
const num=(k,t,y,size,fill)=>`<text x="256" y="${y}" text-anchor="middle" font-family="'Barlow Condensed'" font-weight="700" font-size="${size}" fill="${fill}" stroke="rgba(0,0,0,.35)" stroke-width="2" paint-order="stroke">${t}</text>`;
const mark=(k,L,t,y,size)=>{const c=L.dark?'#3a3016':`url(#v${k})`;return t?num(k,t,y+size*.35,size,c):flask(k,c,y,1.05)};
let bare=false;function ribbon(k,L,y,w){if(bare)return '';const c=L.dark?'#3a3016':`url(#v${k})`;return `<g filter="url(#s${k})"><path d="M${256-w-34} ${y+12}H${256-w+26}V${y+52}H${256-w-34}L${256-w-14} ${y+32}Z M${256+w+34} ${y+12}H${256+w-26}V${y+52}H${256+w+34}L${256+w+14} ${y+32}Z" fill="${L.e[2]}" stroke="url(#m${k})" stroke-width="3"/><rect x="${256-w}" y="${y}" width="${2*w}" height="44" fill="url(#e${k})" stroke="url(#m${k})" stroke-width="4"/></g><text x="256" y="${y+32}" text-anchor="middle" font-family="'Barlow Condensed'" font-weight="700" font-size="29" letter-spacing="4" fill="${c}">${L.n.toUpperCase()}</text>`}
const glow=(k,L)=>L.i>=3?`<circle cx="256" cy="256" r="170" fill="${L.i==4?'#f5a623':'#c2223f'}" opacity="${L.i==4?.55:.4}" filter="url(#b${k})"/>`:'';
// A: struck medal
function medal(k,L,t){let o=glow(k,L);
 if(L.i>=3){const N=L.i==4?32:16;for(let i=0;i<N;i++){const a=i*360/N,R=(i%2?208:238)+(L.i==4?8:-6);o+=`<path d="M${pt(P(150,a-5))}L${pt(P(R,a))}L${pt(P(150,a+5))}Z" fill="url(#m${k})" stroke="#0a0602" stroke-width="1.5"/>`}}
 if(L.i>=2)o+=laurel(k,184,L.i==2?9:11,14,L.i==2?118:140,52);
 let e='';for(let i=0;i<72;i++){e+=(i?'L':'M')+pt(P(i%2?150:158,i*5))}
 o+=`<g filter="url(#s${k})"><path d="${e}Z" fill="url(#m${k})"/></g><circle cx="256" cy="256" r="142" fill="${L.e[2]}"/><circle cx="256" cy="256" r="136" fill="url(#e${k})"/>`;
 for(let i=0;i<48;i++){const a=i*7.5;o+=`<path d="M${pt(P(98,a))}L${pt(P(132,a))}" stroke="${L.dark?'#5b4d24':L.m[0]}" stroke-width="1.4" opacity=".45"/>`}
 o+=`<circle cx="256" cy="256" r="96" fill="${L.e[1]}" stroke="url(#m${k})" stroke-width="5"/><path d="M126 240A132 132 0 0 1 386 240Q256 196 126 240Z" fill="url(#g${k})"/>`;
 o+=mark(k,L,t,t?252:246,132);
 if(L.i==4)o+=crown(k,92,.95);
 return o+ribbon(k,L,366,L.i==4?92:88)}
// B: crest
function crest(k,L,t){const sh=s=>{const q=(x,y)=>f(256+x*s)+' '+f(256+y*s);return `M${q(-128,-138)}Q${q(-62,-120)} ${q(0,-160)}Q${q(62,-120)} ${q(128,-138)}V${f(256+20*s)}Q${q(124,112)} ${q(0,176)}Q${q(-124,112)} ${q(-128,20)}Z`};
 let o=glow(k,L);
 if(L.i>=2)o+=laurel(k,196,L.i==2?9:12,16,L.i==2?100:128,56);
 if(L.i>=3)o+=`<g filter="url(#s${k})" stroke="url(#m${k})" stroke-width="13" stroke-linecap="round"><path d="M92 92L420 420M420 92L92 420"/></g>`+[[92,92],[420,92]].map(p=>star(p[0],p[1],26,`url(#m${k})`)).join('');
 o+=`<g filter="url(#s${k})"><path d="${sh(1)}" fill="url(#m${k})"/></g><path d="${sh(.925)}" fill="${L.e[2]}"/><path d="${sh(.885)}" fill="url(#e${k})"/>`;
 o+=`<clipPath id="c${k}"><path d="${sh(.885)}"/></clipPath><g clip-path="url(#c${k})"><path d="M256 60V470H480V60Z" fill="#000" opacity=".2"/><path d="M100 176H412V120H100Z" fill="url(#m${k})" opacity=".95"/><path d="M100 100H412V190Q256 236 100 190Z" fill="url(#g${k})" opacity=".5"/></g>`;
 o+=L.i==4?'':({1:[0],2:[-24,24],3:[-44,0,44]}[L.i]||[]).map(x=>star(256+x,150,15,L.dark?'#3a3016':L.e[2])).join('');
 o+=mark(k,L,t,t?262:264,150);
 if(L.i==4)o+=[-52,0,52].map(x=>star(256+x,150,17,'#1b1030')).join('')+crown(k,78,.82);
 return o+ribbon(k,L,384,90)}
// C: art deco plate
function plate(k,L,t){const arch=(d)=>{const w=112-d,top=70+d,b=420-d;return `M${256-w} ${b}V${top+92}H${256-w+20}V${top+48}H${256-w+46}V${top+18}H${256-26}L256 ${top-10}L${256+26} ${top+18}H${256+w-46}V${top+48}H${256+w-20}V${top+92}H${256+w}V${b}Z`};
 let o=glow(k,L);
 if(L.i>=2){const N=L.i==2?3:L.i==3?5:7;for(const s of [1,-1])for(let i=0;i<N;i++){const x=256+s*(122+i*17),h=150-i*(L.i==4?14:22);o+=`<path d="M${x-6} ${400-i*7}V${400-i*7-h*1.5}L${x+6} ${400-i*7-h*1.5-(s>0?-10:10)}V${400-i*7}Z" fill="url(#m${k})" stroke="#0a0602" stroke-width="1.5"/>`}}
 o+=`<g filter="url(#s${k})"><path d="${arch(0)}" fill="url(#m${k})"/></g><path d="${arch(8)}" fill="${L.e[2]}"/><path d="${arch(13)}" fill="url(#e${k})"/><clipPath id="c${k}"><path d="${arch(13)}"/></clipPath><g clip-path="url(#c${k})">`;
 for(let i=-9;i<=9;i++)o+=`<path d="M256 330L${256+i*34} 40" stroke="${L.dark?'#5b4d24':L.m[0]}" stroke-width="2.4" opacity=".5"/>`;
 o+=`<path d="M100 60H412V170L100 250Z" fill="url(#g${k})" opacity=".6"/></g><circle cx="256" cy="262" r="78" fill="${L.e[1]}" stroke="url(#m${k})" stroke-width="5"/>`+mark(k,L,t,t?260:258,t?116:100).replace('scale(1.05)','scale(.82)');
 if(L.i>=3)o+=star(256,140,L.i==4?0.1:19,`url(#m${k})`);
 if(L.i==4)o+=crown(k,62,.82);
 return o+ribbon(k,L,372,88)}
window.TB={LV,svg(kind,lv,t,size,nr){bare=!!nr;const k='k'+(id++),L=LV[lv];return `<svg viewBox="0 0 512 512" width="${size}" height="${size}">${defs(k,L)}${{medal,crest,plate}[kind](k,L,t)}</svg>`}};
})();
