
import { GameRenderer } from './renderer.js';

const $=id=>document.getElementById(id);
const touch=matchMedia('(pointer:coarse)').matches;if(touch)document.body.classList.add('touch');
/* celular em pé: gira o jogo para ficar deitado */
let turned=false;
function orient(){turned=touch&&innerHeight>innerWidth;const st=document.body.style;document.body.classList.toggle('rot',turned);
Object.assign(st,turned?{position:'fixed',left:innerWidth+'px',top:'0',width:innerHeight+'px',height:innerWidth+'px',transformOrigin:'0 0',transform:'rotate(90deg)'}:{position:'',left:'',top:'',width:'',height:'',transform:''})}
addEventListener('resize',orient);orient();
const VW=()=>turned?innerHeight:innerWidth,VH=()=>turned?innerWidth:innerHeight;
const at=e=>turned?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
$('help').textContent=touch?'Lado esquerdo: andar. Lado direito: arraste para mirar (o botão FOGO também mira). Segure USAR no local A ou B para plantar.':'WASD andar · Shift correr · C agachar · Espaço pular · clique atirar · botão direito mirar · R recarregar · G granada · F granada de luz · H fumaça · 1/2/3 armas · segure E para plantar · B loja · Esc pausa';

/* mapa: # parede, c caixa, A/B locais, T e D nascimentos */
let MAP=[
"########################",
"#AAAA   #  DD  #   BBBB#",
"#AcAA      DD      BBcB#",
"#AAAA   #      #   BBBB#",
"#  c    ###  ###    c  #",
"#       #      #       #",
"### #####  cc  ##### ###",
"#       #      #       #",
"#  cc   #      #   cc  #",
"#       ###  ###       #",
"#       #      #       #",
"#   c              c   #",
"#       #  cc  #       #",
"### ######    ###### ###",
"#       #      #       #",
"#   c   #  c   #   c   #",
"#                      #",
"#       #      #       #",
"#####   ###  ###   #####",
"#        TTTT          #",
"#   cc   TTTT     cc   #",
"########################"];
const W=24,H=MAP.length,S=3;
const barrel=(x,z)=>(x*7+z*13)%9==0&&(MAP[z]||'')[x]==' '&&MAP[z][x-1]=='#';
const cell=(x,z)=>(MAP[Math.floor(z/S)]||'')[Math.floor(x/S)]||'#';
const height=ch=>ch=='#'?4.5:ch=='c'?1.3:0;
const spots=ch=>{const a=[];MAP.forEach((r,z)=>[...r].forEach((c,x)=>c==ch&&a.push({x:(x+.5)*S,z:(z+.5)*S})));return a};
let T,D,A,B;
const pick=a=>a[Math.random()*a.length|0];
const ends=(rows)=>[MAP[0],MAP[1],MAP[2],MAP[3],...rows,MAP[18],MAP[19],MAP[20],MAP[21]];
const LAYOUTS=[MAP,
ends([
"#   c      cc      c   #",
"#      ##      ##      #",
"#  ##  ##  cc  ##  ##  #",
"#  ##              ##  #",
"#      c   ##   c      #",
"####       ##       ####",
"#     cc        cc     #",
"#  c       ##       c  #",
"#     ##   ##   ##     #",
"#     ##        ##     #",
"#  c       cc       c  #",
"##   ###        ###   ##",
"#          cc          #",
"#   cc            cc   #"]),
ends([
"#                      #",
"##### ####    #### #####",
"#     #    cc    #     #",
"#  c  #          #  c  #",
"#          ##          #",
"#     #    ##    #     #",
"###  ##  c    c  ##  ###",
"#        ######        #",
"#  cc              cc  #",
"#     ###  cc  ###     #",
"##### #          # #####",
"#     #   #  #   #     #",
"#  c      #  #      c  #",
"#                      #"]),
/* selva: rio no meio, ruínas cobertas de musgo e trilhas estreitas */
["########################",
"#AAAA ###  DD  ### BBBB#",
"#AAcA      DD      BcBB#",
"#AAAA  c#      #c  BBBB#",
"#  #     ##  ##     #  #",
"#  c   #        #   c  #",
"##   c   ~~  ~~   c   ##",
"#   ##    ~~~~    ##   #",
"#   ##  c  ~~  c  ##   #",
"### #   ~~~~~~~~   # ###",
"#       ~~~~~~~~       #",
"#  cc    ~~~~~~    cc  #",
"#   ###   ~~~~   ###   #",
"#   #  c   ~~   c  #   #",
"## ##      ~~      ## ##",
"#    c   ##  ##   c    #",
"#   ##     cc     ##   #",
"#    c            c    #",
"#####   ###  ###   #####",
"#        TTTT          #",
"#   cc   TTTT     cc   #",
"########################"]];
const THEMES=[
{wall:[.82,.68,.47],trim:[.55,.42,.3],ground:[.74,.63,.44],crate:[.56,.38,.2],sun:[.42,.74,.52],sunC:[1.25,1.1,.85],amb:[.46,.52,.66],top:[.22,.43,.74],hor:[.95,.76,.55],fog:[.86,.72,.57],snow:0,foe:[.13,.22,.4]},
{wall:[.55,.57,.62],trim:[.86,.9,.96],ground:[.88,.91,.97],crate:[.3,.38,.32],sun:[-.5,.62,.4],sunC:[.92,.95,1.05],amb:[.52,.6,.74],top:[.45,.55,.68],hor:[.82,.86,.92],fog:[.8,.84,.9],snow:1,foe:[.42,.1,.09]},
{wall:[.52,.36,.32],trim:[.28,.26,.28],ground:[.36,.34,.36],crate:[.2,.34,.42],sun:[.7,.4,.3],sunC:[1.35,.72,.42],amb:[.58,.56,.82],top:[.07,.08,.22],hor:[.95,.42,.25],fog:[.42,.25,.32],snow:0,foe:[.16,.3,.2]},
{wall:[.38,.42,.34],trim:[.3,.24,.16],ground:[.23,.28,.14],crate:[.4,.43,.36],sun:[.25,.85,.3],sunC:[1.05,1,.72],amb:[.4,.56,.46],top:[.14,.4,.38],hor:[.6,.8,.64],fog:[.42,.58,.45],snow:0,jungle:1,fd:.03,foe:[.55,.13,.1]}];
let theme=THEMES[0],mapa=0;

const cv=$('c');
let world3d;
try{world3d=new GameRenderer(cv,touch)}catch(error){console.error(error);$('help').textContent='Não foi possível iniciar o WebGL 2 neste navegador.';$('play').disabled=true}
/* box: centro da base (x,y,z), tamanho, cor, textura, rotação */
function box(o,x,y,z,w,h,d,col,k=0,a=0){if(o===world){staticBoxes.push({x,y,z,w,h,d,col,k,a});return}const c=Math.cos(a),s=Math.sin(a);
for(let ax=0;ax<3;ax++)for(const sg of[-1,1]){const n=[0,0,0];n[ax]=sg;const u=(ax+1)%3,v=(ax+2)%3;
for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const q=[0,0,0];q[ax]=sg;q[u]=i;q[v]=j;const lx=q[0]*w/2,ly=(q[1]+1)*h/2,lz=q[2]*d/2;
o.push(x+lx*c+lz*s,y+ly,z-lx*s+lz*c,n[0]*c+n[2]*s,n[1],-n[0]*s+n[2]*c,col[0],col[1],col[2],k)}}}
/* cilindro entre dois pontos, com normais suaves */
function cyl(o,a,b,r1,r2,col,k=0,n=8){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1,ax=[dx/l,dy/l,dz/l];
let u=Math.abs(ax[1])<.9?[-ax[2],0,ax[0]]:[0,ax[2],-ax[1]];const m=Math.hypot(...u);u=u.map(v=>v/m);const w=[ax[1]*u[2]-ax[2]*u[1],ax[2]*u[0]-ax[0]*u[2],ax[0]*u[1]-ax[1]*u[0]];
let pn=u;const V=(p,r,nn)=>o.push(p[0]+nn[0]*r,p[1]+nn[1]*r,p[2]+nn[2]*r,nn[0],nn[1],nn[2],col[0],col[1],col[2],k);
for(let i=1;i<=n;i++){const t=i/n*6.2832,c=Math.cos(t),s=Math.sin(t),nn=[u[0]*c+w[0]*s,u[1]*c+w[1]*s,u[2]*c+w[2]*s];
V(a,r1,pn);V(a,r1,nn);V(b,r2,nn);V(a,r1,pn);V(b,r2,nn);V(b,r2,pn);
for(const [p,r,sg] of [[a,r1,-1],[b,r2,1]]){const e=[ax[0]*sg,ax[1]*sg,ax[2]*sg];o.push(p[0],p[1],p[2],...e,...col,k);o.push(p[0]+pn[0]*r,p[1]+pn[1]*r,p[2]+pn[2]*r,...e,...col,k);o.push(p[0]+nn[0]*r,p[1]+nn[1]*r,p[2]+nn[2]*r,...e,...col,k)}pn=nn}}
function ball(o,p,r,col,k=0,n=9){const m=n*2/3|0,pt=(i,j)=>{const a=i/n*6.2832,b=j/m*3.1416-1.5708,v=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];o.push(p[0]+v[0]*r,p[1]+v[1]*r,p[2]+v[2]*r,...v,...col,k)};
for(let j=0;j<m;j++)for(let i=0;i<n;i++){pt(i,j);pt(i+1,j);pt(i+1,j+1);pt(i,j);pt(i+1,j+1);pt(i,j+1)}}
let world=[],staticBoxes=[];
function buildMap(){MAP=LAYOUTS[mapa];theme=THEMES[mapa];T=spots('T');D=spots('D');A=spots('A');B=spots('B');world=[];staticBoxes=[];const th=theme,w=world;
world3d?.setTheme(th);
box(w,W*S/2,-1,H*S/2,W*S,1,H*S,th.ground,3);
MAP.forEach((r,z)=>[...r].forEach((ch,x)=>{const X=(x+.5)*S,Z=(z+.5)*S,h=(x*31+z*17)%13;
if(ch=='#'){if(th.jungle){/* ruína de pedra com musgo + folhagem densa no alto */
box(w,X,0,Z,S,3.2,S,h%4?th.wall:th.wall.map(v=>v*.82),1);box(w,X,3.2,Z,S+.3,1.3,S+.3,[.23,.4,.17],8);box(w,X,0,Z,S+.1,.4,S+.1,th.trim.map(v=>v*.75),1);
if(h%3==0)ball(w,[X,5.2,Z],2.1,[.17,.4,.13],8,8)}
else{box(w,X,0,Z,S,4.5,S,h%5?th.wall:th.wall.map(v=>v*.88),1);box(w,X,4.5,Z,S+.22,.2,S+.22,th.trim,th.snow?3:1);box(w,X,0,Z,S+.1,.4,S+.1,th.trim.map(v=>v*.75),1)}
/* janelas, portas, canos e luminárias nas faces abertas */
for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const c=(MAP[z+dz]||'')[x+dx];if(!c||c=='#')continue;const g=(h+dx*3+dz*5+13)%11,part=(side,y,dep,wd,ht,col,k=7)=>box(w,X+dx*(S/2+dep/2)+dz*side,y,Z+dz*(S/2+dep/2)+dx*side,dx?dep:wd,ht,dx?wd:dep,col,k);
if(th.jungle){
if(g==1||g==4||g==8){for(let i=-1;i<=1;i++){const sd=i*.75+((h+i+3)%3-1)*.15,px=X+dx*(S/2+.07)+dz*sd,pz=Z+dz*(S/2+.07)+dx*sd,y1=1.1+((h*7+i*5+13)%14)/10;cyl(w,[px,4.45,pz],[px,y1,pz],.035,.03,[.14,.36,.1],0,5);ball(w,[px,y1,pz],.1+((h+i+3)%2)*.05,[.2,.5,.14],8,5);for(let j=0;j<3;j++)ball(w,[px,y1+.5+j*.7,pz],.09,[.22,.5,.16],8,4)}}
if(g==3||g==10){part(0,0,.07,1.35,2.35,[.1,.09,.07],1);part(0,2.35,.14,1.7,.16,th.trim,1);part(-.8,0,.12,.16,2.5,th.trim.map(v=>v*1.2),1);part(.8,0,.12,.16,2.5,th.trim.map(v=>v*1.2),1)}
if(g==5){const px=X+dx*(S/2+.1)+dz*1.0,pz=Z+dz*(S/2+.1)+dx*1.0;cyl(w,[px,0,pz],[px,6.4,pz],.4,.3,[.3,.21,.12],0,8);ball(w,[px,6.4,pz],1.7,[.16,.4,.13],8,8)}
if(g==7){const px=X+dx*(S/2+.1),pz=Z+dz*(S/2+.1);cyl(w,[px,1.6,pz],[px,2.4,pz],.05,.05,[.25,.17,.1],0,5);ball(w,[px+dx*.05,2.5,pz+dz*.05],.12,[3,1.8,.5],4)}
continue}
if(g==1){part(0,1.9,.06,1.2,1.3,[.12,.17,.24]);part(0,1.82,.14,1.4,.1,th.trim);part(0,3.2,.12,1.4,.12,th.trim);part(0,1.9,.08,.07,1.3,th.trim);part(0,2.5,.08,1.2,.07,th.trim)}
if(g==3){part(0,0,.07,1.35,2.35,[.3,.2,.13],2);part(0,2.35,.14,1.55,.14,th.trim);part(.45,1.1,.11,.09,.09,[.8,.7,.35])}
if(g==5){cyl(w,[X+dx*1.62+dz*1.1,0,Z+dz*1.62+dx*1.1],[X+dx*1.62+dz*1.1,4.4,Z+dz*1.62+dx*1.1],.09,.09,[.3,.33,.36],7)}
if(g==7){part(0,2.7,.3,.12,.1,[.1,.1,.1]);ball(w,[X+dx*1.82,2.62,Z+dz*1.82],.11,mapa==2?[3,2,.9]:[.9,.85,.6],mapa==2?4:7)}
if(g==9&&!th.snow){for(let i=-3;i<=3;i++)part(i*.28,2.75-Math.abs(i%2)*.06,.75,.28,.07,i%2?[.7,.2,.14]:[.9,.85,.72],0)}}}
if(ch=='c'&&th.jungle){box(w,X,0,Z,2.6,1.3,2.6,th.crate,1);box(w,X,1.3,Z,2.7,.12,2.7,[.22,.4,.16],8);ball(w,[X+.7,1.35,Z-.5],.38,[.2,.46,.15],8,6);ball(w,[X-.8,1.3,Z+.6],.3,[.18,.42,.14],8,6);ball(w,[X+.2,1.3,Z+.9],.22,[.22,.5,.16],8,5)}
else if(ch=='c'){box(w,X,0,Z,2.6,1.3,2.6,th.crate,2);box(w,X,1.3,Z,2.7,.08,2.7,th.crate.map(v=>v*.7),2);if(th.snow)box(w,X,1.38,Z,2.4,.07,2.4,th.trim,3);
for(const sx of[-1.3,1.3])for(const sz of[-1.3,1.3])box(w,X+sx,0,Z+sz,.14,1.4,.14,[.18,.19,.2],7)}
if(ch=='A'||ch=='B')box(w,X,0,Z,S,.02,S,th.ground.map((v,i)=>v*.65+(ch=='A'?[.28,.05,0]:[0,.09,.25])[i]),3);
if(ch=='~'){box(w,X,0,Z,S,.03,S,[.07,.19,.19],7);if(h%3==0)box(w,X+(h%5-2)*.4,.031,Z+((h*3)%5-2)*.4,.55,.01,.55,[.13,.33,.12],0);if(h%4==1)box(w,X-(h%3-1)*.6,.031,Z+(h%4-1)*.5,.4,.01,.4,[.14,.34,.12],0)}
if(barrel(x,z)){const bx=X-.9,col=mapa==1?[.16,.3,.45]:th.jungle?[.3,.34,.16]:[.58,.15,.11];cyl(w,[bx,0,Z],[bx,1.15,Z],.4,.4,col,7,14);for(const y of[.03,.38,.76,1.12])cyl(w,[bx,y,Z],[bx,y+.05,Z],.425,.425,[.25,.25,.27],7,14)}
if(ch==' '&&th.jungle){for(let i=0;i<3;i++){const px=X+((x*53+z*29+i*41)%27/10-1.35),pz=Z+((x*19+z*61+i*23)%27/10-1.35),k=(x+z*3+i)%5;
if(k==0)ball(w,[px,.06,pz],.2+((x+i)%3)*.07,[.14+(i%2)*.05,.38,.11],8,6);
if(k==1)for(let j=0;j<4;j++){const a=j*1.6+x;cyl(w,[px,0,pz],[px+Math.cos(a)*.18,.55+(j%2)*.15,pz+Math.sin(a)*.18],.03,.01,[.2,.5,.14],0,3)}
if(k==2&&i==0)ball(w,[px,0,pz],.07+((x+i)%3)*.025,th.ground.map(v=>v*.6),0,6)}}
else if(ch==' '){for(let i=0;i<2;i++){const px=X+((x*53+z*29+i*41)%27/10-1.35),pz=Z+((x*19+z*61+i*23)%27/10-1.35);if((x+z*3+i)%4==0)ball(w,[px,0,pz],.05+((x+i)%3)*.025,th.ground.map(v=>v*.7),0,6)}}}));
prepAI()}
const camera=(eye,yaw,pit,fov,asp,roll=0)=>({eye,yaw,pit,fov,asp,roll});

/* som sintetizado */
let ac;
function noise(dur,vol,freq){if(!ac||vol<.01)return;const n=ac.sampleRate*dur|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=freq;g.gain.value=vol;s.connect(f).connect(g).connect(ac.destination);s.start()}
function beep(f,dur,vol=.08){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f;g.gain.value=vol;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+dur)}

const G=(nome,preco,dmg,rate,mag,res,rel,spr,auto,slot=1,n=1,scope=0,sy=.15)=>({nome,preco,dmg,rate,mag,res,rel,spr,auto,slot,n,scope,sy});
const GUNS={pistola:G('Pistola',0,30,.2,14,70,1.3,.012,0,2,1,0,.088),
smg:G('Submetralhadora',1500,24,.07,35,140,1.9,.026,1),
escopeta:G('Shotgun de bombeio',1800,17,.85,8,40,2.4,.07,0,1,9,0,.1),
auto12:G('Shotgun automática',2600,14,.3,10,50,2.7,.085,1,1,8),
carabina:G('Rifle carabina',2200,55,.28,15,60,2,.006,0),
rifle:G('Fuzil de assalto',2700,36,.095,30,120,2.2,.016,1),
bullpup:G('Fuzil bullpup',3100,33,.08,36,144,2.5,.013,1),
msg:G('MSG semiautomático',4200,85,.38,10,50,2.6,.003,0,1,1,1),
sniper:G('Rifle de precisão',4750,130,1.25,6,30,2.8,.001,0,1,1,1),
faca:G('Faca',0,70,.45,0,0,0,0,1,3),
bazuca:G('Bazuca',6500,180,1.6,1,5,3.1,.004,0,1,1,0,.15)};
const MOVE=Object.freeze({walk:5,sprint:8.4,crouch:2.3,aim:3.2,knife:5.8,accel:38,decel:46});
const give=id=>({id,mag:GUNS[id].mag,res:GUNS[id].res});
const hud=$('hud'),q=hud.getContext('2d');
let players=[],bots=[],score,round,state='menu',timer,bomb,diff=1,qtd=9,coop=0,endT=0,paused=true,siteT,tracers=[],parts=[],decals=[],feedL=[],banner='',bannerT=0,glow=0,lamp=[0,0,0];
function msg(t,d=2.5){banner=t;bannerT=d}
function feed(a,b,head){feedL.push({a,b,head,t:5});if(feedL.length>5)feedL.shift()}
function newPlayer(i){return{i,money:3000,he:1,fl:1,sm:1,helmet:0,inv:null,armor:0,hp:0,team:0,name:i?'Jogador 2':coop?'Jogador 1':'Você',k:{},mx:0,mz:0,kills:0}}
function newMatch(){if(mp=='c')return;buildMap();score=[0,0];round=0;players=[newPlayer(0)];if(coop)players.push(newPlayer(1));stats=[];vict=0;newRound();startIntro()}
function newRound(){round++;rk0=players.reduce((s,P)=>s+P.kills,0);rdmg=0;
const open=[];for(let z=1;z<9;z++)for(let x=1;x<W-1;x++)if(MAP[z][x]!='#'&&MAP[z][x]!='c')open.push({x:(x+.5)*S,z:(z+.5)*S});
players.forEach((P,i)=>{if(P.hp<=0||!P.inv){P.inv={2:give('pistola'),3:give('faca')};P.armor=0;P.helmet=0;P.sil=false;P.he=Math.max(P.he,1);P.fl=Math.max(P.fl,1);P.sm=Math.max(P.sm|0,1)}
for(const k in P.inv)P.inv[k]=give(P.inv[k].id);
Object.assign(P,{cur:P.inv[1]?1:2,x:T[i?1:2].x,z:T[i?1:2].z,y:0,vy:0,vx:0,vz:0,yaw:0,pit:0,hp:100,cool:0,reload:0,recoil:0,flash:0,hurt:0,plantT:0,hit:0,fired:false,fire:false,zoom:false,assist:touch&&i==0||P.assist,splat:[],dirT:0,swapT:0,eh:1.6,ads:0,rag:null,deadT:0,blind:0,throwT:0,sprint:false,sprintF:0})});
const mk=(p,team,i)=>({x:p.x,z:p.z,hp:100,team,name:(team?'Defensor ':'Aliado ')+(i+1),path:[],cool:1,see:0,yaw:team?0:Math.PI,want:team?0:Math.PI,repath:0,work:0,plant:0,walk:0,i,blind:0,flash:0,rag:null,hitT:0,coT:0,throwT:0,alertT:0,coverT:0,coverCD:0,strT:0,strD:0,hold:0,stT:0,sx:p.x,sz:p.z,mv:false,he:0,fl:0,mag:30,rl:0,ls:9,aim:0,burst:0,bi:0,pk:0,aiAcc:(i%2)/30});
siteT=pick([A,B]);
bots=[...[4,6,7].slice(0,3-coop).map((j,i)=>mk(T[j],0,i))];
for(let i=0;i<qtd;i++){const b=mk(i<4?D[i]:pick(open),1,i);b.home=(i+round)%2?A:B;bots.push(b)}
bots.forEach(b=>{b.he=Math.random()<AI[diff].nade*(b.team?.5:.6)?1:0;b.fl=Math.random()<AI[diff].nade*(b.team?.45:.6)?1:0});assignDefenders();siteTick=0;retakeT=0;
bomb=null;timer=120;endT=0;tracers=[];parts=[];decals=[];nades=[];rockets=[];smokes=[];booms=[];limbs=[];feedL=[];state='play';msg('Rodada '+round+' · plante a bomba em A ou B',4)}
function end(win,why){if(endT)return;endT=4.5;score[win?0:1]++;players.forEach(P=>P.money=Math.min(16000,P.money+(win?3250:2200)));stats.push({w:win,k:players.reduce((s,P)=>s+P.kills,0)-rk0,d:Math.round(rdmg),m:players[0].money});msg((win?'RODADA VENCIDA · ':'RODADA PERDIDA · ')+why,4.5)}

const solid=(x,z)=>barrel(x/S|0,z/S|0)&&(x%S)<1?1.15:height(cell(x,z));
const blocked=(x,z,r,y=0)=>[[-r,-r],[r,-r],[-r,r],[r,r]].some(([a,b])=>solid(x+a,z+b)>y+.3);
function move(e,dx,dz,y=0){if(!blocked(e.x+dx,e.z,.38,y))e.x+=dx;if(!blocked(e.x,e.z+dz,.38,y))e.z+=dz}
function ray(ox,oy,oz,dx,dy,dz,max=80){for(let t=0;t<max;t+=.12){const y=oy+dy*t;if(y<0||solid(ox+dx*t,oz+dz*t)>y)return t}return max}
function sees(a,ay,b,by){const dx=b.x-a.x,dy=by-ay,dz=b.z-a.z,d=Math.hypot(dx,dy,dz)||1;return ray(a.x,ay,a.z,dx/d,dy/d,dz/d,d)>=d-.15&&!smoked(a,b)}
function smoked(a,b){for(const m of smokes){if(m.t<1||m.t>18)continue;const vx=b.x-a.x,vz=b.z-a.z,l=vx*vx+vz*vz||1,u=Math.max(0,Math.min(1,((m.x-a.x)*vx+(m.z-a.z)*vz)/l));if(Math.hypot(a.x+vx*u-m.x,a.z+vz*u-m.z)<3)return true}return false}
function path(from,to){const id=(x,z)=>z*W+x,sx=from.x/S|0,sz=from.z/S|0,gx=to.x/S|0,gz=to.z/S|0,prev=new Map([[id(sx,sz),-1]]),Q=[[sx,sz]];let qi=0;
while(qi<Q.length){const [x,z]=Q[qi++];if(x==gx&&z==gz){const out=[];let k=id(x,z);while(prev.get(k)!=-1){out.unshift({x:(k%W+.5)*S,z:((k/W|0)+.5)*S});k=prev.get(k)}return out}
for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b,c=(MAP[Z]||'')[X];if(c&&c!='#'&&c!='c'&&!prev.has(id(X,Z))){prev.set(id(X,Z),id(x,z));Q.push([X,Z])}}}return[]}

/* ---------- sangue ---------- */
const rnd=(a=1)=>(Math.random()-.5)*2*a;
const red=()=>[.35+Math.random()*.3,.0,.01];
/* mancha irregular no plano de normal n */
function decal(x,y,z,n,r,grow=0){const pts=[],N=11;for(let i=0;i<N;i++)pts.push(r*(.55+Math.random()*(i%3?.5:1.1)));
decals.push({x,y,z,n,pts,s:grow?.15:1,grow,col:[.22+Math.random()*.15,0,.01]});if(decals.length>900)decals.shift()}
const floorSplat=(x,z,r,g)=>{if(!solid(x,z))decal(x,.03+Math.random()*.02,z,1,r,g)};
function bleed(x,y,z,dx,dz,amount){amount=amount*2.4|0;for(let i=0;i<amount;i++)parts.push({x,y:y+rnd(.15),z,vx:dx*(1+Math.random()*4)+rnd(2),vy:Math.random()*3.5,vz:dz*(1+Math.random()*4)+rnd(2),s:.03+Math.random()*.07,t:1.5,col:red()});
if(parts.length>particleLimit())parts.splice(0,parts.length-particleLimit());
/* jato na parede atrás do alvo */
for(let i=0;i<8;i++){const ax=dx+rnd(.25),az=dz+rnd(.25),ay=rnd(.2),d=ray(x,y,z,ax,ay,az,5);if(d>=5)continue;const hx=x+ax*d,hy=y+ay*d,hz=z+az*d;
if(hy<.1){floorSplat(hx,hz,.35);continue}
const px=x+ax*(d-.14),pz=z+az*(d-.14),nx=!solid(px,hz)||solid(px,hz)<hy;
if(nx&&Math.abs(ax)>.2){const X=ax>0?Math.floor(hx/S)*S:Math.ceil(hx/S)*S;if(Math.abs(X-hx)<.3)decal(X-Math.sign(ax)*.07,hy,hz,0,.4+Math.random()*.5)}
else{const Z=az>0?Math.floor(hz/S)*S:Math.ceil(hz/S)*S;if(Math.abs(Z-hz)<.3)decal(hx,hy,Z-Math.sign(az)*.07,2,.4+Math.random()*.5)}}
floorSplat(x+dx*.8+rnd(.6),z+dz*.8+rnd(.6),.2+Math.random()*.25)}
function screenBlood(P,n,big){for(let i=0;i<n;i++){const a=Math.random()*7,r=.28+Math.random()*.3;P.splat.push({x:.5+Math.cos(a)*r*1.1,y:.5+Math.sin(a)*r,r:(Math.random()*.035+.008)*big,t:2+Math.random(),d:Math.random()*.08})}if(P.splat.length>140)P.splat.splice(0,P.splat.length-140)}

function damage(v,d,by,head,src=by,force=1){if(v.hp<=0||endT)return;
const isP=players.includes(v);const dx=v.x-src.x,dz=v.z-src.z,l=Math.hypot(dx,dz)||1;
if(isP){if(head&&v.helmet)d*=.5;if(v.armor>0){d*=.5;v.armor=Math.max(0,v.armor-d*.6)}v.hurt=Math.min(1,v.hurt+.6);v.from=Math.atan2(src.x-v.x,src.z-v.z);v.dirT=1.2;screenBlood(v,14,2.4)}
if(!isP&&players.includes(by))rdmg+=Math.min(d,v.hp);v.hp-=d;if(!isP&&v.hp>0){v.mem={x:src.x,z:src.z,t:0};v.hitT=.6}bleed(v.x,head?1.65:1.2,v.z,dx/l,dz/l,head?30:14);
if(v.hp<=0){v.hp=0;v.rag=ragdoll(v,dx/l,dz/l,head,force);gore(v,d,force,dx/l,dz/l);if(isP){v.deadT=0;v.zoom=false}feed(by,v,head);bleed(v.x,1,v.z,dx/l,dz/l,90);
floorSplat(v.x+dx/l*.8,v.z+dz/l*.8,1.25,1);for(let i=0;i<7;i++)floorSplat(v.x+rnd(1.6),v.z+rnd(1.6),.7+Math.random()*1.1,1);(v.rag.sp=v.rag.sp||[]).push({j:head?1:2,t:head?3.5:2});
if(head){v.nohead=true;for(let i=0;i<7;i++)parts.push({x:v.x,y:1.7,z:v.z,vx:rnd(3)+dx/l*2,vy:2+Math.random()*3,vz:rnd(3)+dz/l*2,s:.1+Math.random()*.08,t:2.5,col:[.5,.08,.07],gib:1})}
noise(.25,.3/(1+l*.1),600);
players.forEach(P=>{if(Math.hypot(P.x-v.x,P.z-v.z)<5&&P!=v&&P.hp>0)screenBlood(P,head?26:12,1)});
if(players.includes(by)&&by!=v){by.money=Math.min(16000,by.money+300);by.kills++;by.hit=.45;by.head=head;beep(head?1500:880,.09)}}}

/* ---------- esqueleto e física de queda ---------- */
/* 0 cabeça 1 pescoço 2 pelve 3,4 ombros 5,6 cotovelos 7,8 mãos 9,10 quadris 11,12 joelhos 13,14 pés */
function visual(e){const a=renderAlpha,px=e.px??e.x,py=e.py??(e.y||0),pz=e.pz??e.z,pyaw=e.pyaw??e.yaw,ppit=e.ppit??(e.pit||0);return{x:px+(e.x-px)*a,y:py+((e.y||0)-py)*a,z:pz+(e.z-pz)*a,yaw:pyaw+adiff(e.yaw,pyaw)*a,pit:ppit+((e.pit||0)-ppit)*a}}
function pose(e){const v=visual(e),cr=e.cr||0,w=e.hp>0?Math.sin(e.walk||0)*.28:0,h=cr*.45,base=v.y||0;
const L=[[0,1.72-h,cr*.12],[0,1.5-h,cr*.08],[0,.94-h*.8,-cr*.1],[-.29,1.43-h,cr*.06],[.29,1.43-h,cr*.06],[-.37,1.14-h,.14],[.34,1.14-h,.2],[-.17,1.17-h,.46],[.04,1.19-h,.62],
[-.15,.9-h*.8,-cr*.1],[.15,.9-h*.8,-cr*.1],[-.17,.5-h*.3,w*.6+.04+cr*.3],[.17,.5-h*.3,-w*.6+.04+cr*.3],[-.18,.08,w-cr*.1],[.18,.08,-w-cr*.1]];
const c=Math.cos(v.yaw),s=Math.sin(v.yaw);return L.map(([x,y,z])=>[v.x+x*c+z*s,base+y,v.z-x*s+z*c])}
const BONES=[[0,1],[1,2],[1,3],[1,4],[3,4],[3,2],[4,2],[3,5],[5,7],[4,6],[6,8],[2,9],[2,10],[9,10],[9,11],[11,13],[10,12],[12,14],[3,9],[4,10],[1,9],[1,10],[0,3],[0,4]];
const SOFT=[[0,2],[9,13],[10,14],[11,12],[13,14],[3,7],[4,8],[0,11],[0,12]];
function ragdoll(v,dx,dz,head,force){const yaw=players.includes(v)?v.yaw+Math.PI:v.yaw,J=pose({x:v.x,z:v.z,y:v.y,yaw,walk:v.walk,cr:v.cr,hp:0});
const dist=(a,b)=>Math.hypot(J[a][0]-J[b][0],J[a][1]-J[b][1],J[a][2]-J[b][2]);
return{t:0,p:J,o:J.map((p,i)=>{const hi=p[1]/1.7,k=(.025+hi*hi*.09+(head&&i==0?.14:0)+(i==1||i==3||i==4?.025:0))*force;return[p[0]-dx*k+rnd(.015),p[1]-.02*force*hi-(force>1.5?.07:0),p[2]-dz*k+rnd(.015)]}),
c:[...BONES.map(([a,b])=>[a,b,dist(a,b),1]),...SOFT.map(([a,b])=>[a,b,dist(a,b)*.65,0])]}}
/* ---------- desmembramento ---------- */
const LIMBS={la:[3,5,7],ra:[4,6,8],ll:[9,11,13],rl:[10,12,14]};
function sever(v,k,dx,dz,force){const r=v.rag;if(!r||(r.cut&&r.cut[k]))return;r.cut=r.cut||{};r.cut[k]=1;
const ids=LIMBS[k],P=ids.map(i=>r.p[i].slice()),kk=(.05+Math.random()*.06)*force*.7,dd=(a,b)=>Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1],P[a][2]-P[b][2]);
limbs.push({t:0,k,team:v.team,p:P,o:P.map(p=>[p[0]-dx*kk+rnd(.03),p[1]-.03-Math.random()*.05,p[2]-dz*kk+rnd(.03)]),c:[[0,1,dd(0,1),1],[1,2,dd(1,2),1],[0,2,dd(0,2)*.7,0]]});
if(limbs.length>40)limbs.shift();
r.c=r.c.filter(([a,b])=>!(ids[1]==a||ids[2]==a||ids[1]==b||ids[2]==b));
(r.sp=r.sp||[]).push({j:ids[0],t:2.4});
bleed(P[0][0],P[0][1],P[0][2],dx,dz,28);floorSplat(P[0][0]+dx*.6,P[0][2]+dz*.6,.5,1);
for(let i=0;i<5;i++)parts.push({x:P[0][0],y:P[0][1],z:P[0][2],vx:dx*2+rnd(2.5),vy:1.5+Math.random()*3,vz:dz*2+rnd(2.5),s:.08+Math.random()*.07,t:2.5,col:[.5,.04,.05],gib:1});
noise(.12,.12,700)}
function gore(v,d,force,dx,dz){if(!dism||!v.rag)return;
const n=force>2?2+(Math.random()*3|0):force>1.5?(Math.random()<.65?1+(Math.random()<.4?1:0):0):(Math.random()<(d>90?.4:.14)?1:0);
const ks=Object.keys(LIMBS).sort(()=>Math.random()-.5);for(let i=0;i<Math.min(n,4);i++)sever(v,ks[i],dx,dz,force)}
function ragStep(r){if(r.t>6)return;r.t+=1/60;
r.p.forEach((p,i)=>{const o=r.o[i],vx=(p[0]-o[0])*.992,vy=(p[1]-o[1])*.992,vz=(p[2]-o[2])*.992;r.o[i]=p.slice();p[0]+=vx;p[1]+=vy-9.8/3600;p[2]+=vz});
for(let it=0;it<5;it++){for(const [a,b,len,hard] of r.c){const p=r.p[a],q2=r.p[b],dx=q2[0]-p[0],dy=q2[1]-p[1],dz=q2[2]-p[2],d=Math.hypot(dx,dy,dz)||1;if(!hard&&d>=len)continue;const k=(d-len)/d*.5;p[0]+=dx*k;p[1]+=dy*k;p[2]+=dz*k;q2[0]-=dx*k;q2[1]-=dy*k;q2[2]-=dz*k}
r.p.forEach((p,i)=>{const rad=i==0?.17:.1,o=r.o[i];if(solid(p[0],p[2])>p[1]+.25){if(solid(o[0],p[2])<=p[1]+.25)p[0]=o[0];else if(solid(p[0],o[2])<=p[1]+.25)p[2]=o[2];else{p[0]=o[0];p[2]=o[2]}}
const f=solid(p[0],p[2])+rad;if(p[1]<f){p[1]=f;o[0]+=(p[0]-o[0])*.25;o[2]+=(p[2]-o[2])*.25}})}}

/* ---------- granadas ---------- */
let nades=[],booms=[],limbs=[],ragAcc=0,rockets=[],smokes=[];
function throwNade(P,type){if(mp=='c'){if(P==players[0])act('g'+type);return}if((paused&&mp!='h')||P.hp<=0||P.throwT>0||!P[type])return;P[type]--;P.throwT=.8;
const dx=-Math.sin(P.yaw)*Math.cos(P.pit),dy=Math.sin(P.pit),dz=-Math.cos(P.yaw)*Math.cos(P.pit);
nades.push({x:P.x+dx*.4,y:P.y+P.eh,z:P.z+dz*.4,vx:dx*15,vy:dy*15+3.5,vz:dz*15,t:type=='he'?1.7:type=='sm'?1.2:1.4,type,by:P});noise(.12,.15,3000)}
function boom(n){if(n.type=='sm'){smokes.push({x:n.x,y:Math.max(.3,n.y),z:n.z,t:0});noise(.3,.3,800);return}const he=n.type=='he',y=Math.max(.3,n.y);booms.push({x:n.x,y,z:n.z,t:0,he,big:n.big});glow=n.big?9:he?5:7;lamp=[n.x,y+.5,n.z];
const near=Math.min(...players.map(P=>Math.hypot(P.x-n.x,P.z-n.z)));noise(he?1.4:.5,Math.max(.15,.9-near*.025),he?420:5000);if(!he)beep(2800,.5,.03);
for(const e of[...bots,...players]){if(e.hp<=0)continue;const d=Math.hypot(e.x-n.x,e.z-n.z),ey=(e.y||0)+1.2;if(d>(he?(n.big?9.5:7.5):20)||!sees(n,y+.3,e,ey))continue;
const bt=n.by.team||0,own=e==n.by,foe=e.team!=bt;
if(he){if(foe||own){const dm=(n.big?260:200)*(1-d/(n.big?9.8:7.8))*(own?.5:1);damage(e,dm,n.by,false,n,2.6);e.alert={x:n.x,z:n.z}}}
else if(players.includes(e)){if(!foe&&!own&&!players.includes(n.by))continue;const a=Math.atan2(-(n.x-e.x),-(n.z-e.z)),face=Math.cos(a-e.yaw);e.blind=(face>.2?3.2:1)*(1-d/24)}else e.blind=(foe?4.5:1)*(1-d/28)}
if(he){floorSplat;decals.push({x:n.x,y:.045,z:n.z,n:1,pts:Array.from({length:11},()=>1+Math.random()*.8),s:1,col:[.05,.04,.03]});
for(let i=0;i<(n.big?(gq>1?240:140):gq>1?130:70);i++)parts.push({x:n.x,y,z:n.z,vx:rnd(9),vy:Math.random()*9,vz:rnd(9),s:.03+Math.random()*.09,t:.4+Math.random(),col:i<35?[2,1+Math.random(),.2]:theme.ground.map(v=>v*.6),dust:1})}}
function nadeStep(dt){for(const n of nades){n.t-=dt;n.vy-=14*dt;
for(const a of['x','z','y']){const old=n[a];n[a]+=n['v'+a]*dt;if(n.y<solid(n.x,n.z)+.1){n[a]=old;if(Math.abs(n['v'+a])>1.5)beep(2000,.02,.02);n['v'+a]*=-.45;if(a=='y'){n.vx*=.7;n.vz*=.7}}}
if(n.t<=0)boom(n)}nades=nades.filter(n=>n.t>0);booms.forEach(b=>b.t+=dt);booms=booms.filter(b=>b.t<.5)}

function fireRocket(P){const dx=-Math.sin(P.yaw)*Math.cos(P.pit),dy=Math.sin(P.pit),dz=-Math.cos(P.yaw)*Math.cos(P.pit),y0=P.y+P.eh-.12;
rockets.push({x:P.x+dx*.5,y:y0+dy*.5,z:P.z+dz*.5,dx,dy,dz,v:34,t:4,by:P,type:'he'});P.recoil=1.6;P.pit=Math.min(1.4,P.pit+.05);P.flash=.09;glow=3;lamp=[P.x+dx,P.y+P.eh,P.z+dz];noise(.9,.6,700);noise(.3,.3,3500);hear(P.x,P.z,0,45);
for(let i=0;i<16;i++)parts.push({x:P.x-dx*.6,y:y0-.1,z:P.z-dz*.6,vx:-dx*(2+Math.random()*3)+rnd(1.5),vy:Math.random()*1.5,vz:-dz*(2+Math.random()*3)+rnd(1.5),s:.1+Math.random()*.12,t:.6+Math.random()*.5,col:[.75,.75,.72],dust:1})}
function rocketStep(dt){for(const r of rockets){r.t-=dt;let left=r.v*dt,hit=r.t<=0;
while(left>0&&!hit){const s=Math.min(.45,left);left-=s;const h=ray(r.x,r.y,r.z,r.dx,r.dy,r.dz,s);if(h<s){r.x+=r.dx*h;r.y+=r.dy*h;r.z+=r.dz*h;hit=true;break}
r.x+=r.dx*s;r.y+=r.dy*s;r.z+=r.dz*s;if(r.y<.1||r.y>12){r.y=Math.max(.1,r.y);hit=true;break}
for(const b of bots)if(b.hp>0&&b.team!=(r.by.team||0)&&Math.hypot(b.x-r.x,b.z-r.z)<.7&&r.y<2.1){hit=true;break}}
if(parts.length<particleLimit()){parts.push({x:r.x-r.dx*.7,y:r.y-r.dy*.7,z:r.z-r.dz*.7,vx:rnd(.4),vy:.3+Math.random()*.5,vz:rnd(.4),s:.14+Math.random()*.1,t:.7+Math.random()*.4,col:[.62,.62,.6],dust:1});
parts.push({x:r.x-r.dx*.5,y:r.y-r.dy*.5,z:r.z-r.dz*.5,vx:0,vy:0,vz:0,s:.09,t:.16,col:[2.2,1.3,.3],dust:1})}
if(hit){r.dead=1;boom({x:r.x,y:Math.max(.3,r.y),z:r.z,type:'he',by:r.by,big:1})}}
rockets=rockets.filter(r=>!r.dead)}
function shoot(P){const w=P.inv[P.cur],g=GUNS[w.id];if(P.cool>0||P.reload>0||P.hp<=0)return;
if(w.id!='faca'&&w.mag<=0){startReload(P);return}P.cool=g.rate;
if(w.id=='bazuca'){w.mag--;P.sprint=false;fireRocket(P);if(w.res>0)startReload(P);return}const ey=P.y+P.eh,sil=P.sil&&canSil(w.id);P.sprint=false;
if(w.id!='faca'&&parts.length<particleLimit())parts.push({x:P.x+Math.cos(P.yaw)*.25,y:ey-.15,z:P.z-Math.sin(P.yaw)*.25,vx:Math.cos(P.yaw)*(1.6+Math.random())+rnd(.4),vy:1.8+Math.random(),vz:-Math.sin(P.yaw)*(1.6+Math.random())+rnd(.4),s:.028,t:1.4,col:[1.1,.8,.25],dust:1,sh:1});
if(w.id=='faca'){noise(.1,.15,3000)}else{w.mag--;const big=g.scope||g.n>1;if(sil)noise(.1,.12,900);else{noise(big?.6:.2,big?1:.85,big?900:2600);noise(.06,.45,7000);noise(big?.5:.3,.8,260);P.flash=.055;glow=1;lamp=[P.x-Math.sin(P.yaw),ey,P.z-Math.cos(P.yaw)];for(let i=0;i<(g.scope?0:gq>1?4:1);i++)parts.push({x:P.x-Math.sin(P.yaw)*.8,y:ey-.1,z:P.z-Math.cos(P.yaw)*.8,vx:rnd(.3)-Math.sin(P.yaw)*.8,vy:.3+Math.random()*.4,vz:rnd(.3)-Math.cos(P.yaw)*.8,s:.08+Math.random()*.06,t:.5,col:[.7,.7,.7],dust:1,fl:1})}}
const spr=g.spr*(P.moving?2:1)*(P.cr?.6:1)*(P.ads>.7?(g.n>1?.75:.3):g.scope?25:1)+P.recoil*.012*(P.ads>.7?.6:1)*(P.cr?.7:1);
/* assistência de mira para quem joga sem mouse */
let ayaw=P.yaw,apit=P.pit;
if(P.assist){let best=.16;for(const b of bots){if(!b.team||b.hp<=0)continue;const d=Math.hypot(b.x-P.x,b.z-P.z),a=Math.atan2(-(b.x-P.x),-(b.z-P.z)),diffA=Math.abs(Math.atan2(Math.sin(a-P.yaw),Math.cos(a-P.yaw)));if(diffA<best&&sees(P,ey,b,1.2)){best=diffA;ayaw=a;apit=Math.atan2(1.2-ey,d)}}}
for(let n=0;n<g.n;n++){
const yaw=ayaw+rnd(spr),pit=apit+rnd(spr);
const dx=-Math.sin(yaw)*Math.cos(pit),dy=Math.sin(pit),dz=-Math.cos(yaw)*Math.cos(pit);
const max=w.id=='faca'?2.3:80;let best=ray(P.x,ey,P.z,dx,dy,dz,max),hit=null,head=false;
for(const b of bots){if(!b.team||b.hp<=0)continue;const rx=b.x-P.x,rz=b.z-P.z,h2=dx*dx+dz*dz,t=(rx*dx+rz*dz)/h2;
if(t<0||t>best)continue;const off=Math.hypot(P.x+dx*t-b.x,P.z+dz*t-b.z),y=ey+dy*t;
const top=1.98-(b.cr?.45:0);if(off<.5&&y>0&&y<top){best=t;hit=b;head=y>top-.48&&off<.3}}
if(hit){damage(hit,g.dmg*(head?3:1)*(sil?.9:1),P,head,P,g.n>1||g.scope?1.7:1);if(hit.hp>0){P.hit=.2;P.head=head;beep(600,.03,.05)}hit.alert={x:P.x,z:P.z}}
else if(w.id!='faca'&&best<max){const x=P.x+dx*(best-.15),y=ey+dy*(best-.15),z=P.z+dz*(best-.15);for(let i=0;i<(gq>1?9:4);i++)parts.push({x,y,z,vx:rnd(1.8),vy:Math.random()*2.4,vz:rnd(1.8),s:.03,t:.4,col:i%3?[.75,.62,.44]:[2.4,1.6,.5],dust:1});
if(gq>0){const hy=ey+dy*(best-.03),fl=hy<.06;decals.push({x:P.x+dx*(best-.03),y:fl?.04:hy,z:P.z+dz*(best-.03),n:fl?1:Math.abs(dx)>Math.abs(dz)?0:2,pts:Array.from({length:8},()=>.04+Math.random()*.035),s:1,col:[.04,.04,.045]});if(decals.length>900)decals.shift();
parts.push({x,y,z,vx:rnd(.5),vy:.4+Math.random()*.6,vz:rnd(.5),s:.12,t:.5,col:[.7,.65,.55],dust:1})}}
if(w.id!='faca'&&n<3)tracers.push({x:P.x+Math.cos(yaw)*.2+dx*1.2,y:ey-.15+dy*1.2,z:P.z-Math.sin(yaw)*.2+dz*1.2,dx,dy,dz,max:best,d:0,t:.5})}
if(w.id!='faca'){const kk=w.id=='sniper'?.1:g.n>1?.05:g.scope?.06:.016;P.recoil=Math.min(2,P.recoil+(g.n>1?1.5:.5));P.pit=Math.min(1.4,P.pit+kk*(P.ads>.7?.7:1)*(.8+Math.random()*.4));P.yaw+=(Math.random()-.5)*kk*.6}else P.recoil=1;
hear(P.x,P.z,0,w.id=='faca'?5:sil?6:(g.scope||g.n>1)?36:26)}
const canSil=id=>!['faca','escopeta','auto12','sniper','bazuca'].includes(id);
function startReload(P){if(mp=='c'){if(P==players[0]){act('r');const g=GUNS[P.inv[P.cur].id];if(g.mag&&P.reload<=0)P.reload=g.rel}return}const w=P.inv[P.cur],g=GUNS[w.id];if(P.hp>0&&P.reload<=0&&g.mag&&w.mag<g.mag&&w.res>0){P.reload=g.rel;P.zoom=false;beep(200,.05)}}
function swap(P,s){if(mp=='c'){if(P==players[0]&&P.inv[s]&&P.cur!=s){P.cur=s;P.swapT=.3;P.reload=0;act('s'+s)}return}if(P.inv[s]&&P.cur!=s){P.cur=s;P.reload=0;P.cool=.3;P.swapT=.3;P.zoom=false}}
const ORD=[1,4,2,3],cycle=P=>{const o=ORD.filter(s=>P.inv[s]),i=o.indexOf(P.cur);swap(P,o[(i+1)%o.length])};
const equip=(P,id)=>{const s=!P.inv[1]?1:!P.inv[4]?4:P.cur==4?4:1;P.inv[s]=give(id);P.cur=s;P.reload=0;P.zoom=false};

/* ---------- IA dos bots ----------
   Visão com campo de visão, audição, memória do último local visto, strafe, cobertura quando ferido,
   granadas, postos de defesa, escolta dos aliados e retomada coordenada da bomba. */
const AI=[
{react:.9,fov:.85,acc:.2,turn:4,cool:.7,mem:3,nade:.25,strafe:.35,lead:.4,settle:.8},
{react:.6,fov:1,acc:.32,turn:6.5,cool:.48,mem:5,nade:.5,strafe:.6,lead:.7,settle:1.3},
{react:.35,fov:1.15,acc:.46,turn:10,cool:.3,mem:8,nade:.75,strafe:.9,lead:1,settle:2}];
const adiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const dst=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const walk=(x,z)=>{const c=(MAP[z]||'')[x];return!!c&&c!='#'&&c!='c'};
let OPEN=[],CA,CB,SP={},siteTick=0,retakeT=0;
const siteCenter=a=>({x:a.reduce((t,s)=>t+s.x,0)/a.length,z:a.reduce((t,s)=>t+s.z,0)/a.length});
/* células livres do mapa com a direção mais aberta (para saber para onde olhar) */
function prepAI(){OPEN=[];MAP.forEach((r,z)=>[...r].forEach((c,x)=>{if(!walk(x,z))return;const X=(x+.5)*S,Z=(z+.5)*S;let bd=0,best=0;
for(let i=0;i<16;i++){const a=i*.3927,dx=Math.sin(a),dz=Math.cos(a);let t=0;while(t<24&&solid(X+dx*t,Z+dz*t)<1.6)t+=.5;if(t>bd){bd=t;best=a}}OPEN.push({x:X,z:Z,dir:best})}));
CA=siteCenter(A);CB=siteCenter(B);SP={}}
function snap(p){const cx=p.x/S|0,cz=p.z/S|0;for(let r=0;r<6;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!=r)continue;if(walk(cx+a,cz+b))return{x:(cx+a+.5)*S,z:(cz+b+.5)*S,dir:p.dir||0}}return p}
/* o caminho em linha reta está livre para um corpo de bot? */
function lineOK(a,x,z){const dx=x-a.x,dz=z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.5);for(let i=1;i<=n;i++)if(blocked(a.x+dx*i/n,a.z+dz*i/n,.42))return false;return true}
/* n postos espalhados em volta de um ponto, preferindo os que enxergam o ponto */
function makePosts(c,n,r0,r1){const cand=OPEN.filter(o=>{const d=dst(o,c);return d>r0&&d<r1}).map(o=>({o,sc:(sees(o,1.6,c,.8)?1:0)+Math.random()*1.2})).sort((a,b)=>b.sc-a.sc).map(v=>v.o),out=[];
for(const o of cand){if(out.length>=n)break;if(out.every(p=>dst(p,o)>3.2))out.push(o)}
const f=snap(c);while(out.length<n)out.push(out[out.length%Math.max(1,out.length)]||f);return out}
function sitePosts(){const k=siteT==A?'A':'B';return SP[k]||(SP[k]=makePosts(k=='A'?CA:CB,6,2.5,11))}
function assignDefenders(){SP={};const g=[[],[]];bots.filter(b=>b.team).forEach(b=>g[b.home==A?0:1].push(b));
[CA,CB].forEach((c,k)=>{const posts=makePosts(c,g[k].length,2.5,12);g[k].forEach((b,j)=>{b.role=j%4==3?'lurk':'hold';
if(b.role=='lurk'){const m=OPEN.filter(o=>o.z>14&&o.z<40);b.post=pick(m)}else b.post=posts[j];
b.lookBase=Math.random()<.5?b.post.dir:Math.atan2(c.x-b.post.x,c.z-b.post.z)})})}
/* ouvir: tiro, passos correndo, explosões */
function hear(x,z,team,r){for(const b of bots){if(b.hp<=0||b.team==team)continue;const d=Math.hypot(b.x-x,b.z-z);if(d<r&&(d<r*.5||Math.random()<.7)){b.alert={x:x+rnd(d*.06),z:z+rnd(d*.06)};b.alertT=6}}}
/* avisar os companheiros próximos que um inimigo foi visto */
function callout(b,t){for(const o of bots){if(o==b||o.hp<=0||o.team!=b.team)continue;if(dst(o,b)<26&&!(o.mem&&o.mem.t<1.5)){o.mem={x:t.x,z:t.z,t:.6};o.alert={x:t.x,z:t.z};o.alertT=5}}}
const turn=(b,w,rate,dt)=>{b.yaw+=Math.max(-rate*dt,Math.min(rate*dt,adiff(w,b.yaw)))};
/* para onde olhar parado: último inimigo visto, barulho ou varredura do setor */
function glance(b,base){const m=b.mem&&b.mem.t<2?b.mem:b.alert;if(m)return Math.atan2(m.x-b.x,m.z-b.z);return base+Math.sin(performance.now()/1000*.8+b.i*2.1)*.8}
/* anda até o objetivo: caminho suavizado, separação entre bots, destravar */
function goTo(b,goal,sp,dt){const g=snap(goal),gd=Math.hypot(g.x-b.x,g.z-b.z);b.gd=gd;if(gd<.5)return gd;
b.repath-=dt;if(b.repath<=0||!b.pg||dst(b.pg,g)>1.5){b.repath=.8+Math.random()*.8;b.pg=g;b.path=path(b,g)}
while(b.path.length>1&&lineOK(b,b.path[1].x,b.path[1].z))b.path.shift();
const n=b.path[0]||(lineOK(b,g.x,g.z)?g:null);if(!n)return gd;
const dx=n.x-b.x,dz=n.z-b.z,d=Math.hypot(dx,dz);if(d<.3&&b.path.length){b.path.shift();return gd}
let vx=dx/(d||1),vz=dz/(d||1);
for(const o of[...bots,...players]){if(o==b||o.hp<=0)continue;const ox=b.x-o.x,oz=b.z-o.z,od=Math.hypot(ox,oz);if(od<1.3&&od>.01){vx+=ox/od*(1.3-od)*1.2;vz+=oz/od*(1.3-od)*1.2}}
const l=Math.hypot(vx,vz)||1;vx/=l;vz/=l;
if(b.nudge>0){b.nudge-=dt;vx=b.nx;vz=b.nz}
const k=cell(b.x,b.z)=='~'?.72:1;move(b,vx*sp*k*dt,vz*sp*k*dt);b.want=Math.atan2(vx,vz);b.mv=true;b.walk+=dt*sp*2.8;
b.stT+=dt;if(b.stT>1){if(Math.hypot(b.x-b.sx,b.z-b.sz)<.5){const a=Math.random()*6.28;b.nudge=.5;b.nx=Math.cos(a);b.nz=Math.sin(a);b.repath=0}b.sx=b.x;b.sz=b.z;b.stT=0}
return gd}
/* ponto livre onde o bot não aparece para o alvo */
function findCover(b,t){let best=null,bd=1e9;for(const o of OPEN){const d=dst(o,b);if(d>14||d<2||sees(o,1.6,t,1.1))continue;const sc=d+(dst(o,t)<d?8:0);if(sc<bd){bd=sc;best=o}}return best}
/* lança granada em (tx,tz) se houver linha livre acima das paredes */
function botNade(b,tx,tz,type){const d=Math.hypot(tx-b.x,tz-b.z);if(d<5||d>26||!b[type]||b.throwT>0||b.hp<=0||endT)return false;
const ux=(tx-b.x)/d,uz=(tz-b.z)/d;if(ray(b.x,2.4,b.z,ux,0,uz,d)<d-.5)return false;
b[type]--;b.throwT=1.5;const vy=5.5,t=(vy+Math.sqrt(vy*vy+4*7*1.6))/14,vh=d*.95/t;
nades.push({x:b.x+ux*.4,y:1.6,z:b.z+uz*.4,vx:ux*vh,vy,vz:uz*vh,t:type=='he'?1.7:1.4,type,by:b});noise(.12,.12,3000);return true}
/* quem está mais perto da bomba desarma; os outros cobrem de postos que enxergam a bomba */
function retake(){const d=bots.filter(b=>b.team&&b.hp>0).sort((p,q)=>dst(p,bomb)-dst(q,bomb)),n=bomb.posts.length;
d.forEach((b,i)=>{b.job=i?'cover':'defuse';if(i&&!b.bp)b.bp=bomb.posts[(n-i%n)%n]})}
function chooseSite(){const hs=players.filter(P=>P.hp>0);if(!hs.length)return;const P=hs[0];if(dst(P,T[2])<9)return;const da=dst(P,CA),db=dst(P,CB);
if(siteT==A&&db<da-6)siteT=B;else if(siteT==B&&da<db-6)siteT=A}

function botAI(b,dt){if(b.hp<=0)return;const A_=AI[diff];if(hitman&&b.tg)return hmTarget(b,dt);
b.ls+=dt;b.rl-=dt;b.flash-=dt;b.cool-=dt;b.hitT-=dt;b.coT-=dt;b.throwT-=dt;b.alertT-=dt;b.coverCD-=dt;if(b.alertT<=0)b.alert=null;
if(b.mem){b.mem.t+=dt;if(b.mem.t>A_.mem)b.mem=null}
b.mv=false;
if(b.blind>0){b.blind-=dt;b.see=0;b.cr=false;return}
/* quem eu enxergo? precisa estar no cone de visão, perto, atirando ou já estar sendo seguido */
const foes=(b.team?[...players,...bots.filter(o=>!o.team)]:bots.filter(o=>o.team)).filter(o=>o.hp>0);
let tgt=null,td=99;const vis=[];
for(const f of foes){const d=Math.hypot(f.x-b.x,f.z-b.z);if(d>45)continue;const ang=Math.abs(adiff(Math.atan2(f.x-b.x,f.z-b.z),b.yaw));
const noticed=b.see>0||ang<A_.fov||d<5.5||(f.flash>0&&d<32)||(b.mem&&b.mem.t<1.5&&dst(b.mem,f)<7);
if(noticed&&sees(b,1.6,f,(f.y||0)+(f.cr?.8:1.1)))vis.push([f,d])}
for(const [f,d] of vis)if(d<td){td=d;tgt=f}
if(b.tgt&&b.tgt.hp>0){const k=vis.find(v=>v[0]==b.tgt);if(k&&k[1]<td*1.4){tgt=k[0];td=k[1]}}

if(tgt){
b.tgt=tgt;b.work=0;b.plant=0;const was=b.see>0;b.see+=dt;b.mem={x:tgt.x,z:tgt.z,t:0};
if(b.coT<=0){b.coT=3;callout(b,tgt)}
const dtv=Math.max(dt,.001);if(b.tp&&b.tp.o==tgt){const k=Math.min(1,dtv*6);b.tp.vx+=((tgt.x-b.tp.x)/dtv-b.tp.vx)*k;b.tp.vz+=((tgt.z-b.tp.z)/dtv-b.tp.vz)*k}else b.tp={o:tgt,vx:0,vz:0};b.tp.x=tgt.x;b.tp.z=tgt.z;
const lead=A_.lead*Math.min(.35,td/90),want=Math.atan2(tgt.x+b.tp.vx*lead-b.x,tgt.z+b.tp.vz*lead-b.z);turn(b,want,A_.turn*(was?1:.8),dt);const err=Math.abs(adiff(want,b.yaw));
const reacq=!was&&b.ls<3;b.ls=0;b.aim=b.hitT>0?Math.max(0,b.aim-dt*1.5):Math.min(1,b.aim+dt*A_.settle);
const react=A_.react*(1+td/50)*(b.alertT>0||b.hitT>0?.55:1)*(reacq?.55:1);
if((b.hp<35||(b.rl>.8&&td>6))&&!(b.coverT>0)&&b.coverCD<=0){const c=findCover(b,tgt);b.coverCD=10;if(c){b.cover=c;b.coverT=4+Math.random()*2}}
b.strT-=dt;if(b.strT<=0){b.pk=!b.pk;if(b.pk){b.strT=.35+Math.random()*.55;b.strD=Math.random()<A_.strafe?(Math.random()<.5?-1:1):0;b.crch=false}else{b.strT=.5+Math.random()*.7;b.strD=0;b.crch=td>9&&Math.random()<.5}}
b.cr=!!b.crch;
if(b.coverT>0&&b.cover&&dst(b,b.cover)>.8){b.coverT-=dt;goTo(b,b.cover,3.8,dt);b.want=want;b.cr=false}
else if(b.strD){const sx=Math.cos(want)*b.strD,sz=-Math.sin(want)*b.strD;if(blocked(b.x+sx*.8,b.z+sz*.8,.4))b.strD=-b.strD;else{move(b,sx*2.3*dt,sz*2.3*dt);b.mv=true;b.walk+=dt*6}}
if(b.see>react&&b.cool<=0&&b.rl<=0&&err<.4&&(!b.strD||td<7)){if(b.burst<=0){b.burst=td>18?1+(Math.random()*2|0):3+(Math.random()*3|0);b.bi=0}b.burst--;b.bi++;b.cool=b.burst>0?A_.cool*.55+Math.random()*.08:A_.cool*2+Math.random()*.4;if(--b.mag<=0){b.mag=30;b.rl=[2.6,2.2,1.8][diff];b.burst=0}b.flash=.07;noise(.2,.9/(1+td*.08),2200);noise(.35,.7/(1+td*.08),400);hear(b.x,b.z,b.team,22);
const dx=(tgt.x-b.x)/td,dz=(tgt.z-b.z)/td;tracers.push({x:b.x+dx*.9,y:1.22,z:b.z+dz*.9,dx,dy:0,dz,max:td-.9,d:0,t:.5});
const isP=players.includes(tgt),poor=1-Math.min(.5,err*1.5);
let ch=A_.acc*(1-Math.min(.6,td/60))*poor*(.55+.45*b.aim)*(1-.07*Math.min(b.bi-1,5));if(b.mv)ch*=.8;else if(b.cr)ch*=1.2;
if(isP&&tgt.moving)ch*=tgt.sprint?.55:.75;if(isP&&tgt.cr)ch*=.7;if(!b.team)ch=.32*poor*(.6+.4*b.aim)*(b.mv?.85:1);
const crowd=Math.min(1,7/qtd);
if(Math.random()<ch)damage(tgt,isP?(6+Math.random()*[6,10,15][diff])*crowd:12+Math.random()*(b.team?14*crowd:28),b,Math.random()<.03+.12*b.aim*A_.acc)}
else if(td>9&&td<22&&b.see>react+.4&&Math.random()<dt*.3){if(!botNade(b,tgt.x,tgt.z,'he'))botNade(b,tgt.x,tgt.z,'fl')}
return}

/* sem alvo: o olhar demora a perder o inimigo */
b.see=Math.max(0,b.see-dt*1.5);b.tgt=null;b.cr=false;b.aim=0;b.burst=0;if(b.mag<18&&b.rl<=0){b.rl=2;b.mag=30}
if(b.team&&b.mem&&b.mem.t>.6&&b.mem.t<3&&Math.random()<dt*.5){if(!botNade(b,b.mem.x,b.mem.z,'he'))botNade(b,b.mem.x,b.mem.z,'fl')}
if(b.coverT>0&&b.cover){b.coverT-=dt;if(dst(b,b.cover)>.8)goTo(b,b.cover,3.8,dt);else{b.cr=true;b.want=glance(b,b.yaw)}turn(b,b.want,A_.turn,dt);return}
if(b.team)defender(b,dt,A_);else ally(b,dt,A_);
turn(b,b.want,A_.turn*.8,dt)}

function defender(b,dt,A_){
if(bomb){const gd=dst(b,bomb);
if(b.job=='defuse'||timer<14){
if(gd>7&&gd<18&&b.fl&&Math.random()<dt*.6)botNade(b,bomb.x,bomb.z,'fl');
if(gd>8&&gd<20&&b.he&&Math.random()<dt*.4)botNade(b,bomb.x,bomb.z,'he');
goTo(b,bomb,3.8,dt);
if(gd<2){b.work+=dt;b.cr=true;if(b.work>8)end(false,'a bomba foi desarmada')}else b.work=0}
else{b.work=0;goTo(b,b.bp||bomb,3.4,dt);if(!b.mv)b.want=glance(b,Math.atan2(bomb.x-b.x,bomb.z-b.z))}
return}
const a=b.alert;
if(a&&(b.role=='lurk'||dst(a,b.post)<14)){const o=((b.i%3)-1)*3.2;goTo(b,{x:a.x+o,z:a.z-o},2.9,dt);if(dst(a,b)<4.8){b.alert=null;b.hold=2.5}return}
if(b.hold>0){b.hold-=dt;b.want=glance(b,b.yaw);return}
if(b.role=='lurk'&&b.mem&&b.hp>40){goTo(b,b.mem,2.9,dt);return}
goTo(b,b.post,2.8,dt);if(!b.mv)b.want=glance(b,b.lookBase)}

function ally(b,dt,A_){
const hs=players.filter(P=>P.hp>0);
if(bomb){/* protege a bomba de postos com visão dela, olhando para a entrada provável */
const p=bomb.posts[b.i%bomb.posts.length];goTo(b,p,3.2,dt);
if(!b.mv){b.cr=b.i%2==0;b.want=glance(b,Math.atan2(bomb.entry.x-b.x,bomb.entry.z-b.z))}return}
/* apoia quem acabou de ver o inimigo */
if(b.mem&&b.mem.t<2.5&&b.hp>45&&dst(b.mem,b)<16){goTo(b,b.mem,3.2,dt);return}
const c=siteT==A?CA:CB,near=hs.length?hs.reduce((m,P)=>dst(P,b)<dst(m,b)?P:m):null;
const push=!hs.length||timer<=75||hs.some(P=>dst(P,c)<13);
if(!push){/* escolta o jogador, cada aliado vigiando um setor */
const dh=dst(b,near);if(dh>6.5)b.fol=true;else if(dh<3.4)b.fol=false;
if(b.fol)goTo(b,near,dh>18?5:3.3,dt);
if(!b.mv)b.want=glance(b,near.yaw+Math.PI+[-1.1,1.1,Math.PI,0][b.i%4]);return}
const mates=bots.filter(o=>!o.team&&o.hp>0),planter=mates.reduce((m,o)=>dst(o,c)<dst(m,c)?o:m,mates[0]);
if(!bomb&&timer<112&&b.fl&&dst(b,c)>8&&dst(b,c)<20&&Math.random()<dt*.5)botNade(b,c.x,c.z,'fl');
if(!bomb&&timer<112&&b.he&&dst(b,c)>9&&dst(b,c)<20&&Math.random()<dt*.3)botNade(b,c.x,c.z,'he');
if(planter==b){goTo(b,c,3.4,dt);const here=cell(b.x,b.z)==(siteT==A?'A':'B');
if(here&&(!hs.length||timer<48)){b.plant+=dt;b.cr=true;if(b.plant>4)plant(b)}else b.plant=0;return}
const sp=sitePosts()[b.i%6];goTo(b,sp,3.4,dt);if(!b.mv){b.cr=b.i%2==1;b.want=glance(b,sp.dir)}}

function plant(who){if(bomb)return;bomb={x:who.x,z:who.z};timer=35;
bomb.posts=makePosts(bomb,8,3,11);const fd=bots.find(o=>o.team&&o.hp>0),pp=fd?path(fd,bomb):[];bomb.entry=pp.length>3?pp[pp.length-4]:bomb;retake();msg('BOMBA PLANTADA · proteja até explodir',3);beep(500,.3)}
const siteHere=P=>{const c=cell(P.x,P.z);return c=='A'||c=='B'};

const particleLimit=()=>gq>1?(touch?700:1500):gq>0?(touch?450:900):250;
const decalLimit=()=>gq>1?900:gq>0?450:180;
function fx(dt){glow=Math.max(0,glow-dt*14);
if(parts.length>particleLimit())parts.splice(0,parts.length-particleLimit());if(decals.length>decalLimit())decals.splice(0,decals.length-decalLimit());
if(gq>1&&players[0]&&parts.length<particleLimit()&&Math.random()<dt*(theme.snow?110:45)){const P=players[0];parts.push({x:P.x+rnd(10),y:.2+Math.random()*3.4,z:P.z+rnd(10),vx:rnd(.35),vy:theme.snow?-.7:rnd(.1),vz:rnd(.35),s:theme.snow?.045:.025,t:3.2,col:theme.snow?[2,2,2.1]:[1.5,1.3,.9],dust:1,fl:1})}
for(const p of parts){p.t-=dt;p.vy-=(p.fl?.25:11)*dt;const nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;if(solid(nx,nz)>p.y){p.vx*=-.1;p.vz*=-.1}else{p.x=nx;p.z=nz}p.y+=p.vy*dt;
if(p.y<.03){if(p.sh&&!solid(p.x,p.z)){decals.push({x:p.x,y:.035,z:p.z,n:1,pts:[.03,.012,.03,.012,.03,.012,.03,.012],s:1,col:[.7,.5,.15]});if(decals.length>900)decals.shift()}if(!p.dust&&Math.random()<(p.gib?1:.25))floorSplat(p.x,p.z,p.gib?.3:p.s*2);p.t=0}}
parts=parts.filter(p=>p.t>0);
for(const t of tracers){t.d+=dt*90;t.t-=dt}tracers=tracers.filter(t=>t.t>0&&t.d<t.max);
for(const d of decals)if(d.grow&&d.s<1)d.s=Math.min(1,d.s+dt*.3);
for(const e of[...bots,...players])if(e.rag&&e.rag.sp)for(const s of e.rag.sp){if((s.t-=dt)>0&&Math.random()<dt*110){const p=e.rag.p[s.j];parts.push({x:p[0],y:p[1],z:p[2],vx:rnd(1.5),vy:1+Math.random()*2.2,vz:rnd(1.5),s:.03+Math.random()*.05,t:1,col:red()})}}
for(const b of bots)if(b.hp>0&&b.hp<60&&Math.random()<dt*4)floorSplat(b.x+rnd(.3),b.z+rnd(.3),.12+Math.random()*.15,0);
nadeStep(dt);rocketStep(dt);for(const b of bots)if(b.hp>0&&b.team&&b.mv&&players[0]){b.stT=(b.stT||0)-dt;if(b.stT<=0){b.stT=b.cr?.7:.4;const pd=Math.hypot(b.x-players[0].x,b.z-players[0].z);if(pd<24)noise(.07,.55*(1-pd/24)**1.5,700+Math.random()*500)}}
smokes.forEach(m=>m.t+=dt);smokes=smokes.filter(m=>m.t<20);ragAcc=Math.min(.1,ragAcc+dt);while(ragAcc>=1/60){ragAcc-=1/60;for(const e of[...bots,...players])if(e.rag)ragStep(e.rag);for(const l of limbs)ragStep(l)}}

function update(dt){for(const e of players){e.px=e.x;e.py=e.y;e.pz=e.z;e.pyaw=e.yaw;e.ppit=e.pit}for(const e of bots){e.px=e.x;e.py=e.y||0;e.pz=e.z;e.pyaw=e.yaw;e.ppit=0}if(intro){introT+=dt;if(introT>=INTRO)intro=0;return}if(vict>0){victStep(dt);if(vT>=7.5)fin();return}
if(endT){endT-=dt;if(endT<=0){if(Math.max(...score)>=winN){endT=0;if(score[0]>=winN)startVict();else fin()}else newRound();return}}
bannerT-=dt;feedL=feedL.filter(f=>(f.t-=dt)>0);fx(dt);
for(const P of players){
P.cool-=dt;P.recoil=Math.max(0,P.recoil-dt*3.5);P.flash-=dt;P.hit-=dt;P.dirT-=dt;P.swapT=Math.max(0,P.swapT-dt);P.hurt=Math.max(0,P.hurt-dt*1.4);
P.splat=P.splat.filter(s=>(s.t-=dt)>0);P.splat.forEach(s=>s.y+=s.d*dt);P.blind=Math.max(0,P.blind-dt);P.throwT-=dt;
if(P.hp<=0){P.deadT+=dt;continue}
const k=P.k;P.pit=Math.max(-1.4,Math.min(1.4,P.pit+((k.up||0)-(k.down||0))*dt*1.6));P.yaw+=((k.tl||0)-(k.tr||0))*dt*2.5;
let f=(k.f?1:0)-(k.b?1:0)-P.mz,s=(k.r?1:0)-(k.l?1:0)+P.mx;const l=Math.hypot(f,s);if(l>1){f/=l;s/=l}
const using=k.use&&!bomb&&!endT&&siteHere(P);
P.cr=!!k.crouch;P.eh+=((P.cr?1.05:1.6)-P.eh)*Math.min(1,dt*12);
const aiming=P.zoom&&P.cur!=3&&P.reload<=0;P.ads+=((aiming?1:0)-P.ads)*Math.min(1,dt*14);
P.sprint=!!k.run&&!P.cr&&!aiming&&f>.3&&!P.fire;P.sprintF+=((P.sprint?1:0)-(P.sprintF||0))*Math.min(1,dt*8);
const maxSp=(P.cr?MOVE.crouch:P.sprint?MOVE.sprint:aiming?MOVE.aim:P.cur==3?MOVE.knife:MOVE.walk)*(cell(P.x,P.z)=='~'?.72:1);P.moving=l>.1&&!using;
const wishX=P.moving?(-Math.sin(P.yaw)*f+Math.cos(P.yaw)*s)*maxSp:0,wishZ=P.moving?(-Math.cos(P.yaw)*f-Math.sin(P.yaw)*s)*maxSp:0;let dvx=wishX-(P.vx||0),dvz=wishZ-(P.vz||0);const dv=Math.hypot(dvx,dvz),change=(P.moving?MOVE.accel:MOVE.decel)*dt;if(dv>change){dvx*=change/dv;dvz*=change/dv}P.vx=(P.vx||0)+dvx;P.vz=(P.vz||0)+dvz;
if(P.sprint&&P.moving&&((P.stepT=(P.stepT||0)-dt)<=0)){P.stepT=.45;hear(P.x,P.z,0,9)}
if(!using){const ox=P.x,oz=P.z;move(P,P.vx*dt,P.vz*dt,P.y);if(P.x==ox&&Math.abs(P.vx)>.01)P.vx=0;if(P.z==oz&&Math.abs(P.vz)>.01)P.vz=0}
const actualSp=Math.hypot(P.vx,P.vz);if(actualSp>.1)P.bob=(P.bob||0)+dt*(P.sprint?15:P.cr?6:10)*Math.min(1,actualSp/Math.max(.1,maxSp));
if(k.jump&&P.vy==0)P.vy=5.5;
const floor=Math.max(...[[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]].map(([a,b])=>{const h=solid(P.x+a,P.z+b);return h<=P.y+.3?h:0}));
P.vy-=15*dt;P.y+=P.vy*dt;if(P.y<=floor){P.y=floor;P.vy=0}
if(P.reload>0){P.reload-=dt;if(P.reload<=0){const w=P.inv[P.cur],n=Math.min(GUNS[w.id].mag-w.mag,w.res);w.mag+=n;w.res-=n}}
if(P.fire&&(GUNS[P.inv[P.cur].id].auto||!P.fired)){shoot(P);P.fired=true}
if(using){P.plantT+=dt;if(P.plantT>=3)plant(P)}else P.plantT=0}
if(!bomb&&(siteTick-=dt)<=0){siteTick=1;chooseSite()}if(bomb&&(retakeT-=dt)<=0){retakeT=.5;retake()}
if(hitman)hmTick(dt);const aiInterval=touch||gq==0?1/30:1/60;bots.forEach(b=>{b.aiAcc=(b.aiAcc||0)+dt;if(b.aiAcc>=aiInterval){const aiDt=Math.min(.1,b.aiAcc);b.aiAcc=0;botAI(b,aiDt)}});
if(!endT){timer-=dt;if(bomb&&Math.floor(timer*(timer<10?3:1))!=Math.floor((timer+dt)*(timer<10?3:1)))beep(1000,.07);
const t=players.some(P=>P.hp>0)||bots.some(b=>!b.team&&b.hp>0),d=bots.some(b=>b.team&&b.hp>0);
if(hitman)hmEnd();else if(wwb&&wwb.hp<=0)end(true,wwb.name+' foi eliminado');else if(!d)end(true,'defensores eliminados');else if(bomb&&timer<=0){noise(1.8,.9,500);players.forEach(P=>P.hurt=1);end(true,'a bomba explodiu')}else if(!t&&!bomb)end(false,'seu time foi eliminado');else if(!bomb&&timer<=0)end(false,'o tempo acabou')}}

/* ---------- desenho 3D ---------- */
function tri(o,a,b,c,n,col,k){for(const p of[a,b,c])o.push(p[0],p[1],p[2],n[0],n[1],n[2],col[0],col[1],col[2],k)}
function body(d,J,team,e){const SKn=team?null:SK(),th=SKn&&SKn.thin||1,cyl=(o,a,b,r1,r2,...z)=>cyl0(o,a,b,r1*th,r2*th,...z),ball=(o,p,r,c,k,n)=>ball0(o,p,r<.17?r*th:r,c,k,Math.max(n||9,gq>1?14:hq?10:6));const wh=ww&&team,hel=[.26,.29,.25],brn=[.22,.15,.09],col=team?theme.foe:SK().c,vest=wh?col.map(v=>v*1.05):col.map(v=>v*.42),pants=wh?[.3,.31,.27]:col.map(v=>v*.75),skin=(SKn&&SKn.sk)||[.82,.58,.43],dk=[.08,.08,.09];
const mid=(a,b,t=.5)=>a.map((v,i)=>v+(b[i]-v)*t),sh=mid(J[3],J[4]),C=(a,b,r1,r2,c,k=0)=>cyl(d,a,b,r1,r2,c,k,gq>1?14:hq?11:7);
const cut=(e.rag&&e.rag.cut)||{},stump=(p,r)=>ball(d,p,r,[.55,.02,.03],0,7);
if(cut.ll)stump(mid(J[9],J[11],.15),.13);else{C(J[9],J[11],.15,.11,pants);C(J[11],J[13],.11,.085,pants)}
if(cut.rl)stump(mid(J[10],J[12],.15),.13);else{C(J[10],J[12],.15,.11,pants);C(J[12],J[14],.11,.085,pants)}
for(const i of[11,12])if(!cut[i==11?'ll':'rl'])ball(d,J[i],.12,dk,7,7);for(const i of[13,14])if(!cut[i==13?'ll':'rl']){ball(d,J[i],.12,dk,7,7);C(J[i],mid(J[i],J[i-2],.3),.12,.11,dk,7)}
C(J[9],J[10],.14,.14,dk);C(J[2],mid(J[2],sh,.55),.2,.23,col);C(mid(J[2],sh,.4),mid(J[2],sh,.98),.27,.29,vest,7);C(J[3],J[4],.14,.14,col);
const side=J[4].map((v,i)=>v-J[3][i]),up=sh.map((v,i)=>v-J[2][i]);let fw=[side[1]*up[2]-side[2]*up[1],side[2]*up[0]-side[0]*up[2],side[0]*up[1]-side[1]*up[0]];const fl=-(Math.hypot(...fw)||1);fw=fw.map(v=>v/fl);
for(const t of[.25,.5,.75]){const p=mid(J[3],J[4],t),b=mid(p,J[2],.4);C(b.map((v,i)=>v+fw[i]*.2),b.map((v,i)=>v+fw[i]*.31),.075,.065,wh?brn:dk)}
if(wh)for(const [a,b] of[[3,9],[4,10]])C(J[a].map((v,i)=>v+fw[i]*.26),J[b].map((v,i)=>v+fw[i]*.21),.034,.034,[.14,.09,.06],7);
C(mid(J[2],sh,.5).map((v,i)=>v-fw[i]*.34),mid(J[2],sh,.9).map((v,i)=>v-fw[i]*.34),.17,.15,wh?brn:vest);
for(const [s,el,h] of [[3,5,7],[4,6,8]]){ball(d,J[s],.14,col,0,7);if(cut[s==3?'la':'ra']){stump(mid(J[s],J[el],.25),.1);continue}C(J[s],J[el],.11,.085,col);ball(d,J[el],.09,col,0,7);C(J[el],J[h],.085,.062,col);ball(d,J[h],.075,dk,7,7)}
C(mid(J[2],sh,.04),mid(J[2],sh,.14),.215,.215,dk,7);for(const i of[3,4])ball(d,J[i],.16,vest,7,7);
for(const i of[11,12])if(!cut[i==11?'ll':'rl'])ball(d,J[i].map((v,k)=>v+fw[k]*.07),.13,vest,7,7);
{const pad=wh?col:[.1,.1,.11];for(const i of[5,6])ball(d,J[i],.1,pad,7,7);for(const [h,k2,key] of [[9,11,'ll'],[10,12,'rl']])if(!cut[key]){ball(d,J[k2],.135,vest,7,8);C(J[h],mid(J[h],J[k2],.3),.17,.16,pad,7)}
const bq=t=>mid(J[2],sh,t).map((v,i)=>v-fw[i]*.4);C(bq(.5),bq(.95),.2,.19,wh?[.34,.3,.2]:vest.map(v=>v*1.2),7);const ab=bq(.95);C(ab,ab.map((v,i)=>i==1?v+.35:v-fw[i]*.02),.012,.01,pad,7);
if((!SKn||!SKn.face)&&!wh){const f1=team?[.9,.25,.2]:[.25,.7,1];for(const [s,el] of [[3,5],[4,6]])if(!cut[s==3?'la':'ra'])C(mid(J[s],J[el],.3),mid(J[s],J[el],.4),.113,.112,f1,0)}}
if(SKn&&SKn.neon){const nc=SKn.neon,n2=SKn.neon2;
for(const [a,b,key] of [[9,11,'ll'],[10,12,'rl']])if(!cut[key]){C(mid(J[a],J[b],.5),mid(J[a],J[b],.57),.14,.138,nc,4);C(mid(J[b],J[b+2],.55),mid(J[b],J[b+2],.62),.105,.103,n2,4)}
for(const [s,el,key] of [[3,5,'la'],[4,6,'ra']])if(!cut[key])C(mid(J[s],J[el],.5),mid(J[s],J[el],.57),.103,.1,nc,4);
C(mid(J[2],sh,.56),mid(J[2],sh,.62),.285,.285,n2,4);C(mid(J[2],sh,.9),mid(J[2],sh,.95),.292,.294,nc,4);C(mid(J[9],J[10],.4),mid(J[9],J[10],.6),.15,.15,nc,4)}
if(SKn&&SKn.robe)C(mid(J[3],J[4]),mid(J[11],J[12]),.25,.31,col);
const ft=SKn&&SKn.face,nrm=n=>{const l=Math.hypot(...n)||1;return n.map(x=>x/l)},sd_=nrm(side),up_=nrm(up),F=(f,s,u)=>J[0].map((v,i)=>v+fw[i]*f+sd_[i]*s+up_[i]*u),bk=[.02,.02,.02],bone=[.92,.92,.86];
if(!e.nohead){if(ft=='skull'){C(J[1],J[0],.09,.09,[.07,.07,.08]);ball(d,J[0],.19,[.07,.07,.08],0,10);ball(d,F(.07,0,-.035),.13,bone,7,9);for(const s of[-.065,.065])ball(d,F(.185,s,.03),.048,bk,7,6);ball(d,F(.2,0,-.02),.022,bk,7,5);for(let i=-2;i<3;i++)ball(d,F(.185,i*.03,-.09),.014,[.15,.15,.15],7,4);ball(d,F(-.03,0,.1),.19,[.1,.1,.11],0,10)}
else if(ft=='scream'){C(J[1],J[0],.09,.09,[.05,.05,.06]);ball(d,J[0],.205,[.05,.05,.06],0,10);ball(d,F(0,0,.09),.215,[.05,.05,.06],0,10);cyl(d,F(.15,0,.1),F(.15,0,-.14),.095,.07,[.94,.94,.89],7,9);for(const s of[-.04,.04])ball(d,F(.225,s,.045),.026,bk,7,5);ball(d,F(.235,0,-.07),.04,bk,7,6)}
else if(ft=='hockey'){C(J[1],J[0],.09,.09,[.12,.11,.1]);ball(d,J[0],.19,[.1,.09,.08],0,10);ball(d,F(.06,0,0),.145,[.9,.9,.84],7,10);for(const s of[-.06,.06])ball(d,F(.195,s,.045),.03,bk,7,5);for(const s of[-.075,.075])for(let i=0;i<3;i++)ball(d,F(.19-i*.01,s*(1-i*.15),-.02-i*.04),.014,bk,7,4);ball(d,F(.2,0,.1),.016,[.7,.05,.05],7,4)}
else if(ft=='nr'){const nc=SKn.neon,n2=SKn.neon2,hr=[.9,.92,.97],hs=[.6,.64,.72];C(J[1],J[0],.09,.09,skin);ball(d,J[0],.18,skin,0,10);
ball(d,F(-.045,0,.075),.215,hr,0,11);for(const s of[-1,1])ball(d,F(-.02,s*.12,-.045),.115,hr,0,8);ball(d,F(-.1,0,-.06),.15,hs,0,9);ball(d,F(.105,-.045,.115),.1,hr,0,8);ball(d,F(.12,.055,.1),.095,hr,0,8);ball(d,F(.14,-.1,.06),.06,hs,0,6);
for(const s of[-.06,.06])ball(d,F(.168,s,.025),.02,[.04,.04,.05],7,5);ball(d,F(.172,.062,.026),.03,nc,4,6);cyl(d,F(.17,-.09,.058),F(.17,.09,.058),.008,.008,n2,4,5);ball(d,F(.17,0,-.07),.015,[.3,.04,.1],7,4);cyl(d,F(.02,-.135,.07),F(.1,-.125,.15),.016,.016,nc,4,5)}
else{C(J[1],J[0],.09,.09,skin);ball(d,J[0],.18,skin,0,10);const top=J[0].map((v,i)=>v+(J[0][i]-J[1][i])*.28);ball(d,top,.205,wh?hel:vest,7,10);if(wh){C(J[0].map((v,i)=>v+(v-J[1][i])*.1),J[0].map((v,i)=>v+(v-J[1][i])*.3),.225,.2,hel,7);ball(d,J[0].map((v,i)=>v-fw[i]*.12-up_[i]*.02),.14,hel,7,8);for(const sd of[-.14,.14])C(F(0,sd,.04),F(.1,sd*.35,-.14),.012,.012,[.1,.07,.05],7)}
if(!wh)ball(d,J[0].map((v,i)=>v+fw[i]*.12+(i==1?.01:0)),.085,team?[.25,.75,1]:dk,7,7)}}else ball(d,J[1],.11,[.4,0,0],0,7)}
function soldier(d,e){if(e.rag){body(d,e.rag.p,e.team,e);const h=e.rag.p[8],f=Math.max(0,solid(h[0],h[2]))+.06;cyl(d,[h[0],f,h[2]],[h[0]+.8,f,h[2]+.2],.06,.05,[.08,.08,.09],7,6);return}
const J=pose(e),v=visual(e);body(d,J,e.team,e);const c=Math.sin(v.yaw),s=Math.cos(v.yaw),r=J[7],at=(f,y,sd=.1)=>[r[0]+c*f+s*sd,r[1]+y,r[2]+s*f-c*sd];
const dk=[.08,.08,.09];cyl(d,at(-.25,.02),at(.35,.04),.075,.07,dk,7,7);cyl(d,at(.35,.05),at(.82,.05),.03,.03,dk,7,6);cyl(d,at(.05,0),at(.12,-.22),.045,.045,dk,7,6);cyl(d,at(-.55,-.02),at(-.22,.02),.055,.06,[.12,.12,.13],7,7);cyl(d,at(.3,.04),at(.62,.05),.05,.045,[.2,.2,.22],7,7);cyl(d,at(0,.1),at(.16,.1),.028,.028,[.05,.05,.06],7,6);ball(d,at(.17,.1),.02,[.3,.8,1],4,5);
if(e.flash>0){ball(d,at(.95,.05),.14,[2.2,1.5,.4],4,7);ball(d,at(1.08,.05),.08,[2,1.9,1],4,7)}}
function scene(){const d=[];
for(const m of decals){const N=m.pts.length,P3=i=>{const a=i/N*6.283,r=m.pts[i%N]*m.s,u=Math.cos(a)*r,v=Math.sin(a)*r;return m.n==1?[m.x+u,m.y,m.z+v]:m.n==0?[m.x,Math.max(.02,m.y+v),m.z+u]:[m.x+u,Math.max(.02,m.y+v),m.z]};
const nm=m.n==1?[0,1,0]:m.n==0?[1,0,0]:[0,0,1];for(let i=0;i<N;i++)tri(d,[m.x,m.y,m.z],P3(i),P3(i+1),nm,m.col,7)}
if(!intro)bots.forEach(b=>soldier(d,b));
for(const l of limbs){const th=l.team?1:SK().thin||1,cyl=(o,a,b,r1,r2,...z)=>cyl0(o,a,b,r1*th,r2*th,...z),ball=(o,p,r,...z)=>ball0(o,p,r*th,...z),base=l.team?theme.foe:SK().c,arm=l.k[1]=='a',c1=arm?base:base.map(v=>v*.75),P=l.p,dk=[.08,.08,.09];
cyl(d,P[0],P[1],arm?.11:.15,arm?.085:.11,c1,0,7);ball(d,P[1],arm?.09:.12,arm?c1:dk,arm?0:7,7);cyl(d,P[1],P[2],arm?.085:.11,arm?.062:.085,c1,0,7);ball(d,P[2],arm?.075:.12,dk,7,7);ball(d,P[0],arm?.1:.13,[.55,.02,.03],0,7)}
for(const r of rockets){const p=(k)=>[r.x+r.dx*k,r.y+r.dy*k,r.z+r.dz*k];cyl(d,p(-.6),p(.1),.08,.08,[.45,.5,.4],7,8);cyl(d,p(.1),p(.38),.08,.015,[.8,.2,.1],7,8);cyl(d,p(-.6),p(-1.15),.07,.005,[2.4,1.5,.3],4,8)}
for(const m of smokes){const k=Math.min(1,m.t/1.2),f=m.t>16?Math.max(0,(20-m.t)/4):1,R=2.7*k;if(f<=0)continue;for(let i=0;i<22;i++){const a=i*2.4,rr=R*(.35+.65*((i*7)%11)/11),y=.5+R*.6*((i*5)%9)/9+Math.sin(m.t*.8+i)*.12;ball(d,[m.x+Math.cos(a)*rr,m.y-.3+y,m.z+Math.sin(a)*rr],(.9+.7*((i*3)%5)/5)*k*(.6+.4*f),[.8,.82,.85],0,7)}}
for(const n of nades){ball(d,[n.x,n.y,n.z],.11,n.type=='he'?[.2,.28,.14]:[.55,.58,.62],7);ball(d,[n.x,n.y+.11,n.z],.04,[.8,.7,.3],7,6)}
for(const b of booms){const t=b.t/.5;if(b.he){for(let i=0;i<(b.big?14:9);i++){const K=b.big?1.9:1,a=i*2.4,r=t*2.4*K*(i%3+1)/3;ball(d,[b.x+Math.cos(a)*r,b.y+(i%4)*t*.5*K,b.z+Math.sin(a)*r],(1-t)*.8*K*(i?.7:1.3),i%3?[1.6,.55,.06]:[2,1.5,.4],4,8)}}else if(t<.25)ball(d,[b.x,b.y,b.z],1.2*(1-t*4),[3,3,3],4,8)}
for(const p of parts)box(d,p.x,p.y,p.z,p.s,p.s,p.s,p.col,p.dust?4:0,p.t*7);
for(const t of tracers){const E=Math.min(t.d,t.max),Bg=Math.max(6,Math.min(t.d-2.6,E));if(E-Bg<.05)continue;const A=[t.x+t.dx*Bg,t.y+t.dy*Bg,t.z+t.dz*Bg],B=[t.x+t.dx*E,t.y+t.dy*E,t.z+t.dz*E];cyl(d,A,B,.003,.011,[2.2,1.3,.35],4,5);cyl(d,A,B,.0015,.005,[3,3,2.6],4,4)}
if(bomb){box(d,bomb.x,0,bomb.z,.6,.22,.4,[.2,.22,.16],7);for(const sx of[-.18,0,.18])box(d,bomb.x+sx,.22,bomb.z,.13,.1,.34,[.55,.4,.2]);box(d,bomb.x,.32,bomb.z,.1,.07,.1,(performance.now()%600<300)?[1,0,0]:[.25,0,0],4)}
return d}
function otherPlayer(P){const d=[],v=visual(P);soldier(d,{x:v.x,z:v.z,y:v.y,yaw:v.yaw+Math.PI,hp:P.hp,team:0,walk:P.moving?P.bob:0,cr:P.cr,rag:P.rag,flash:P.flash,nohead:P.nohead&&P.hp<=0});return d}
function gunModel(P){const v=[],id=P.inv[P.cur].id;
const m=[.13,.14,.16],m2=WS().m2,blk=[.06,.06,.07],wd=WS().wd,tan=WS().tan,glove=[.1,.1,.11],sleeve=P.i?[.2,.34,.22]:SK().c,metal=[.62,.65,.7];
const b=(x,y,z,w,h,d,c,k=7)=>box(v,x,y-h/2,z,w,h,d,c,k),t=(y,z0,z1,r,c,x=0)=>cyl(v,[x,y,z0],[x,y,z1],r,r,c,7,10);
/* mira reflex: aro vazado para enxergar o alvo */
const reflex=z=>{b(0,.108,z,.05,.016,.07,blk);for(const x of[-.032,.032])b(x,.15,z,.007,.07,.016,blk);b(0,.085,z,.02,.045,.03,m)};
const arm=(x,y,z,ex,ey,ez)=>{const w=[x+(ex-x)*.22,y+(ey-y)*.22,z+(ez-z)*.22];ball(v,[x,y,z],.052,glove,7);cyl(v,[x,y,z],w,.048,.045,glove,7,9);cyl(v,w,[ex,ey,ez],.056,.085,sleeve,0,9);if(!P.i&&SK().neon)cyl(v,w,[w[0]+(ex-x)*.07,w[1]+(ey-y)*.07,w[2]+(ez-z)*.07],.059,.06,SK().neon,4,9);for(let i=0;i<3;i++)cyl(v,[x-.04,y+.02-i*.027,z-.01],[x+.04,y+.02-i*.027,z-.03],.014,.014,glove,0,6)};
let tip=-.5;
if(id=='faca'){b(0,.015,-.2,.014,.075,.3,metal);b(0,.032,-.37,.012,.042,.07,metal);b(0,.056,-.2,.018,.012,.3,m2);b(0,0,-.035,.06,.13,.025,blk);for(let i=0;i<4;i++)b(0,0,.01+i*.03,.045,.06,.025,i%2?blk:tan,0);arm(0,-.01,.06,.12,-.16,.5)}
else if(id=='pistola'){b(0,.03,-.08,.062,.065,.3,m2);b(0,-.02,-.06,.056,.045,.26,m);for(let i=0;i<5;i++)b(0,.03,.02+i*.012,.066,.05,.005,blk);b(0,.08,-.21,.01,.032,.016,blk);ball(v,[0,.092,-.205],.005,[.3,1,.4],4,6);for(const x of[-.019,.019])b(x,.08,.05,.012,.032,.02,blk);b(0,.025,-.24,.03,.03,.025,blk);b(0,-.08,.035,.052,.1,.075,blk,0);b(0,-.155,.055,.056,.06,.08,blk,0);b(0,-.07,-.05,.015,.012,.09,m);arm(0,-.1,.06,.14,-.28,.45);arm(-.045,-.12,.03,-.25,-.3,.4);tip=-.27}
else if(id=='smg'){b(0,.01,-.08,.075,.1,.34,m);b(0,.07,-.08,.045,.025,.3,m2);b(0,.02,-.31,.065,.065,.14,blk);for(let i=0;i<4;i++)b(0,.02,-.27-i*.028,.072,.072,.01,m2);b(0,.02,-.41,.03,.03,.08,m);b(0,-.14,-.14,.045,.22,.06,blk);b(0,-.09,.04,.05,.11,.06,blk,0);b(0,.01,.15,.03,.03,.14,m);b(0,-.02,.23,.045,.11,.03,m);reflex(-.05);arm(0,-.09,.05,.15,-.28,.45);arm(-.01,-.06,-.28,-.28,-.3,.15);tip=-.46}
else if(id=='escopeta'){b(0,.02,-.04,.08,.11,.26,m);b(0,.05,-.4,.045,.045,.5,m2);b(0,-.005,-.37,.045,.04,.44,m);b(0,-.005,-.36,.085,.075,.18,wd,0);for(let i=0;i<6;i++)b(0,-.005,-.43+i*.028,.09,.08,.008,blk);b(0,-.02,.16,.06,.09,.16,wd,0);b(0,-.06,.27,.065,.14,.1,wd,0);b(0,.087,-.63,.01,.03,.012,blk);ball(v,[0,.1,-.63],.007,[1,.8,.3],4,6);for(const x of[-.022,.022])b(x,.093,.06,.012,.03,.02,blk);for(let i=0;i<4;i++)b(.046,.02,-.1+i*.035,.012,.03,.026,[.7,.1,.08]);arm(0,-.07,.08,.16,-.28,.45);arm(-.01,-.05,-.34,-.3,-.3,.1);tip=-.68}
else if(id=='rifle'){b(0,.015,-.06,.072,.095,.32,m2);b(0,-.045,-.02,.066,.04,.24,m);b(0,.01,-.31,.07,.07,.2,wd,0);b(0,.062,-.3,.05,.035,.18,wd,0);for(let i=0;i<3;i++)b(0,.03,-.25-i*.06,.074,.012,.025,blk);b(0,.025,-.5,.028,.028,.2,m);b(0,.07,-.42,.022,.022,.14,m);b(0,.025,-.62,.045,.045,.07,blk);reflex(-.04);b(0,-.11,-.12,.045,.11,.075,m);b(0,-.2,-.14,.045,.09,.075,m);b(0,-.27,-.175,.045,.07,.07,m);b(0,-.1,.07,.048,.11,.058,wd,0);b(0,-.005,.17,.055,.075,.15,wd,0);b(0,-.035,.28,.06,.13,.09,wd,0);b(.04,.03,-.04,.012,.02,.06,metal);arm(0,-.1,.08,.16,-.3,.45);arm(-.01,-.04,-.3,-.3,-.3,.12);tip=-.67}
else if(id=='carabina'){b(0,.01,-.05,.065,.085,.34,m2);b(0,-.005,-.3,.062,.062,.2,wd,0);t(.025,-.38,-.72,.018,m);t(.025,-.72,-.76,.028,blk);b(0,-.095,-.08,.045,.11,.07,m);b(0,-.1,.08,.048,.11,.06,wd,0);b(0,-.02,.2,.058,.1,.2,wd,0);b(0,.062,-.05,.03,.02,.3,blk);reflex(-.03);arm(0,-.1,.09,.16,-.3,.45);arm(-.01,-.045,-.3,-.3,-.3,.12);tip=-.78}
else if(id=='auto12'){b(0,.01,-.07,.09,.12,.36,m);b(0,.02,-.33,.075,.075,.18,m2);t(.03,-.4,-.58,.028,m);t(.03,-.56,-.6,.037,blk);cyl(v,[-.06,-.14,-.12],[.06,-.14,-.12],.095,.095,blk,7,14);cyl(v,[-.065,-.14,-.12],[.065,-.14,-.12],.04,.04,m2,7,10);b(0,-.1,.08,.05,.12,.06,blk,0);b(0,-.01,.2,.06,.11,.2,m);b(0,.08,-.1,.04,.02,.34,blk);reflex(-.03);arm(0,-.1,.09,.16,-.3,.45);arm(-.01,-.05,-.33,-.3,-.3,.1);tip=-.62}
else if(id=='bullpup'){const gr=[.24,.3,.2];b(0,-.005,.05,.08,.13,.36,gr);b(0,.005,-.22,.07,.095,.2,gr);b(0,.065,-.12,.045,.035,.36,blk);t(.015,-.3,-.54,.02,m);t(.015,-.52,-.58,.03,blk);b(0,-.12,.12,.048,.16,.08,blk);b(0,-.1,-.07,.05,.11,.06,blk,0);b(0,-.09,-.17,.035,.08,.03,gr);reflex(-.08);arm(0,-.1,-.06,.16,-.3,.4);arm(-.01,-.05,-.24,-.3,-.3,.12);tip=-.6}
else if(id=='msg'){b(0,.005,-.05,.07,.095,.38,m);b(0,0,-.34,.066,.07,.22,blk);for(let i=0;i<4;i++)b(0,.02,-.27-i*.045,.072,.012,.025,m2);t(.02,-.45,-.85,.02,m);t(.02,-.82,-.9,.032,blk);t(.12,-.24,.08,.032,blk);t(.12,-.32,-.24,.048,blk);t(.12,.06,.12,.042,blk);ball(v,[0,.12,-.3],.03,[.3,.7,1],4);for(const z of[-.16,0])b(0,.075,z,.03,.05,.03,m);b(0,-.1,-.1,.048,.13,.09,blk);b(0,-.095,.09,.05,.11,.06,blk,0);b(0,-.01,.2,.055,.095,.2,m2);b(0,-.045,.3,.065,.15,.05,blk);for(const x of[-.04,.04])cyl(v,[x*.5,-.03,-.42],[x*1.6,-.1,-.58],.01,.01,m2,7,6);arm(0,-.1,.1,.16,-.3,.45);arm(-.01,-.05,-.34,-.3,-.3,.12);tip=-.92}
else if(id=='bazuca'){const nc=SK().neon||[.1,.95,1];t(.02,.34,-.98,.078,m2);t(.02,-.98,-1.06,.1,blk);t(.02,.3,.36,.1,blk);for(let i=0;i<4;i++)t(.02,-.2-i*.22,-.25-i*.22,.085,blk);cyl(v,[0,.02,-.45],[0,.02,-.5],.082,.082,nc,4,10);cyl(v,[0,.02,-.7],[0,.02,-.73],.082,.082,[1,.1,.55],4,10);
b(0,-.08,-.02,.05,.13,.07,blk,0);b(0,-.07,-.45,.05,.1,.07,blk,0);b(.08,.1,-.08,.03,.06,.14,m);b(0,.115,-.85,.012,.05,.012,blk);b(0,.12,.05,.05,.02,.012,blk);b(0,.14,-.5,.01,.07,.01,blk);
if(P.inv[P.cur].mag>0){cyl(v,[0,.02,-.98],[0,.02,-1.12],.062,.062,[.34,.4,.26],7,10);cyl(v,[0,.02,-1.12],[0,.02,-1.24],.062,.01,[.85,.2,.1],7,10)}
arm(0,-.1,.04,.16,-.3,.45);arm(-.01,-.05,-.45,-.3,-.3,.1);tip=-1.1}
else{b(0,0,-.06,.07,.09,.4,tan);b(0,-.01,-.34,.065,.06,.18,tan);b(0,.025,-.62,.03,.03,.42,m);b(0,.025,-.86,.05,.045,.08,blk);b(0,.115,-.08,.055,.055,.26,blk);b(0,.115,-.23,.08,.08,.07,blk);b(0,.115,.07,.07,.07,.06,blk);b(0,.115,-.268,.056,.056,.006,[.3,.7,1],4);b(0,.16,-.07,.025,.04,.03,m2);for(const z of[-.15,0])b(0,.065,z,.03,.05,.03,m);b(.06,.02,.04,.06,.018,.018,metal);b(.095,.02,.04,.028,.028,.028,metal);b(0,-.09,-.07,.045,.1,.08,blk);b(0,-.09,.1,.05,.11,.06,blk,0);b(0,-.02,.22,.06,.11,.2,tan);b(0,.05,.22,.045,.03,.12,blk,0);arm(0,-.1,.1,.16,-.3,.45);arm(-.01,-.05,-.3,-.3,-.3,.12);tip=-.92}
if(P.sil&&canSil(id)){const y={pistola:.025,smg:.02,rifle:.025,bullpup:.015,msg:.02,carabina:.025}[id];t(y,tip+.02,tip-.2,.034,blk);t(y,tip-.02,tip-.035,.037,m2);t(y,tip-.17,tip-.185,.037,m2);tip-=.2}
if(P.flash>0){const s=(.05+Math.random()*.05)*(gq>1?1.5:1),r=Math.random()*3;for(let i=0;i<(gq>1?11:7);i++){const a=r+i*(gq>1?.571:.898),R=s*(i%2?2.4:1.5),pt=(a,R)=>[Math.cos(a)*R,.025+Math.sin(a)*R,tip];tri(v,[0,.025,tip],pt(a-.3,R*.4),pt(a,R),[0,0,1],[1,.6,.15],4);tri(v,[0,.025,tip],pt(a,R),pt(a+.3,R*.4),[0,0,1],[1,.6,.15],4)}b(0,.025,tip,s,s,s,[1,.96,.75],4)}
return v}

function rects(){const w=VW(),h=VH();return players.length<2||mp?[[0,0,w,h]]:w>h?[[0,0,w/2,h],[w/2,0,w/2,h]]:[[0,0,w,h/2],[0,h/2,w,h/2]]}
function render(){const w=VW(),h=VH(),dpr=devicePixelRatio||1,baseRatio=gq>1?Math.min(Math.max(dpr,1.25),touch?1.5:2):gq>0?Math.min(dpr,touch?1.25:1.6):touch?.7:.8,r=Math.min(dpr,2);
world3d?.beginFrame(w,h,baseRatio*resolutionScale,gq);
if(hud.width!=(w*r|0)||hud.height!=(h*r|0)){hud.width=w*r;hud.height=h*r}
const base=scene(),R=rects();q.setTransform(r,0,0,r,0,0);q.clearRect(0,0,w,h);
players.forEach((P,i)=>{if(!R[i])return;const [x,y,vw,vh]=R[i],asp=vw/vh,V=visual(P);
const G0=GUNS[P.inv[P.cur].id],ov=intro?introCam():vict>0?victCam():null,zoom=!ov&&!!G0.scope&&P.ads>.8&&P.hp>0;
let eye=[V.x,V.y+P.eh+(P.moving?Math.abs(Math.sin(P.bob))*(P.sprint?.09:.045):0),V.z],yaw=V.yaw,pit=V.pit,roll=P.moving?Math.sin(P.bob)*(P.sprint?.012:.004):0,fovK=1-P.ads*.28+(P.sprintF||0)*.07;
if(P.hp<=0&&P.rag){const h=P.rag.p[0],c=P.rag.p[2];
if(P.deadT<1.8){eye=[h[0],Math.max(.25,h[1]),h[2]];const k=Math.min(1,P.deadT*1.5);pit=P.pit*(1-k)+.15*k;roll=k*1.15;fovK=1}
else{const a=P.yaw+(P.deadT-1.8)*.35,dx=Math.sin(a),dz=Math.cos(a),d=Math.max(.5,ray(c[0],2.6,c[2],dx,0,dz,3.5)-.4);eye=[c[0]+dx*d,3.4,c[2]+dz*d];yaw=a;pit=-Math.atan2(2.9,d);roll=0;fovK=1}}
if(ov){eye=ov.eye;yaw=ov.yaw;pit=ov.pit;roll=0;fovK=1}
const fov=zoom?(P.inv[P.cur].id=='msg'?.42:.3):(asp<1?1.5:asp>1.9?1:1.15)*fovK,m=camera(eye,yaw,pit,fov,asp,roll);
let d=intro?base.concat(introScene()):base;players.forEach(o=>{if(o!=P&&!intro)d=d.concat(otherPlayer(o))});if(!intro&&((P.hp<=0&&P.deadT>=1.8)||(vict>0&&P.hp>0)))d=d.concat(otherPlayer(P));
let weapon=null;
if(P.hp>0&&!zoom&&!ov&&!(G0.scope&&P.ads>.25)){const v=gunModel(P),rl=P.reload>0?Math.sin(Math.PI*(1-P.reload/GUNS[P.inv[P.cur].id].rel)):0,knife=P.cur==3,a=P.ads,run=P.sprint?1:0;
const mv=(P.moving?1:0)*(1-a*.9),ox=(Math.min(.23,asp*.17)+Math.cos(P.bob||0)*(run?.05:.012)*mv)*(1-a),oy=(-.23)*(1-a)-G0.sy*.82*a+Math.abs(Math.sin(P.bob||0))*(run?.04:.012)*mv-rl*.13-P.swapT*.8-run*.05-(P.throwT>.3?.25:0),oz=-.74+a*.08+P.recoil*(.06-a*.025)-(knife?P.recoil*.2:0);
const yw=knife?.35+P.recoil*.7:.07*(1-a)+run*.55,tl=P.recoil*(knife?-.5:.07*(1-a*.8))+rl*.55-run*.25,cy=Math.cos(yw),sy=Math.sin(yw),ct=Math.cos(tl),st=Math.sin(tl);
for(let j=0;j<v.length;j+=10)for(const [o,t] of [[0,1],[3,0]]){const X=v[j+o],Y=v[j+o+1],Z=v[j+o+2],y1=Y*ct-Z*st,z1=Y*st+Z*ct;v[j+o]=(X*cy+z1*sy)*(t?.82:1)+ox*t;v[j+o+1]=y1*(t?.82:1)+oy*t;v[j+o+2]=(-X*sy+z1*cy)*(t?.82:1)+oz*t}
weapon={data:v,camera:camera([0,0,0],0,0,(asp<1?1.3:1)*(1-a*.2),asp)}}
world3d?.renderView({camera:m,dynamic:d,weapon,rect:[x,y,vw,vh],bloom:gq>1&&!touch,glow,lamp});if(!ov)drawHud(P,x,y,vw,vh,zoom,fov)});
drawCommon(w,h)}

/* ---------- HUD ---------- */
const GOLD='#ffc54d',RED='#ff4438',BLUE='#6fb4ff';
function txt(t,x,y,size,col='#f2ead8',al='left'){q.font=`700 ${size}px Rajdhani,"Arial Narrow",sans-serif`;q.textAlign=al;q.textBaseline='middle';q.fillStyle='#000b';q.fillText(t,x+1.5,y+1.5);q.fillStyle=col;q.fillText(t,x,y)}
function plate(x,y,w,h,c='#100e0bb8'){q.fillStyle=c;q.beginPath();q.moveTo(x+8,y);q.lineTo(x+w,y);q.lineTo(x+w,y+h-8);q.lineTo(x+w-8,y+h);q.lineTo(x,y+h);q.lineTo(x,y+8);q.closePath();q.fill()}
function bar(x,y,w,h,v,col){q.fillStyle='#fff2';q.fillRect(x,y,w,h);q.fillStyle=col;q.fillRect(x,y,w*Math.max(0,Math.min(1,v)),h);q.fillStyle='#000a';for(let i=1;i<10;i++)q.fillRect(x+w*i/10,y,1.5,h)}
function blob(x,y,r){q.beginPath();q.arc(x,y,r,0,7);for(let i=0;i<6;i++){const a=i*1.1+x,R=r*(1.2+(i%3)*.35);q.moveTo(x+Math.cos(a)*R+r*.22,y+Math.sin(a)*R);q.arc(x+Math.cos(a)*R,y+Math.sin(a)*R,r*.22,0,7)}q.fill()}
function onTarget(P){const ey=P.y+P.eh,dx=-Math.sin(P.yaw)*Math.cos(P.pit),dy=Math.sin(P.pit),dz=-Math.cos(P.yaw)*Math.cos(P.pit);
return bots.some(b=>{if(!b.team||b.hp<=0)return false;const t=((b.x-P.x)*dx+(b.z-P.z)*dz)/(dx*dx+dz*dz),y=ey+dy*t;return t>0&&y>0&&y<1.98&&Math.hypot(P.x+dx*t-b.x,P.z+dz*t-b.z)<.5&&ray(P.x,ey,P.z,dx,dy,dz,t)>=t})}
function drawHud(P,x,y,w,h,zoom,fov){q.save();q.beginPath();q.rect(x,y,w,h);q.clip();q.translate(x,y);if(hitman)hitmanHud(P,w,h,zoom,fov);if(wwb&&wwb.hp>0)bossHud(P,w,h,fov);
const s=Math.max(.65,Math.min(1.1,Math.min(w,h*1.4)/800)),cx=w/2,cy=h/2,g=GUNS[P.inv[P.cur].id];
if(gq>1){const lg=q.createRadialGradient(cx,cy,Math.min(w,h)*.4,cx,cy,Math.hypot(w,h)*.55);lg.addColorStop(0,'rgba(0,40,70,0)');lg.addColorStop(1,'rgba(0,50,90,.28)');q.fillStyle=lg;q.fillRect(0,0,w,h);
const ly=q.createLinearGradient(0,0,0,h);ly.addColorStop(0,'rgba(255,190,120,.07)');ly.addColorStop(.5,'rgba(0,0,0,0)');ly.addColorStop(1,'rgba(40,80,140,.08)');q.fillStyle=ly;q.fillRect(0,0,w,h)}
const vg=q.createRadialGradient(cx,cy,Math.min(w,h)*.45,cx,cy,Math.hypot(w,h)*.6);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#000a');q.fillStyle=vg;q.fillRect(0,0,w,h);
/* reflexo do sol (lens flare), brilho de explosões e linhas de velocidade */
if(P.hp>0&&!zoom){const sv=theme.sun,sl=Math.hypot(...sv),ux=sv[0]/sl,uy=sv[1]/sl,uz=sv[2]/sl,dd=-Math.sin(P.yaw)*Math.cos(P.pit)*ux+Math.sin(P.pit)*uy-Math.cos(P.yaw)*Math.cos(P.pit)*uz;
if(dd>.8&&ray(P.x,P.y+P.eh,P.z,ux,uy,uz,70)>=70){const k=Math.min(1,((dd-.8)/.2)**1.5),sxp=cx+adiff(P.yaw,Math.atan2(-ux,-uz))*h/1.2,syp=cy-(Math.asin(uy)-P.pit)*h/1.2;
q.save();q.globalCompositeOperation='lighter';const fg=q.createRadialGradient(sxp,syp,0,sxp,syp,h*.6);fg.addColorStop(0,`rgba(255,235,190,${.55*k})`);fg.addColorStop(.25,`rgba(255,190,110,${.18*k})`);fg.addColorStop(1,'rgba(255,160,80,0)');q.fillStyle=fg;q.fillRect(0,0,w,h);if(gq>1){for(let i=0;i<14;i++){const a=i*.449+.2,L=h*(.7+.5*((i*5)%7)/7);q.fillStyle=`rgba(255,215,150,${.05*k})`;q.beginPath();q.moveTo(sxp,syp);q.lineTo(sxp+Math.cos(a-.035)*L,syp+Math.sin(a-.035)*L);q.lineTo(sxp+Math.cos(a+.035)*L,syp+Math.sin(a+.035)*L);q.fill()}}
for(const [t,r,a] of[[.35,.05,.25],[.7,.09,.15],[1.2,.14,.1],[-.3,.06,.12]]){q.fillStyle=`rgba(255,220,160,${a*k})`;q.beginPath();q.arc(sxp+(cx-sxp)*t,syp+(cy-syp)*t,h*r,0,7);q.fill()}q.restore()}}
if(glow>.3){q.save();q.globalCompositeOperation='lighter';const bg=q.createRadialGradient(cx,cy,0,cx,cy,Math.hypot(w,h)*.55);bg.addColorStop(0,`rgba(255,170,70,${Math.min(.35,glow*.05)})`);bg.addColorStop(1,'rgba(255,120,40,0)');q.fillStyle=bg;q.fillRect(0,0,w,h);q.restore()}
if(P.sprint&&P.moving&&P.hp>0){q.strokeStyle='rgba(255,255,255,.07)';q.lineWidth=2;q.beginPath();for(let i=0;i<22;i++){const a=i*.285+performance.now()/900,r1=Math.min(w,h)*(.38+.1*((i*7)%5)/5),r2=r1+Math.min(w,h)*.22;q.moveTo(cx+Math.cos(a)*r1*1.3,cy+Math.sin(a)*r1);q.lineTo(cx+Math.cos(a)*r2*1.3,cy+Math.sin(a)*r2)}q.stroke()}
for(const b of P.splat){q.fillStyle=`rgba(125,0,4,${Math.min(.85,b.t*.6)})`;blob(b.x*w,b.y*h,b.r*Math.min(w,h))}
const low=P.hp>0&&P.hp<35?.35+Math.sin(performance.now()/180)*.15:0,hv=Math.max(P.hurt*.8,low);
if(hv>0){const gr=q.createRadialGradient(cx,cy,Math.min(w,h)*.25,cx,cy,Math.hypot(w,h)*.55);gr.addColorStop(0,'rgba(150,0,0,0)');gr.addColorStop(1,`rgba(150,0,0,${hv})`);q.fillStyle=gr;q.fillRect(0,0,w,h)}
if(zoom){const r=Math.min(w,h)*.46;q.fillStyle='#000';q.beginPath();q.rect(0,0,w,h);q.arc(cx,cy,r,0,7,true);q.fill();q.strokeStyle='rgba(0,0,0,.85)';q.lineWidth=1.5;q.beginPath();for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]]){q.moveTo(cx+a*14,cy+b*14);q.lineTo(cx+a*r*.28,cy+b*r*.28)}q.stroke();q.fillStyle='#ff2a1a';q.beginPath();q.arc(cx,cy,2,0,7);q.fill()}
else if(P.ads>.6&&P.hp>0){if(g.sy>.12){q.shadowColor='#f00';q.shadowBlur=8;q.fillStyle='#ff2a1a';q.beginPath();q.arc(cx,cy,2.6,0,7);q.fill();q.shadowBlur=0}}
else if(P.hp>0&&g.mag){const gap=5+g.spr*250+P.recoil*10+(P.moving?5:0);const on=onTarget(P);q.lineWidth=2;q.strokeStyle=on?RED:'#7dff8a';q.beginPath();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){q.moveTo(cx+a*gap,cy+b*gap);q.lineTo(cx+a*(gap+7),cy+b*(gap+7))}q.stroke();q.fillStyle=on?RED:'#7dff8a';q.fillRect(cx-1.5,cy-1.5,3,3)}
else if(P.hp>0){q.fillStyle='#fff';q.fillRect(cx-2,cy-2,4,4)}
if(P.hit>0){const kill=P.hit>.2;q.strokeStyle=kill?RED:'#fff';q.lineWidth=kill?3.5:2;q.beginPath();for(const a of[-1,1])for(const b of[-1,1]){q.moveTo(cx+a*7,cy+b*7);q.lineTo(cx+a*16,cy+b*16)}q.stroke();if(kill&&P.head)txt('NA CABEÇA',cx,cy+38,18*s,RED,'center')}
if(P.dirT>0){const a=Math.PI+P.yaw-P.from;q.strokeStyle=`rgba(255,50,30,${Math.min(1,P.dirT)})`;q.lineWidth=7;q.beginPath();q.arc(cx,cy,70*s,a-Math.PI/2-.35,a-Math.PI/2+.35);q.stroke()}
const mobile=touch&&P.i==0&&players.length<2,bw=210*s,bh=62*s,lx=12,ly=mobile?150:h-bh-12;
plate(lx,ly,bw,bh);if(P.hp>0){txt(Math.ceil(P.hp),lx+12*s,ly+23*s,34*s,P.hp<35?RED:'#fff');bar(lx+75*s,ly+18*s,bw-87*s,10*s,P.hp/100,P.hp<35?RED:'#8fd16a');bar(lx+75*s,ly+33*s,bw-87*s,5*s,P.armor/100,BLUE)}else txt('ELIMINADO',lx+12*s,ly+23*s,26*s,RED);
txt('$'+P.money,lx+12*s,ly+49*s,18*s,'#9fdc7a');txt(P.kills+' abates',lx+bw-10*s,ly+49*s,16*s,'#a89f8a','right');
if(coop)txt(P.name,lx+4,ly-12*s,16*s,P.i?'#9fdc7a':GOLD);
if(P.hp>0){/* munição compacta na borda de baixo */
const ww=150,wh=34,wx=mobile||players.length>1?cx-ww/2+(players.length>1?w*.12:0):w-ww-12,wy=h-wh-6,mag=P.inv[P.cur].mag;plate(wx,wy,ww,wh);[1,4,2,3].forEach((s,i)=>{if(P.inv[s])txt(s,wx+10+i*14,wy-8,13,s==P.cur?GOLD:'#776f60','center')});
const nome=g.nome+(P.sil&&canSil(P.inv[P.cur].id)?' (sil.)':'');
if(g.mag){txt(P.reload>0?'--':mag,wx+42,wy+13,21,mag<=g.mag*.25?RED:GOLD,'right');txt('/'+P.inv[P.cur].res,wx+45,wy+15,12,'#a89f8a');
txt('G '+P.he,wx+ww-34,wy+13,13,P.he?'#b7d987':'#776f60','right');txt('L '+P.fl,wx+ww-8,wy+13,13,P.fl?'#dce8ff':'#776f60','right');txt('H '+(P.sm|0),wx+ww-58,wy+13,13,P.sm?'#cfd8dc':'#776f60','right');
if(P.reload>0)bar(wx+8,wy+27,ww-16,3,1-P.reload/g.rel,'#fff');else{q.font='700 10px Rajdhani,sans-serif';txt(nome,wx+ww/2,wy+27,10,'#d8d0be','center')}}
else txt(nome+' · G '+P.he+' · L '+P.fl,wx+ww/2,wy+17,13,'#d8d0be','center')}
if(P.hp>0&&(P.cr||P.sprint))txt(P.cr?'AGACHADO':'CORRENDO',lx+bw+10,ly+bh-12,14*s,'#d8d0be');
if(P.blind>0){q.fillStyle=`rgba(255,255,255,${Math.min(1,P.blind*.7)})`;q.fillRect(0,0,w,h)}
if(P.plantT>0){plate(cx-110,cy+60,220,34);txt('PLANTANDO',cx,cy+71,15,'#fff','center');bar(cx-100,cy+81,200,7,P.plantT/3,GOLD)}
else if(P.hp>0&&!bomb&&siteHere(P))txt(mobile?'Segure USAR para plantar':P.i?'Segure A ou / para plantar':'Segure E para plantar',cx,cy+75,18,GOLD,'center');
q.restore()}
function drawCommon(w,h){if(intro){introHud(w,h);return}
const two=players.length>1&&!mp,s=Math.max(.7,Math.min(1,w/800));
if(two){q.fillStyle='#000';if(w>h)q.fillRect(w/2-2,0,4,h);else q.fillRect(0,h/2-2,w,4)}
/* placar */
const al=t=>bots.filter(b=>b.team==t&&b.hp>0).length+(t?0:players.filter(P=>P.hp>0).length),tm=Math.max(0,Math.ceil(timer));
const cx=w/2,tw=250*s,top=8;plate(cx-tw/2,top,tw,46*s);
txt(score[0],cx-52*s,top+23*s,30*s,GOLD,'center');txt(score[1],cx+52*s,top+23*s,30*s,BLUE,'center');
txt((tm/60|0)+':'+String(tm%60).padStart(2,'0'),cx,top+17*s,22*s,bomb?RED:'#fff','center');txt(bomb?'BOMBA':'RODADA '+round,cx,top+35*s,11*s,bomb?RED:'#a89f8a','center');
txt(al(0)+' vivos',cx-96*s,top+23*s,14*s,GOLD,'center');txt(al(1)+' vivos',cx+96*s,top+23*s,14*s,BLUE,'center');
/* radar redondo */
const rr=Math.min(66,w*.13),rx=12+rr,ry=two&&w>h?h*.0+12+rr:12+rr,u=rr*2/(W*S)*.98;
q.save();q.beginPath();q.arc(rx,ry,rr,0,7);q.fillStyle='#100e0bcc';q.fill();q.clip();
const ox=rx-W*S*u/2,oy=ry-H*S*u/2;
MAP.forEach((row,z)=>[...row].forEach((c,x)=>{if(c=='#'||c=='c'||c=='A'||c=='B'||c=='~'){q.fillStyle=c=='~'?'#2a6b78':c=='#'?(theme.jungle?'#4d6b3f':'#8a7d60'):c=='c'?(theme.jungle?'#7a8a66':'#6b4e2c'):c=='A'?'#7a3d30':'#34507a';q.fillRect(ox+x*S*u,oy+z*S*u,S*u+.5,S*u+.5)}}));
const dot=(e,c)=>{q.fillStyle=c;q.beginPath();q.arc(ox+e.x*u,oy+e.z*u,2.6,0,7);q.fill()};
bots.forEach(b=>{if(b.hp>0&&(!b.team||players.some(P=>P.hp>0&&sees(P,P.y+1.6,b,1.4))))dot(b,b.team?RED:'#ffe2a0')});
if(bomb)dot(bomb,'#f00');players.forEach(P=>{if(P.hp<=0)return;const c=P.i?'#4dffff':'#7dff8a';dot(P,c);q.strokeStyle=c;q.lineWidth=1.5;q.beginPath();q.moveTo(ox+P.x*u,oy+P.z*u);q.lineTo(ox+(P.x-Math.sin(P.yaw)*5)*u,oy+(P.z-Math.cos(P.yaw)*5)*u);q.stroke()});
txt('A',ox+7*u,oy+6*u,13,'#fff','center');txt('B',ox+65*u,oy+6*u,13,'#fff','center');q.restore();
q.strokeStyle='#6b624e';q.lineWidth=2;q.beginPath();q.arc(rx,ry,rr,0,7);q.stroke();
/* abates */
feedL.forEach((f,i)=>{const y=16+i*24+(w<600?52:0),a=f.a.name,b=f.b.name,tag=f.head?' ✚ ':' ▸ ';q.font='700 14px Rajdhani,sans-serif';const bw=q.measureText(b).width,tg=q.measureText(tag).width,aw=q.measureText(a).width,x=w-12;
plate(x-bw-tg-aw-16,y-11,aw+tg+bw+16,22);txt(b,x-8,y,14,f.b.team?BLUE:GOLD,'right');txt(tag,x-8-bw,y,14,f.head?RED:'#fff','right');txt(a,x-8-bw-tg,y,14,f.a.team?BLUE:GOLD,'right')});
if(bannerT>0){q.globalAlpha=Math.min(1,bannerT);const size=Math.min(24,w/24);q.font=`700 ${size}px Rajdhani,sans-serif`;const mw=q.measureText(banner).width+40,y=h*(two&&h>=w?.5:.2);plate(cx-mw/2,y-22,mw,44);txt(banner,cx,y,size,GOLD,'center');q.globalAlpha=1}if(vict>0)victHud(w,h)}

/* ---------- v5: avião, vitória, gráficos ---------- */
let intro=0,introT=0,vict=0,vT=0,conf=[],fws=[],stats=[],rdmg=0,rk0=0;
const INTRO=7.4,ease=u=>u*u*(3-2*u);
function startIntro(){return;intro=1;introT=0;let a=0,b=0;[...players,...bots].forEach(e=>{e.fx=e.x;e.fz=e.z;e.tj=e.team?2.2+b++*.11:2+a++*.3});noise(2,.3,260)}
const planeAt=(atk,t)=>atk?[-30+26.7*t,24,56]:[100-25.4*t,24,6];
function jumper(e,t){if(t<e.tj)return null;const u=Math.min(1,(t-e.tj)/2.4),p=planeAt(!e.team,e.tj),k=ease(u),y=24*(1-(u<.35?(u/.35)**2*.6:.6+.4*(1-(1-(u-.35)/.65)**2)));
return{x:p[0]+(e.fx-p[0])*k,y,z:p[2]+(e.fz-p[2])*k,u,ch:u>.35&&u<1}}
function plane(d,p,dir,col){const[x,y,z]=p,w=col.map(v=>v*.8+.1);
cyl(d,[x-5*dir,y+.9,z],[x+5*dir,y+.9,z],1.1,1.1,col,7,10);cyl(d,[x+5*dir,y+.9,z],[x+7*dir,y+.9,z],1.1,.35,w,7,10);
box(d,x,y+.7,z,2.8,.25,15,w,7);box(d,x-5*dir,y+1.5,z,1.8,1.9,.18,w,7);box(d,x-5*dir,y+1.2,z,1.4,.15,4.6,w,7);
for(let i=-2;i<3;i++)for(const s of[-1,1])box(d,x+i*1.2,y+1.2,z+s*1.07,.5,.4,.1,[.1,.15,.25],7)}
function introScene(){const d=[];plane(d,planeAt(1,introT),1,[.8,.82,.78]);plane(d,planeAt(0,introT),-1,[.35,.4,.55]);
for(const e of[...players,...bots]){const j=jumper(e,introT);if(!j)continue;const col=e.team?[.2,.4,.9]:[.95,.7,.15];
soldier(d,{x:j.x,z:j.z,y:j.y,yaw:Math.atan2(e.fx-j.x,e.fz-j.z),hp:1,team:e.team||0,walk:j.ch?0:Math.sin(introT*14)*1.2,cr:j.ch?0:.6});
if(j.ch){const y=j.y;for(const[r,h]of[[1.6,0],[1.25,.18],[.8,.32]])cyl(d,[j.x,y+3+h,j.z],[j.x,y+3.1+h,j.z],r,r,col,7,10);
for(let i=0;i<4;i++){const a=i*1.571+.8;cyl(d,[j.x,y+1.8,j.z],[j.x+Math.cos(a)*1.4,y+3,j.z+Math.sin(a)*1.4],.012,.012,[.15,.15,.15],7,3)}}}
return d}
function lookAt(eye,f){const dx=f[0]-eye[0],dy=f[1]-eye[1],dz=f[2]-eye[2];return{eye,yaw:Math.atan2(-dx,-dz),pit:Math.atan2(dy,Math.hypot(dx,dz))}}
function introCam(){const t=introT;if(t<2.4)return lookAt([22,2,70],planeAt(1,t));
const j=jumper(players[0],t),p=j?[j.x,j.y+1,j.z]:planeAt(1,t),a=t*.7;return lookAt([p[0]+Math.sin(a)*7,Math.max(1.2,p[1]+1.5),p[2]+Math.cos(a)*7],p)}
function startVict(){vict=7.5;vT=0;conf=[];fws=[];players.forEach(P=>{P.k={};P.fire=false});[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.25,.07),i*180))}
function victStep(dt){vT+=dt;fx(dt);if(Math.random()<dt*70)conf.push({x:Math.random(),y:-.05,vx:rnd(.08),vy:.12+Math.random()*.2,r:3+Math.random()*4,c:`hsl(${Math.random()*360|0},90%,60%)`,a:Math.random()*6});
if(vT>.3&&Math.random()<dt*2.2){const x=.15+Math.random()*.7,y=.15+Math.random()*.35,h=Math.random()*360|0;for(let i=0;i<40;i++){const a=i/40*6.283,s=.12+Math.random()*.1;fws.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:1.2,h})}noise(.3,.3,1200)}
conf.forEach(c=>{c.x+=c.vx*dt;c.y+=c.vy*dt;c.a+=dt*8});conf=conf.filter(c=>c.y<1.1);fws.forEach(f=>{f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=.12*dt;f.t-=dt});fws=fws.filter(f=>f.t>0)}
function victCam(){const f=players.find(P=>P.hp>0)||bots.find(b=>!b.team&&b.hp>0);if(!f)return null;const a=vT*.55,ux=Math.sin(a),uz=Math.cos(a),dd=Math.max(1.2,ray(f.x,1.6,f.z,ux,0,uz,4.5)-.4),y=f.y||0;
return lookAt([f.x+ux*dd,y+1.9,f.z+uz*dd],[f.x,y+1.2,f.z])}
function fin(){vict=0;state='over';pause();$('menu').querySelector('h1').textContent=score[0]>=winN?'Vitória':'Derrota';$('play').textContent='Jogar de novo ('+score[0]+' x '+score[1]+')';if(story>=0)storyEnd(score[0]>=winN);else if(spec>=0)spEnd(score[0]>=winN)}
function introHud(w,h){const b=h*.12,k=Math.min(1,introT*2),o=Math.min(1,(INTRO-introT)*2),s=Math.min(1,w/700);q.fillStyle='#000';q.fillRect(0,0,w,b*k);q.fillRect(0,h-b*k,w,b*k);
q.globalAlpha=Math.min(1,introT)*o;txt('OPERAÇÃO POEIRA',w/2,h*.24,46*s,GOLD,'center');txt(introT<2.4?'Inserção aérea em andamento…':'Saltando sobre a zona de combate',w/2,h*.24+38*s,20*s,'#f2ead8','center');
q.globalAlpha=.7;txt('qualquer tecla ou toque para pular',w/2,h-b*.5,14,'#a89f8a','center');q.globalAlpha=1}
function victHud(w,h){const cx=w/2,cy=h*.38,k=Math.min(1,vT*1.6),e=1+Math.sin(vT*5)*.04;
q.save();q.translate(cx,cy);q.globalAlpha=.22*k;q.fillStyle=GOLD;for(let i=0;i<14;i++){const a=i/14*6.283+vT*.4;q.beginPath();q.moveTo(0,0);q.arc(0,0,Math.hypot(w,h),a,a+.12);q.fill()}q.restore();
for(const f of fws){q.globalAlpha=Math.max(0,f.t/1.2);q.fillStyle=`hsl(${f.h},100%,65%)`;q.fillRect(f.x*w,f.y*h,4,4)}
for(const c of conf){q.globalAlpha=1;q.fillStyle=c.c;q.save();q.translate(c.x*w,c.y*h);q.rotate(c.a);q.fillRect(-c.r,-c.r/2,c.r*2,c.r);q.restore()}
q.globalAlpha=1;const s=Math.min(1.2,w/600)*(.6+.4*k)*e;txt('VITÓRIA!',cx,cy,84*s,GOLD,'center');txt(score[0]+' x '+score[1],cx,cy+64*s,34*s,'#fff','center');txt('Partida vencida · parabéns!',cx,cy+100*s,18*s,'#d8d0be','center')}
function drawStats(){const c=$('stats'),g=c.getContext('2d'),S_=stats;c.hidden=!S_.length;if(!S_.length)return;g.clearRect(0,0,480,170);
const P=(x,t,f,col,bar)=>{const v=S_.map(f),mx=Math.max(1,...v),w=140,h=100,y0=140,n=Math.max(S_.length,5),st=w/n,Y=i=>y0-v[i]/mx*h;
g.font='700 13px Rajdhani,sans-serif';g.textAlign='left';g.fillStyle='#a89f8a';g.fillText(t+' (máx '+mx+')',x,16);g.strokeStyle='#fff3';g.lineWidth=1;g.beginPath();for(let i=0;i<3;i++){g.moveTo(x,y0-h*i/2);g.lineTo(x+w,y0-h*i/2)}g.stroke();
if(bar)v.forEach((a,i)=>{g.fillStyle=S_[i].w?GOLD:RED;g.fillRect(x+i*st+3,Y(i),st-6,y0-Y(i))});
else{g.strokeStyle=col;g.lineWidth=2.5;g.beginPath();v.forEach((a,i)=>i?g.lineTo(x+(i+.5)*st,Y(i)):g.moveTo(x+.5*st,Y(i)));g.stroke();g.fillStyle=col;v.forEach((a,i)=>{g.beginPath();g.arc(x+(i+.5)*st,Y(i),3.5,0,7);g.fill()})}
g.fillStyle='#a89f8a';v.forEach((a,i)=>g.fillText(i+1,x+(i+.5)*st-3,y0+15))};
P(8,'Abates',r=>r.k,0,1);P(172,'Dano causado',r=>r.d,'#ff8a47');P(336,'Dinheiro $',r=>r.m,'#9fdc7a');
g.fillStyle='#a89f8a';g.fillText('Por rodada · dourado = vencida, vermelho = perdida',8,166)}

/* ---------- menu principal e skins ---------- */
const SKINS=[{n:'Deserto',c:[.52,.4,.2]},{n:'Floresta',c:[.25,.4,.2]},{n:'Urbano',c:[.36,.36,.37]},{n:'Noturno',c:[.1,.12,.13]},{n:'Ártico',c:[.78,.82,.86]},{n:'Dourado',c:[.8,.62,.15]},{n:'Fantasma Tático',c:[.1,.1,.11],thin:.72,face:'skull'},{n:'Máscara do Grito',c:[.07,.07,.09],thin:.7,face:'scream',robe:1},{n:'Máscara de Hóquei',c:[.22,.25,.2],thin:.72,face:'hockey'},{n:'Netrunner Neon',c:[.09,.09,.13],thin:.8,face:'nr',neon:[.1,.95,1],neon2:[1,.12,.62]}];
const cyl0=cyl,ball0=ball;
function prevDraw(){const g=$('prev').getContext('2d'),S=SK(),k=S.c,c=rgb(k),d=rgb(k.map(v=>v*.42)),w=WS(),t=S.thin||1,hd=S.face||'',o=(x,y,rx,ry,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()};g.fillStyle='#1b1912';g.fillRect(0,0,240,130);
g.save();g.translate(112,0);g.scale(t,1);g.translate(-112,0);g.fillStyle=rgb(k.map(v=>v*.75));g.fillRect(90,84,20,40);g.fillRect(114,84,20,40);g.fillStyle=c;g.fillRect(84,40,56,48);g.fillRect(70,44,14,38);g.fillRect(140,44,14,38);g.fillStyle=d;g.fillRect(90,44,44,34);if(S.robe){g.fillStyle=c;g.fillRect(80,84,64,40)}if(S.neon){g.fillStyle=rgb(S.neon);g.fillRect(84,58,56,3);g.fillRect(84,86,56,3);g.fillRect(90,100,20,2);g.fillStyle=rgb(S.neon2);g.fillRect(70,60,14,2);g.fillRect(140,60,14,2);g.fillRect(114,100,20,2);g.fillRect(84,48,56,2)}g.restore();
if(hd=='skull'){o(112,26,14,15,'#111');o(112,31,9,9,'#eee');o(108,28,2.5,3,'#000');o(116,28,2.5,3,'#000');g.fillStyle='#000';g.fillRect(111,31,2,3)}
else if(hd=='scream'){o(112,25,16,17,'#0b0b0d');o(112,28,7,12,'#f0f0e6');o(109,24,1.8,3,'#000');o(115,24,1.8,3,'#000');o(112,35,2.5,4,'#000')}
else if(hd=='hockey'){o(112,26,14,15,'#1a1612');o(112,28,11,13,'#e6e6da');for(const x of[-5,5])o(112+x,24,2.2,2.2,'#000');for(let i=0;i<3;i++)for(const x of[-6,6])o(112+x,30+i*3,1,1,'#000');g.fillStyle='#b22';g.fillRect(110,20,4,2)}
else if(hd=='nr'){o(112,27,16,17,'#e9ecf6');o(112,31,11,12,'#d3946d');o(99,34,5,12,'#e9ecf6');o(125,34,5,12,'#e9ecf6');g.fillStyle='#e9ecf6';g.fillRect(100,18,26,10);g.fillStyle='#ff1fa0';g.fillRect(103,29,20,1.5);g.fillStyle='#19f3ff';g.fillRect(116,30,4,3);g.fillStyle='#111';g.fillRect(105,30,3,3)}
else{o(112,28,13,13,'#d3946d');g.fillStyle=d;g.beginPath();g.arc(112,24,14,3.14,6.28);g.fill()}
g.fillStyle=rgb(w.wd);g.fillRect(150,58,16,10);g.fillStyle=rgb(w.m2);g.fillRect(160,56,62,9);g.fillStyle=rgb(w.tan);g.fillRect(168,64,14,10)}
const WSK=[{n:'Padrão',m2:[.23,.24,.27],wd:[.5,.27,.11],tan:[.52,.42,.27]},{n:'Preto tático',m2:[.08,.08,.09],wd:[.1,.1,.11],tan:[.14,.14,.15]},{n:'Ouro',m2:[.9,.7,.2],wd:[.85,.62,.15],tan:[.95,.8,.3]},{n:'Camuflagem',m2:[.2,.3,.16],wd:[.28,.4,.2],tan:[.36,.46,.26]},{n:'Neon',m2:[.1,.5,.7],wd:[.9,.2,.5],tan:[.2,.9,.6]},{n:'Gelo',m2:[.6,.7,.8],wd:[.75,.85,.95],tan:[.85,.9,.95]},{n:'Cyberpunk',m2:[.07,.07,.12],wd:[1,.1,.55],tan:[.1,.95,1]}];
let skin=SKINS.length-1,wskin=WSK.length-1;
const SK=()=>SKINS[skin]||SKINS[0],WS=()=>WSK[wskin]||WSK[0],rgb=c=>'rgb('+c.map(v=>Math.min(255,v*255|0))+')';
function prevDraw0(){const g=$('prev').getContext('2d'),k=SK().c,c=rgb(k),d=rgb(k.map(v=>v*.42)),w=WS();g.fillStyle='#1b1912';g.fillRect(0,0,240,130);
g.fillStyle=rgb(k.map(v=>v*.75));g.fillRect(88,84,22,40);g.fillRect(114,84,22,40);g.fillStyle=c;g.fillRect(84,40,56,48);g.fillRect(70,44,14,38);g.fillRect(140,44,14,38);g.fillStyle=d;g.fillRect(90,44,44,34);
g.fillStyle='#d3946d';g.beginPath();g.arc(112,28,13,0,7);g.fill();g.fillStyle=d;g.beginPath();g.arc(112,24,14,3.14,6.28);g.fill();
g.fillStyle=rgb(w.wd);g.fillRect(150,58,16,10);g.fillStyle=rgb(w.m2);g.fillRect(160,56,62,9);g.fillStyle=rgb(w.tan);g.fillRect(168,64,14,10)}
function picker(id,list,get,set,key,pc){const el=$(id),paint=()=>[...el.children].forEach((b,i)=>b.className=i==get()?'go':'');
list.forEach((s,i)=>{const b=document.createElement('button');b.innerHTML='<i style="display:inline-block;width:12px;height:12px;margin-right:6px;border:1px solid #000;background:'+rgb(pc(s))+'"></i>'+s.n;b.onclick=()=>{set(i);try{localStorage[key]=i}catch(e){}paint();prevDraw()};el.append(b)});paint()}

$('start').onclick=()=>{story=-1;winN=5;hitman=0;ww=0;spec=-1;applyHero(0);dirty=true;$('main').hidden=true};$('tomain').onclick=()=>{story=-1;winN=5;hitman=0;ww=0;spec=-1;applyHero(0);dirty=true;$('main').hidden=false};
/* ---------- multiplayer a distância (co-op via room) ---------- */
let mp=0,mpGo=0,cliOn=0,cliRound=0,cliTgt=null,room=null,hiT=0,snapT=0,sendT=0,acts=[],evq=[],ws=new WeakSet(),shopSig='';
const r2=v=>Math.round(v*100)/100,mpStat=t=>{$('mpst').textContent=t},act=a=>{if(acts.length<12)acts.push(a)};
const _msg=msg;msg=function(t,d=2.5){_msg(t,d);if(mp=='h')evq.push(['m',t,d])};
function hostBuy(P,n){if(timer<95||bomb||P.hp<=0)return;const id=Object.keys(GUNS).find(k=>GUNS[k].nome==n&&GUNS[k].preco),pay=p=>P.money>=p&&(P.money-=p,true);
if(id){if(!(P.inv[1]?.id==id||P.inv[4]?.id==id)&&pay(GUNS[id].preco))equip(P,id)}
else if(n=='Silenciador'){if(!P.sil&&pay(400))P.sil=true}else if(n=='Colete balístico'){if(P.armor<100&&pay(650))P.armor=100}
else if(n=='Colete + capacete'){if(!(P.armor>=100&&P.helmet)&&pay(1000)){P.armor=100;P.helmet=1}}
else if(n.startsWith('Granada de fumaça')){if(!P.sm&&pay(300))P.sm=1}else if(n.startsWith('Granada de luz')){if(P.fl<2&&pay(200))P.fl++}else if(n.startsWith('Granada')){if(P.he<2&&pay(300))P.he++}
else if(n=='Munição'){if(pay(200))for(const k in P.inv)P.inv[k]=give(P.inv[k].id)}}
function hostIn(d){const P=players[1];if(!P||!d||typeof d!='object')return;const k={};for(const n of['f','b','l','r','run','crouch','jump','use'])k[n]=!!(d.k&&d.k[n]);
P.k=k;P.mx=Math.max(-1,Math.min(1,+d.mx||0));P.mz=Math.max(-1,Math.min(1,+d.mz||0));P.yaw=+d.y||0;P.pit=Math.max(-1.4,Math.min(1.4,+d.p||0));
if(d.f&&!P.fire)P.fired=false;P.fire=!!d.f;P.zoom=!!d.z;
for(const a of(Array.isArray(d.a)?d.a:[]).slice(0,12)){if(typeof a!='string')continue;if(a=='r')startReload(P);else if(a=='ghe')throwNade(P,'he');else if(a=='gfl')throwNade(P,'fl');else if(a=='gsm')throwNade(P,'sm');else if(/^s[1-4]$/.test(a))swap(P,+a[1]);else if(a.startsWith('buy:'))hostBuy(P,a.slice(4,40))}}
function hostSnap(){const ev=[];
for(const t of tracers)if(!ws.has(t)){ws.add(t);if(ev.length<8)ev.push(['t',r2(t.x),r2(t.y),r2(t.z),r2(t.dx),r2(t.dy),r2(t.dz),r2(t.max)])}
for(const b of booms)if(!ws.has(b)){ws.add(b);ev.push(['b',r2(b.x),r2(b.y),r2(b.z),b.he?1:0])}
for(const f of feedL)if(!ws.has(f)){ws.add(f);ev.push(['f',f.a.name,f.b.name,f.head?1:0,f.a.team?1:0,f.b.team?1:0])}
while(evq.length&&ev.length<14)ev.push(evq.shift());
return{m:mapa,r:round,s:score,t:r2(timer),e:endT>0?1:0,v:vict>0?1:0,o:state=='over'?1:0,b:bomb?[r2(bomb.x),r2(bomb.z)]:0,
p:players.map(p=>[r2(p.x),r2(p.y),r2(p.z),r2(p.yaw),r2(p.pit),Math.ceil(p.hp),Math.round(p.armor),p.money,p.cur,p.moving?1:0,r2(p.bob||0),p.cr?1:0,p.flash>0?1:0,p.kills,p.he,p.fl,p.helmet?1:0,p.sil?1:0,p.nohead?1:0]),
i:players.map(p=>[1,2,3,4].map(s=>p.inv[s]?[p.inv[s].id,p.inv[s].mag,p.inv[s].res]:0)),
n:nades.concat(rockets).map(n=>[r2(n.x),r2(n.y),r2(n.z),n.type=='he'?1:0]),
k:bots.map(b=>[r2(b.x),r2(b.z),r2(b.yaw),Math.ceil(b.hp),b.team?1:0,r2(b.walk),b.cr?1:0,b.flash>0?1:0,b.nohead?1:0]),ev}}
function hostTick(dt){if(!mpGo||!room)return;snapT-=dt;if(snapT<=0){snapT=.08;room.emit('st',hostSnap()).catch(()=>{})}}
function cliDeath(e,isP){const a=Math.random()*6.28,dx=Math.cos(a),dz=Math.sin(a);e.rag=ragdoll(e,dx,dz,false,1);gore(e,60,1,dx,dz);bleed(e.x,1,e.z,dx,dz,90);floorSplat(e.x+dx*.8,e.z+dz*.8,1.25,1);
for(let i=0;i<7;i++)floorSplat(e.x+rnd(1.6),e.z+rnd(1.6),.7+Math.random()*1.1,1);(e.rag.sp=e.rag.sp||[]).push({j:2,t:2});if(isP)e.deadT=0;noise(.25,.3,600)}
function cliInit(d){cliOn=1;mapa=d.m|0;buildMap();score=[0,0];coop=0;players=[newPlayer(0),newPlayer(1)];players[0].name='Você';players[1].name='Anfitrião';
players.forEach(P=>Object.assign(P,{hp:100,cur:2,y:0,vy:0,yaw:0,pit:0,cool:0,reload:0,recoil:0,flash:0,hurt:0,plantT:0,hit:0,fired:false,fire:false,zoom:false,assist:false,splat:[],dirT:0,swapT:0,eh:1.6,ads:0,rag:null,deadT:0,blind:0,throwT:0,sprint:false,bob:0,inv:{2:give('pistola'),3:give('faca')}}));
state='play';intro=0;vict=0;bots=[];cliRound=0;$('main').hidden=true;$('mp').hidden=true;resume()}
function cliIn(d){if(!d||typeof d!='object'||!Array.isArray(d.p))return;if(!cliOn)cliInit(d);if(d.m!=mapa){mapa=d.m;buildMap()}
const fresh=d.r!=cliRound;if(fresh){cliRound=d.r;bots=[];parts=[];decals=[];limbs=[];tracers=[];booms=[];nades=[];feedL=[];players.forEach(P=>{P.rag=null;P.nohead=false;P.deadT=0;P.splat=[]})}
round=d.r;score=d.s;timer=d.t;bomb=d.b?{x:d.b[0],z:d.b[1]}:null;endT=d.e;
players.forEach((P,j)=>{const a=d.p[j?0:1],me=j==0;if(!a)return;const was=P.hp;P.hp=a[5];P.armor=a[6];P.money=a[7];P.cur=a[8];P.kills=a[13];P.he=a[14];P.fl=a[15];P.helmet=a[16];P.sil=!!a[17];P.nohead=!!a[18];
P.inv={};(d.i[j?0:1]||[]).forEach((e,k)=>{if(e)P.inv[k+1]={id:e[0],mag:e[1],res:e[2]}});if(!P.inv[P.cur])P.cur=P.inv[1]?1:2;
if(was>0&&P.hp<=0)cliDeath(P,true);if(P.hp>0&&was<=0)P.rag=null;if(me&&P.hp<was&&P.hp>0){P.hurt=Math.min(1,P.hurt+.6);screenBlood(P,6,1.6)}
if(me){if(fresh||!cliTgt){P.x=a[0];P.z=a[2];P.yaw=a[3];P.pit=a[4]}cliTgt=[a[0],a[1],a[2]]}else{P.x=a[0];P.y=a[1];P.z=a[2];P.yaw=a[3];P.pit=a[4];P.moving=!!a[9];P.bob=a[10];P.cr=!!a[11];if(a[12])P.flash=.06}});
d.k.forEach((b,i)=>{let o=bots[i];if(!o)o=bots[i]={x:b[0],z:b[1],tx:b[0],tz:b[1],yaw:b[2],hp:b[3],team:b[4],name:(b[4]?'Defensor ':'Aliado ')+(i+1),walk:0,cr:0,flash:0,rag:null,mv:0};
o.tx=b[0];o.tz=b[1];o.yaw=b[2];const was=o.hp;o.hp=b[3];o.team=b[4];o.walk=b[5];o.cr=b[6];o.flash=b[7]?.06:0;o.nohead=!!b[8];if(was>0&&o.hp<=0)cliDeath(o,false)});
nades=d.n.map(n=>({x:n[0],y:n[1],z:n[2],type:n[3]?'he':'fl',t:99,vx:0,vy:0,vz:0,by:players[1]}));
for(const e of d.ev||[]){if(e[0]=='t'){tracers.push({x:e[1],y:e[2],z:e[3],dx:e[4],dy:e[5],dz:e[6],max:e[7],d:0,t:.5});noise(.15,.15,2000)}
else if(e[0]=='b'){booms.push({x:e[1],y:e[2],z:e[3],t:0,he:!!e[4]});glow=e[4]?5:7;lamp=[e[1],e[2]+.5,e[3]];noise(e[4]?1.4:.5,.5,e[4]?420:5000)}
else if(e[0]=='f')feed({name:e[1],team:e[4]},{name:e[2],team:e[5]},e[3]);else if(e[0]=='m')msg(e[1],e[2])}
if(d.v&&!vict)startVict();
if(d.o&&state!='over')fin();else if(!d.o&&state=='over'){state='play';vict=0;resume()}
const P=players[0],sig=P.money+'|'+Object.values(P.inv).map(w=>w.id).join()+P.armor+P.he+P.fl+P.sil;if(!$('shop').hidden&&sig!=shopSig){shopSig=sig;buyer=P;fill()}}
function cliStep(dt){if(!cliOn)return;bannerT-=dt;feedL=feedL.filter(f=>(f.t-=dt)>0);fx(dt);if(vict>0)victStep(dt);
const P=players[0],k=Math.min(1,dt*14);for(const b of bots){b.x+=(b.tx-b.x)*k;b.z+=(b.tz-b.z)*k}
if(cliTgt){P.x+=(cliTgt[0]-P.x)*k;P.y=cliTgt[1];P.z+=(cliTgt[2]-P.z)*k}
for(const Q of players){Q.cool-=dt;Q.recoil=Math.max(0,Q.recoil-dt*3.5);Q.flash-=dt;Q.hit-=dt;Q.dirT-=dt;Q.swapT=Math.max(0,Q.swapT-dt);Q.hurt=Math.max(0,Q.hurt-dt*1.4);Q.splat=Q.splat.filter(s=>(s.t-=dt)>0);Q.splat.forEach(s=>s.y+=s.d*dt);Q.blind=Math.max(0,Q.blind-dt);Q.throwT-=dt;if(Q.reload>0)Q.reload-=dt;if(Q.hp<=0)Q.deadT+=dt}
P.cr=!!P.k.crouch;P.eh+=((P.cr?1.05:1.6)-P.eh)*Math.min(1,dt*12);const aim=P.zoom&&P.cur!=3&&P.reload<=0;P.ads+=((aim?1:0)-P.ads)*Math.min(1,dt*14);
P.sprint=!!P.k.run&&!P.cr&&!aim&&!!P.k.f&&!P.fire;P.moving=!!(P.k.f||P.k.b||P.k.l||P.k.r||P.mx||P.mz);if(P.moving)P.bob=(P.bob||0)+dt*(P.sprint?15:P.cr?6:10);
if(P.hp>0&&P.fire&&P.cool<=0&&P.reload<=0){const w=P.inv[P.cur],g=w&&GUNS[w.id];if(g&&(g.auto||!P.fired)&&(w.id=='faca'||w.mag>0)){P.fired=true;P.cool=g.rate;if(w.id!='faca'){P.flash=.055;P.recoil=Math.min(1.6,P.recoil+(g.n>1?1.2:.33));P.pit=Math.min(1.4,P.pit+(w.id=='sniper'?.045:g.n>1?.03:.006));noise(g.scope||g.n>1?.55:.17,.35,g.scope||g.n>1?900:2400)}else P.recoil=1}}
sendT-=dt;if(sendT<=0&&room){sendT=.07;room.emit('in',{k:P.k,mx:r2(P.mx),mz:r2(P.mz),y:r2(P.yaw),p:r2(P.pit),f:P.fire?1:0,z:P.zoom?1:0,a:acts.splice(0)}).catch(()=>{})}}
/* sala ponto a ponto (WebRTC via PeerJS): o anfitrião usa o código como ID */
function peerRoom(code,host){return new Promise((res,rej)=>{if(!window.Peer)return rej({code:'sem internet ou PeerJS bloqueado'});
const h={},conns=[],fire=(e,d)=>(h[e]||[]).forEach(f=>f({data:d,isMe:false})),id='poeira-'+code,peer=host?new Peer(id):new Peer();
const wire=c=>{c.on('data',m=>m&&fire(m.e,m.d));c.on('close',()=>{const i=conns.indexOf(c);if(i>=0)conns.splice(i,1)});conns.push(c)};
const room={on:(e,f)=>{(h[e]=h[e]||[]).push(f)},emit:(e,d)=>{for(const c of conns)if(c.open)try{c.send({e,d})}catch(x){}return Promise.resolve()},leave:()=>{try{peer.destroy()}catch(x){}}};
peer.on('error',er=>rej({code:er.type==='peer-unavailable'?'sala não encontrada':er.type==='unavailable-id'?'código em uso, crie outra sala':er.type}));
if(host)peer.on('connection',c=>c.on('open',()=>wire(c)));
peer.on('open',()=>{if(host)return res(room);const c=peer.connect(id,{reliable:true});c.on('open',()=>{wire(c);res(room)})});
setTimeout(()=>rej({code:'tempo esgotado'}),12000)})}
const code4=()=>Array.from({length:4},()=>'abcdefghjkmnpqrstuvwxyz'[Math.random()*23|0]).join('');
async function mpEnter(code,host){mpStat('Conectando…');const R={join:()=>peerRoom(code,host)};
try{room=await R.join('poeira-'+code)}catch(e){return mpStat('Não consegui entrar na sala ('+(e&&e.code||'erro')+').')}
if(!host)mp='c';
room.on('hi',m=>{if(m.isMe)return;const d=m.data||{};if(host&&!d.h){mpStat('Amigo conectado! Toque em Iniciar partida.');$('mpGo').hidden=false}else if(!host&&d.h)mpStat('Conectado! Aguardando o anfitrião iniciar…')});
room.on('in',m=>{if(mp=='h'&&!m.isMe)hostIn(m.data)});room.on('st',m=>{if(mp=='c'&&!m.isMe)cliIn(m.data)});
clearInterval(hiT);hiT=setInterval(()=>{if(mpGo||cliOn)return clearInterval(hiT);room.emit('hi',{h:host?1:0}).catch(()=>{})},1500);
mpStat(host?'Sala criada. Código: '+code.toUpperCase()+' · passe para o seu amigo.':'Entrando na sala '+code.toUpperCase()+'…')}
$('mpOpen').onclick=()=>$('mp').hidden=false;
$('mpB').onclick=()=>{clearInterval(hiT);try{room&&room.leave()}catch(e){}room=null;mp=0;mpGo=0;cliOn=0;$('mpGo').hidden=true;mpStat('');$('mp').hidden=true};
$('mpH').onclick=()=>mpEnter(code4(),1);$('mpJ').onclick=()=>{const c=$('mpC').value.trim().toLowerCase();c.length==4?mpEnter(c,0):mpStat('Digite o código de 4 letras.')};
$('mpGo').onclick=()=>{coop=1;mp='h';mpGo=1;dirty=true;$('mp').hidden=true;$('main').hidden=true;$('play').click();players[1].name='Amigo'};

const STEP=1/60,MAX_STEPS=15;
let last=0,accumulator=0,renderAlpha=1,resolutionScale=1,frameAvg=1/60,adaptT=0;
function adaptQuality(dt){frameAvg+=(dt-frameAvg)*.06;adaptT+=dt;if(adaptT<2)return;adaptT=0;
if(frameAvg>1/28){const floor=touch?.6:.7;if(resolutionScale>floor+.01)resolutionScale=Math.max(floor,resolutionScale-.1);else if(gq>0){gq--;hq=gq>0;resolutionScale=.9;frameAvg=1/45;[...$('qual').children].forEach((b,i)=>b.className=i==2-gq?'go':'');msg('Gráficos reduzidos para manter a fluidez')}}else if(frameAvg<1/52&&resolutionScale<1)resolutionScale=Math.min(1,resolutionScale+.05)}
function loop(t){const dt=Math.min(.25,Math.max(0,(t-last)/1000||0));last=t;pads(dt);if(mp=='c'){cliStep(dt);accumulator=0;renderAlpha=1}else if((!paused||mp=='h')&&state=='play'){
accumulator=Math.min(accumulator+dt,STEP*MAX_STEPS);let steps=0;while(accumulator>=STEP&&steps<MAX_STEPS){update(STEP);hostTick(STEP);accumulator-=STEP;steps++}renderAlpha=accumulator/STEP;adaptQuality(dt)
}else{accumulator=0;renderAlpha=1}if(players.length)render();requestAnimationFrame(loop)}
globalThis.poeiraDiagnostics=()=>({fps:Math.round(1/Math.max(.001,frameAvg)),frameMs:+(frameAvg*1000).toFixed(2),quality:gq,resolutionScale:+resolutionScale.toFixed(2),state,paused,round,timer,bots:bots.filter(b=>b.hp>0).length,player:players[0]?{x:players[0].x,y:players[0].y,z:players[0].z,vx:players[0].vx||0,vz:players[0].vz||0,hp:players[0].hp,ammo:players[0].inv[players[0].cur]?.mag}:null,renderer:world3d?.stats()});

function pause(){paused=true;players.forEach(P=>{P.k={};P.fire=false;P.mx=P.mz=0});$('menu').hidden=false;drawStats();document.exitPointerLock?.()}
function lock(){if(!touch)try{cv.requestPointerLock()?.catch?.(()=>{})}catch(e){}}
function resume(){$('menu').hidden=true;$('shop').hidden=true;paused=false;players.forEach(P=>{P.k={};P.fire=false});lock()}
let dirty=false,hq=!touch,gq=touch?1:2,dism=true;
$('play').onclick=()=>{try{ac=ac||new AudioContext();ac.resume()}catch(e){}
if(touch)try{document.documentElement.requestFullscreen?.()?.then(()=>screen.orientation.lock?.('landscape')).catch(()=>{})}catch(e){}if(state!='play'||dirty){dirty=false;newMatch()}$('menu').querySelector('h1').textContent='Pausado';$('play').textContent='Continuar';resume()};
function choice(id,get,set){const bs=[...$(id).children],paint=()=>bs.forEach((b,i)=>b.className=i==get()?'go':'');bs.forEach((b,i)=>b.onclick=()=>{set(i);paint();if(state=='play'&&id!='dif'&&id!='dism'){dirty=true;$('play').textContent='Começar nova partida'}});paint()}
choice('dif',()=>diff,i=>diff=i);choice('mapa',()=>mapa,i=>mapa=i);choice('dism',()=>dism?0:1,i=>dism=!i);choice('qual',()=>2-gq,i=>{gq=2-i;hq=gq>0;resolutionScale=1;frameAvg=1/60;adaptT=0});choice('qtd',()=>[6,9,13].indexOf(qtd),i=>qtd=[6,9,13][i]);
choice('modo',()=>coop,i=>{coop=i;$('p2help').hidden=!i});
function shop(P){if(state!='play'||P.hp<=0||paused)return;if(timer<95||bomb){msg('A loja só abre no começo da rodada');return}paused=true;buyer=P;P.fire=false;P.k={};$('shop').hidden=false;document.exitPointerLock?.();fill();$('items').querySelector('button:not(:disabled)')?.focus()}
let buyer;
/* ---------- imagens das armas na loja (desenhadas no próprio jogo) ---------- */
const PICS={};
function gunPic(id){if(PICS[id])return PICS[id];
const c=document.createElement('canvas');c.width=440;c.height=150;const g=c.getContext('2d');g.scale(2,2);
const ST=['#6d747c','#2c3036'],DK=['#33373d','#14161a'],WD=['#a8662f','#5a3114'],PL=['#444850','#1c1e22'];
const fill=(col,y0,y1)=>{const l=g.createLinearGradient(0,y0,0,y1);l.addColorStop(0,col[0]);l.addColorStop(1,col[1]);g.fillStyle=l};
const R=(x,y,w,h,col,r=2)=>{fill(col,y,y+h);g.beginPath();g.roundRect(x,y,w,h,r);g.fill();g.strokeStyle='#0008';g.lineWidth=.8;g.stroke();g.fillStyle='#fff2';g.fillRect(x+1,y+1,Math.max(0,w-2),Math.min(1.2,h))};
const P=(pts,col)=>{const ys=pts.map(p=>p[1]);fill(col,Math.min(...ys),Math.max(...ys));g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();g.strokeStyle='#0008';g.lineWidth=.8;g.stroke()};
g.fillStyle='#0004';g.beginPath();g.ellipse(110,62,85,4,0,0,7);g.fill();
const D={
bazuca(){R(30,22,150,16,PL,7);R(20,19,16,22,DK,3);R(174,17,20,26,DK,4);R(184,21,12,18,['#e0613a','#7a2210'],2);R(60,14,16,8,DK,2);R(100,14,10,8,ST,2);P([[92,38],[104,38],[102,56],[92,56]],DK);P([[58,38],[68,38],[66,50],[58,50]],DK);R(40,24,6,12,['#19f3ff','#0b6'],1);R(150,24,6,12,['#ff1a8c','#601'],1);P([[10,24],[22,22],[22,40],[14,42]],WD)},
smg(){P([[14,24],[40,26],[40,30],[18,30]],DK);R(8,22,4,14,DK);R(36,22,56,15,PL,3);R(88,24,36,11,DK);R(120,27,30,4,ST);R(122,24,3,3,ST);P([[62,36],[74,36],[76,52],[66,54]],PL);P([[46,36],[58,36],[58,50],[48,50]],DK);R(40,20,50,3,ST,1)},
escopeta(){P([[10,22],[48,24],[48,36],[16,50],[8,36]],WD);R(48,22,34,14,ST,2);R(82,25,106,5,ST,1);R(82,32,92,5,DK,1);R(114,31,30,9,WD,3);R(184,23,3,3,ST);P([[56,36],[66,36],[64,50],[56,50]],DK);R(76,20,12,3,DK,1)},
auto12(){P([[10,22],[48,24],[48,36],[16,48],[8,36]],PL);R(48,21,46,16,DK,3);R(92,24,50,9,ST,2);R(142,26,40,5,ST,1);R(70,36,18,20,PL,5);P([[52,36],[62,36],[60,52],[52,52]],DK);R(60,16,30,4,ST,1)},
carabina(){P([[8,24],[60,26],[60,38],[18,46],[8,38]],WD);R(56,24,36,10,ST,2);R(92,26,86,6,ST,1);R(92,32,50,6,WD,2);R(176,22,4,4,ST);P([[66,34],[74,34],[72,46],[66,46]],DK);R(66,34,10,14,PL,2);R(72,20,10,4,DK,1)},
rifle(){P([[12,24],[50,26],[50,38],[18,42]],PL);R(48,22,52,14,DK,3);R(98,25,44,10,PL,3);R(140,27,40,4,ST,1);R(176,24,4,10,ST,1);P([[72,36],[84,36],[94,60],[82,60]],DK);P([[56,36],[66,36],[64,52],[56,52]],PL);R(60,17,36,5,ST,2);R(90,18,3,6,ST)},
bullpup(){P([[10,22],[40,22],[40,40],[14,44]],PL);R(34,21,96,17,DK,4);R(128,26,50,5,ST,1);R(176,23,4,10,ST,1);P([[96,38],[108,38],[106,56],[96,56]],PL);P([[66,38],[74,38],[72,52],[66,52]],DK);R(46,14,48,6,PL,2);R(52,15,8,4,['#5588aa','#223355'],1)},
msg(){P([[8,24],[56,26],[56,38],[18,48],[8,38]],WD);R(54,23,40,13,DK,3);R(92,26,92,5,ST,1);R(92,31,40,6,WD,2);R(182,22,4,4,ST);R(60,36,12,15,PL,2);R(60,14,34,6,DK,2);R(58,18,4,6,ST);R(92,18,4,6,ST);P([[84,44],[94,44],[92,60],[84,60]],PL)},
sniper(){P([[8,22],[56,24],[56,38],[16,50],[8,38]],WD);R(54,22,40,14,DK,3);R(92,26,106,4,ST,1);R(190,23,5,10,DK,1);R(64,8,70,9,PL,4);R(60,9,8,7,ST,2);R(130,9,10,7,ST,2);g.fillStyle='#6cf';g.beginPath();g.arc(137,12.5,2.5,0,7);g.fill();R(70,17,4,6,ST);R(120,17,4,6,ST);R(96,19,12,3,ST,1);R(100,36,10,10,PL,2)}};
D[id]();return PICS[id]=c.toDataURL()}
function fill(){const P=buyer;$('cash').textContent=(coop?P.name+' · ':'')+'Dinheiro: $'+P.money;$('items').innerHTML='';
const add=(n,p,fn,has,gid)=>{const b=document.createElement('button');b.textContent=n+' · $'+p;
if(gid){const g=GUNS[gid],im=new Image();im.src=gunPic(gid);im.alt=n;im.style.cssText='width:100%;height:68px;object-fit:contain;background:#1b1912;border:1px solid #3a3526;display:block';
const t=document.createElement('div');t.textContent=n+' · $'+p;const st=document.createElement('div');st.textContent='Dano '+g.dmg+(g.n>1?'×'+g.n:'')+' · Pente '+g.mag+(g.auto?' · Auto':'');st.style.cssText='font-size:12px;color:#a89f8a;font-weight:600';
b.textContent='';b.style.cssText='display:flex;flex-direction:column;gap:3px;text-align:center;padding:6px';b.append(im,t,st)}b.disabled=P.money<p||has;b.onclick=()=>{if(mp=='c'){act('buy:'+n);return}P.money-=p;fn();fill()};$('items').append(b)};
for(const id of['smg','escopeta','auto12','carabina','rifle','bullpup','msg','sniper','bazuca'])add(GUNS[id].nome,GUNS[id].preco,()=>equip(P,id),[1,4].some(s=>P.inv[s]?.id==id),id);
add('Silenciador',400,()=>P.sil=true,P.sil);add('Colete balístico',650,()=>P.armor=100,P.armor>=100);add('Colete + capacete',1000,()=>{P.armor=100;P.helmet=1},P.armor>=100&&P.helmet);
add('Granada ('+P.he+'/2)',300,()=>P.he++,P.he>=2);add('Granada de luz ('+P.fl+'/2)',200,()=>P.fl++,P.fl>=2);add('Granada de fumaça ('+(P.sm|0)+'/1)',300,()=>P.sm=1,!!P.sm);add('Munição',200,()=>{for(const k in P.inv)P.inv[k]=give(P.inv[k].id)},false)}
$('close').onclick=resume;

const K1={KeyW:'f',KeyS:'b',KeyA:'l',KeyD:'r',ShiftLeft:'run',KeyC:'crouch',Space:'jump',KeyE:'use'};
const K2={ArrowUp:'f',ArrowDown:'b',ArrowLeft:'tl',ArrowRight:'tr',Comma:'l',Period:'r',Slash:'use',KeyK:'crouch',KeyL:'run',IntlRo:'use',PageUp:'up',PageDown:'down'};
addEventListener('keydown',e=>{const c=e.code;if(intro&&!paused&&c!='Escape'){introT=INTRO;return}if(vict>0&&c!='Escape'&&vT>1.5){vT=7.5;return}if(c=='Escape'){if(!$('shop').hidden)resume();else if(state=='play'&&!paused)pause();return}if(paused){if((c=='KeyB'||c=='KeyN')&&!$('shop').hidden)resume();return}
const [P,Q]=mp?[players[0]]:players;if(c=='Space'||c.startsWith('Arrow')||c=='Slash')e.preventDefault();
if(K1[c])P.k[K1[c]]=true;if(!e.repeat&&c=='KeyG')throwNade(P,'he');if(!e.repeat&&c=='KeyF')throwNade(P,'fl');if(!e.repeat&&c=='KeyH')throwNade(P,'sm');if(c=='KeyR')startReload(P);if(c=='KeyB')shop(P);if(/Digit[1234]/.test(c))swap(P,+c[5]);
if(Q){if(c=='KeyI')Q.zoom=true;if(c=='KeyO'&&!e.repeat)throwNade(Q,'he');if(c=='KeyP'&&!e.repeat)throwNade(Q,'fl');if(K2[c]){Q.k[K2[c]]=true;Q.assist=true}if(c=='Enter'||c=='ControlRight'||c=='NumpadEnter'){e.preventDefault();Q.assist=true;if(!e.repeat){Q.fire=true;Q.fired=false}}if(c=='ShiftRight')startReload(Q);if(c=='KeyM')cycle(Q);if(c=='KeyN')shop(Q)}});
addEventListener('keyup',e=>{const [P,Q]=mp?[players[0]]:players,c=e.code;if(K1[c])P.k[K1[c]]=false;if(Q){if(K2[c])Q.k[K2[c]]=false;if(c=='Enter'||c=='ControlRight'||c=='NumpadEnter')Q.fire=false;if(c=='KeyI')Q.zoom=false}});
function look(P,dx,dy,s){if(paused||!P||P.hp<=0)return;if(P.zoom)s*=GUNS[P.inv[P.cur].id].scope?.28:.65;P.yaw-=dx*s;P.pit=Math.max(-1.4,Math.min(1.4,P.pit-dy*s))}
addEventListener('mousemove',e=>{if(!touch&&(document.pointerLockElement||e.buttons))look(players[0],e.movementX,e.movementY,.0023)});
cv.addEventListener('mousedown',e=>{if(touch||paused)return;const P=players[0];if(!document.pointerLockElement)lock();if(e.button==2)P.zoom=true;else{P.fire=true;P.fired=false}});
addEventListener('mouseup',e=>{if(touch||!players[0])return;if(e.button==0)players[0].fire=false;if(e.button==2)players[0].zoom=false});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',()=>{if(!paused)cycle(players[0])},{passive:true});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!paused&&!touch)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state=='play'&&!paused)pause()});
/* controle (jogador 2 no coop, senão jogador 1) */
let prev=[];
function pads(dt){let g;try{g=[...(navigator.getGamepads?.()||[])].find(Boolean)}catch(e){}if(!g)return;
const b=i=>!!g.buttons[i]?.pressed,hit=i=>b(i)&&!prev[i],dz=v=>Math.abs(v||0)<.18?0:v,P=players[mp?0:players.length-1];
if(hit(9)){if(!paused)pause();else if(!$('menu').hidden)$('play').click()}
if(!$('shop').hidden){const l=[...$('shop').querySelectorAll('button:not(:disabled)')],i=l.indexOf(document.activeElement);if(hit(13)||hit(15))l[(i+1)%l.length].focus();if(hit(12)||hit(14))l[(i+l.length-1)%l.length].focus();if(hit(0))document.activeElement.click();if(hit(1))resume()}
else if(P&&!paused){const mx=dz(g.axes[0]),mz=dz(g.axes[1]),ax=dz(g.axes[2]),ay=dz(g.axes[3]);
if(mx||mz||ax||ay||g.buttons.some(x=>x.pressed))P.pad=P.assist=true;
if(P.pad){P.mx=mx;P.mz=mz;look(P,ax*Math.abs(ax),ay*Math.abs(ay),3*dt);
if(hit(7)){P.fire=true;P.fired=false}if(!b(7)&&prev[7])P.fire=false;if(hit(6))P.zoom=true;if(!b(6)&&prev[6])P.zoom=false;
if(hit(4))throwNade(P,'he');if(hit(12))throwNade(P,'fl');if(hit(10))P.k.run=!P.k.run;if(hit(11))P.k.crouch=!P.k.crouch;if(hit(2))startReload(P);if(hit(3))cycle(P);if(hit(1))shop(P);P.k.use=b(0);P.k.jump=b(5)}}
prev=g.buttons.map(x=>x.pressed)}
/* toque (jogador 1) */
let stick=null,aim={},fid=null;
cv.addEventListener('pointerdown',e=>{if(!touch)return;const [px,py]=at(e);if(px<VW()*.45&&!stick){stick={id:e.pointerId,x:px,y:py};Object.assign($('stick').style,{display:'block',left:px-50+'px',top:py-50+'px'})}else aim[e.pointerId]=[px,py]});
addEventListener('pointermove',e=>{const P=players[0];const [px,py]=at(e);if(stick?.id==e.pointerId){let x=(px-stick.x)/45,y=(py-stick.y)/45;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}P.mx=x;P.mz=y;$('stick').firstChild.style.transform=`translate(${x*35}px,${y*35}px)`}
const a=aim[e.pointerId];if(a){look(P,px-a[0],py-a[1],.006);aim[e.pointerId]=[px,py]}});
const up=e=>{const P=players[0];if(stick?.id==e.pointerId){stick=null;P.mx=P.mz=0;$('stick').style.display='none';$('stick').firstChild.style.transform=''}delete aim[e.pointerId];if(e.pointerId==fid){P.fire=false;fid=null}};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
const press=(id,down,rel)=>{const b=$(id);b.onpointerdown=e=>{e.preventDefault();if(!paused)down(players[0],e)};if(rel)b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>rel(players[0])};
press('bf',(P,e)=>{P.fire=true;P.fired=false;fid=e.pointerId;aim[e.pointerId]=at(e)},P=>{P.fire=false});
press('bj',P=>P.k.jump=true,P=>P.k.jump=false);press('br',startReload);press('be',P=>P.k.use=true,P=>P.k.use=false);
press('bw',cycle);press('bg',P=>throwNade(P,'he'));press('bl',P=>throwNade(P,'fl'));
const flip=(id,get,set)=>press(id,P=>{set(P,!get(P));$(id).classList.toggle('on',!!get(P))});
flip('bm',P=>P.zoom,(P,v)=>P.zoom=v);flip('bc',P=>P.k.crouch,(P,v)=>P.k.crouch=v);flip('bs',P=>P.k.run,(P,v)=>P.k.run=v);$('bb').onclick=()=>shop(players[0]);


/* ---------- modo história ---------- */
const CH=[
{t:'Primeiro Contato',m:0,d:0,q:6,w:2,i:'Você lidera o esquadrão Poeira. Uma milícia tomou um posto avançado no deserto e cortou as comunicações da região. Entre, elimine os defensores e retome o local.',o:'O posto está livre. Nos documentos deixados para trás, o nome de um comandante aparece várias vezes: Vargas.'},
{t:'Poeira no Vento',m:1,d:0,q:6,w:3,i:'Os papéis levam a um entreposto de armas. A milícia move carregamentos por ali durante a noite. Ataque antes do próximo comboio chegar.',o:'O entreposto caiu, mas os caminhões já tinham partido. Falta descobrir para onde.'},
{t:'Linha de Frente',m:2,d:1,q:9,w:3,i:'O rastro dos caminhões termina em uma vila fortificada. Os defensores agora estão mais organizados e usam granadas. Compre bem e jogue em equipe.',o:'A vila foi limpa. Um rádio capturado fala de um esconderijo no norte, onde a neve esconde qualquer movimento.'},
{t:'Silêncio Branco',m:3,d:1,q:9,w:3,i:'Tempestade de neve, visibilidade ruim e nenhum aliado por perto. Vargas guarda aqui o dinheiro da milícia. Vá rápido e não deixe ninguém dar o alerta.',o:'O cofre estava vazio. Vargas sabia que viriam. Ele deixou uma mensagem: o último encontro será no lugar onde tudo começou.'},
{t:'Fogo Cruzado',m:0,d:2,q:9,w:4,i:'De volta ao primeiro posto, agora fortificado. Os defensores são veteranos, mirando e se movendo como soldados de verdade. Não existe erro aqui.',o:'Os veteranos caíram. Só resta o centro de comando da milícia.'},
{t:'Operação Poeira',m:1,d:2,q:13,w:4,i:'O assalto final. Todos os homens de Vargas estão ali, em grande número. Se o esquadrão vencer, a região fica livre de vez.',o:'Vargas se rendeu. A região está livre e o esquadrão Poeira cumpriu a missão. Bom trabalho, comandante.'}];
let story=-1,winN=5,stDone=0;try{stDone=+localStorage.pq||0}catch(e){}
function stList(){const L=$('chl');L.innerHTML='';CH.forEach((c,i)=>{const b=document.createElement('button');b.style.cssText='width:100%;margin:4px 0;text-align:left';b.disabled=i>stDone;b.textContent=(i>stDone?'🔒 ':i<stDone?'✔ ':'▶ ')+'Capítulo '+(i+1)+' · '+c.t;b.onclick=()=>brief(i);L.appendChild(b)})}
function toList(){spMode=0;$('spOpen').textContent='Missões especiais';$('brief').hidden=true;stList();$('story').hidden=false}
function brief(i){const c=CH[i];$('story').hidden=true;$('bTag').textContent='Capítulo '+(i+1)+' de '+CH.length;$('bT').textContent=c.t;$('bX').textContent=c.i+' Objetivo: vencer '+c.w+' rodadas.';$('bGo').textContent='Começar capítulo';$('bGo').onclick=()=>chStart(i);$('bAlt').onclick=toList;$('brief').hidden=false}
function chStart(i){$('brief').hidden=true;cutscene(i,0,()=>chGo(i))}
function chGo(i){const c=CH[i];story=i;hitman=0;ww=camp;spec=-1;applyHero(1);mapa=c.m;diff=c.d;qtd=c.q;winN=c.w;coop=0;mp=0;dirty=true;$('brief').hidden=true;$('main').hidden=true;$('play').click();msg('CAPÍTULO '+(i+1)+' · '+c.t.toUpperCase()+' · vença '+c.w+' rodadas',4)}
function storyEnd(win){const c=CH[story],last=story==CH.length-1,i=story;if(win&&stDone<i+1){stDone=i+1;try{localStorage[camp?'pw':'pq']=stDone}catch(e){}}
$('bTag').textContent=win?'Capítulo concluído':'Missão fracassada';$('bT').textContent=c.t;$('bX').textContent=win?c.o:'O esquadrão foi derrotado. Reagrupe, ajuste a compra de armas e tente de novo.';
$('bGo').textContent=win?(last?'Voltar aos capítulos':'Próximo capítulo'):'Tentar de novo';$('bGo').onclick=()=>win?(last?toList():brief(i+1)):brief(i);$('bAlt').onclick=toList;const show=()=>{$('brief').hidden=false};if(win)cutscene(i,1,show);else show()}
$('stOpen').onclick=()=>{setCamp(0);stList();$('story').hidden=false};$('stBack').onclick=()=>{$('story').hidden=true;$('main').hidden=false};

/* ---------- cenas (cutscenes) do modo história ---------- */
const WHO={'Comandante':'#ffc54d','Sgt. Lima':'#6fb3ff','Vargas':'#ff6b5a','Sgt. Hale':'#ffc54d','Cap. Reeves':'#6fb3ff','Dubois':'#7fd37a','O Ditador':'#ff6b5a','Narrador':'#d8d0be'};
const CUT=[
{bg:{s:['#d9822b','#f6d08a'],sun:1,l:['#b8702f','#8a4f22','#5a3318'],p:'d',f:1},
a:[['Sgt. Lima','Comandante, o posto fica a 400 metros. Eles cortaram o rádio e a energia.'],['Comandante','Quantos?'],['Sgt. Lima','Seis, talvez mais. Bem armados, mas desorganizados.'],['Comandante','Então entramos rápido e limpo. Esquadrão Poeira, vamos.']],
b:[['Sgt. Lima','Posto liberado. Achei papéis na sala de comando.'],['Sgt. Lima','Um nome se repete em todos eles: Vargas.'],['Comandante','Então é ele quem manda nessa gente. Vamos seguir o rastro.']]},
{bg:{s:['#3a2a5a','#e0833a'],sun:1,l:['#3b2b3a','#2a1d2b','#1a1219'],p:'d',f:1},
a:[['Sgt. Lima','Os papéis apontam para um entreposto de armas, a leste.'],['Comandante','Quando passa o próximo comboio?'],['Sgt. Lima','Ao anoitecer. Se chegarmos antes, cortamos o suprimento deles.'],['Comandante','Nada de erros. Em posição.']],
b:[['Sgt. Lima','Os caminhões já tinham saído, Comandante.'],['Comandante','Para onde?'],['Sgt. Lima','Uma vila fortificada, ao sul. Estou seguindo o rastro dos pneus.']]},
{bg:{s:['#4a2a24','#c4623a'],l:['#3a221d','#2a1713','#1a0e0c'],p:'a',r:1,f:1},
a:[['Sgt. Lima','A vila é um labirinto de becos. Eles estão preparados.'],['Comandante','Granadas, então. Compre o que precisar e mantenha o grupo unido.'],['Sgt. Lima','Entendido. Boa sorte.']],
b:[['Sgt. Lima','Achei um rádio deles. Fala de um esconderijo nas montanhas.'],['Comandante','No meio da neve. Vargas escolhe bem onde se esconde.']]},
{bg:{s:['#8fa3b8','#e8eef4'],l:['#c9d4de','#9fb0c0','#7b8ea1'],p:'s'},
a:[['Sgt. Lima','Tempestade forte. Não consigo te dar apoio aéreo.'],['Comandante','Melhor assim. Eles também não vão nos ver.'],['Sgt. Lima','O cofre da milícia está lá dentro. Vargas deve estar por perto.']],
b:[['Comandante','O cofre está vazio.'],['Vargas','(rádio) Eu sabia que viriam, soldado. Venha me ver onde tudo começou.'],['Comandante','O primeiro posto. Ele está nos esperando lá.']]},
{bg:{s:['#1c2540','#e89a5a'],sun:1,n:1,l:['#2a2230','#1c1722','#120e17'],p:'d',f:1},
a:[['Sgt. Lima','O posto virou uma fortaleza. Veteranos, Comandante.'],['Comandante','Mirando e se movendo como nós. Não vai ser fácil.'],['Vargas','(rádio) Última chance de dar meia-volta, Poeira.'],['Comandante','Isso nunca fez parte do plano.']],
b:[['Sgt. Lima','Os veteranos caíram. Só falta o centro de comando.'],['Comandante','Reúna o esquadrão. Terminamos isso agora.']]},
{bg:{s:['#05070f','#1b2440'],n:1,l:['#10131c','#0b0d14','#06070b'],p:'a',r:1,f:1},
a:[['Vargas','(rádio) Todos os meus homens estão aí. Venham buscar.'],['Sgt. Lima','São muitos, Comandante.'],['Comandante','Então vamos fazer valer cada rodada. Esquadrão Poeira, em frente.']],
b:[['Vargas','Chega... eu me rendo. Parem de atirar.'],['Sgt. Lima','Vargas está sob custódia. A região está livre.'],['Comandante','Missão cumprida. Bom trabalho, esquadrão.']]}];
let cs=null;const hsh=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
function drawCut(c,w,h,t,B,who,sp){const u=h/360;let g=c.createLinearGradient(0,0,0,h*.75);g.addColorStop(0,B.s[0]);g.addColorStop(1,B.s[1]);c.fillStyle=g;c.fillRect(0,0,w,h);
c.save();const z=1+t*.006;c.translate(w/2,h/2);c.scale(z,z);c.translate(-w/2-Math.sin(t*.2)*8*u,-h/2);
if(B.n)for(let i=0;i<70;i++){c.globalAlpha=.4+.6*Math.abs(Math.sin(t*1.5+i));c.fillStyle='#fff';c.fillRect(hsh(i)*w*1.1,hsh(i+99)*h*.45,1.5*u,1.5*u)}c.globalAlpha=1;
if(B.sun){const sx=w*.72,sy=h*.46,r=h*.06,rg=c.createRadialGradient(sx,sy,r*.2,sx,sy,r*5);rg.addColorStop(0,'#fff5d0');rg.addColorStop(.15,'#ffd78a99');rg.addColorStop(1,'#0000');c.fillStyle=rg;c.fillRect(0,0,w,h)}
B.l.forEach((col,k)=>{const base=h*(.52+.11*k);
if(k==1&&B.f){c.fillStyle=B.l[0];for(let i=0;i<9;i++){const bx=w*(.08+i*.105)+hsh(i)*20*u,bw=(26+hsh(i+5)*30)*u,bh=(30+hsh(i+9)*55)*u;c.fillStyle=B.l[0];c.fillRect(bx,base-bh-8*u,bw,bh+20*u);if(B.n)for(let j=0;j<3;j++)if(Math.sin(t*3+i*7+j)>-.7){c.fillStyle='#ffd070';c.fillRect(bx+5*u+j*8*u,base-bh+4*u,4*u,5*u)}}}
c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=12)c.lineTo(x,base+Math.sin(x/(110*u)*(1+k*.4)+k*2.3)*14*u+Math.sin(x/(37*u)+k)*4*u);c.lineTo(w,h);c.fill()});
if(B.r)for(let i=0;i<3;i++){const fx=w*(.2+i*.3),fy=h*.6,a=.5+.3*Math.sin(t*9+i*3),rg=c.createRadialGradient(fx,fy,2,fx,fy,70*u);rg.addColorStop(0,'rgba(255,170,60,'+a+')');rg.addColorStop(1,'rgba(255,90,0,0)');c.fillStyle=rg;c.fillRect(fx-80*u,fy-80*u,160*u,160*u)}
const P=B.p,vx=P=='r'?-40:P=='s'?-14:P=='a'?10:60,vy=P=='r'?420:P=='s'?35:P=='a'?-20:3;c.fillStyle=P=='a'?'#ffb070':'#fff';
for(let i=0;i<90;i++){const k=.4+hsh(i+3),x=((hsh(i)*w+t*vx*u*k)%w+w)%w,y=((hsh(i+50)*h+t*vy*u*k)%h+h)%h;c.globalAlpha=P=='d'?.18:P=='r'?.3:.7;c.fillRect(x,y,(P=='d'?14:P=='r'?1:2.2)*u*k,(P=='d'?1.2:P=='r'?16:2.2)*u*k)}c.globalAlpha=1;c.restore();
who.forEach((n,i)=>{const x=w*(who.length>1?.22+.56*i/(who.length-1):.5),on=n==sp,hero=HERO&&(n=='Comandante'||n=='Sgt. Hale'),col=hero?hc(HERO.c,on?.6:.22):on?'#15151c':'#08080b';
c.save();c.translate(x,h*.82);c.scale(u*(on?1.04:1)*(1+Math.sin(t*1.6+i)*.01),u*(on?1.04:1)*(1+Math.sin(t*1.6+i)*.01));c.fillStyle=col;c.strokeStyle=on?(WHO[n]||'#fff'):'#0000';c.lineWidth=2;
c.beginPath();c.rect(-26,-118,52,118);c.fill();c.stroke();if(hero)c.fillStyle=hc(HERO.k,on?.7:.3);c.beginPath();c.arc(0,-136,15,0,7);c.fill();c.stroke();c.fillStyle=col;
if(n=='Vargas'||n=='O Ditador'){c.beginPath();c.ellipse(0,-146,30,6,0,0,7);c.fill();c.fillRect(-14,-166,28,22)}else{c.beginPath();c.arc(0,-139,17,Math.PI,0);c.fill()}
c.lineWidth=6;c.strokeStyle=col;c.beginPath();c.moveTo(-34,-52);c.lineTo(36,-84);c.stroke();c.restore()});
const vg=c.createRadialGradient(w/2,h/2,h*.35,w/2,h/2,h*.9);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#000b');c.fillStyle=vg;c.fillRect(0,0,w,h);
const bh=Math.min(1,t*1.3)*h*.11;c.fillStyle='#000';c.fillRect(0,0,w,bh);c.fillRect(0,h-bh,w,bh)}
function endCut(){if(!cs)return;try{speechSynthesis.cancel()}catch(e){}cancelAnimationFrame(cs.raf);$('cut').hidden=true;const cb=cs.cb;cs=null;cb()}
function cutscene(i,k,cb){const sc=typeof i=='object'?i:CUT[i],L=sc[k?'b':'a'],cv=$('cutC'),c=cv.getContext('2d'),who=[...new Set(L.map(l=>l[0]))].filter(n=>n!='Narrador'),d=Math.min(2,devicePixelRatio||1);
cv.width=innerWidth*d;cv.height=innerHeight*d;cs={L,li:0,lt:k?0:-2.4,t:0,fo:0,cb,raf:0,last:performance.now()};$('cut').hidden=false;
const step=now=>{if(!cs)return;const dt=Math.min(.05,(now-cs.last)/1000),w=cv.width,h=cv.height;cs.last=now;cs.t+=dt;cs.lt+=dt;if(cs.fo>0)cs.fo+=dt;
const ln=cs.L[cs.li];drawCut(c,w,h,cs.t,sc.bg,who,cs.lt<0?'':ln[0]);
if(!k&&cs.t<2.6){c.globalAlpha=Math.max(0,Math.sin(cs.t/2.6*Math.PI));c.textAlign='center';c.fillStyle='#fff';c.font='700 '+h*.07+'px Rajdhani,sans-serif';c.fillText((sc.ti||CH[i].t).toUpperCase(),w/2,h*.45);c.fillStyle='#ffc54d';c.font='600 '+h*.035+'px Rajdhani,sans-serif';c.fillText(sc.su||'CAPÍTULO '+(i+1),w/2,h*.38);c.globalAlpha=1}
const fa=Math.max(1-cs.t*1.5,Math.min(1,cs.fo*2),0);c.fillStyle='rgba(0,0,0,'+fa+')';c.fillRect(0,0,w,h);
$('cutB').style.opacity=cs.lt<0?0:1;const tx=dtx(ln[1]);if(cs.lt>=0&&cs.said!==cs.li){cs.said=cs.li;say(ln[0],tx)}$('cutN').textContent=dn(ln[0]);$('cutN').style.color=WHO[ln[0]]||'#fff';$('cutT').textContent=tx.slice(0,Math.max(0,Math.floor(cs.lt*45)));
if(cs.fo>.5)return endCut();cs.raf=requestAnimationFrame(step)};cs.raf=requestAnimationFrame(step)}
$('cut').onclick=()=>{if(!cs||cs.fo)return;if(cs.lt<0){cs.lt=0;return}if(cs.lt*45<dtx(cs.L[cs.li][1]).length){cs.lt=99;return}if(cs.li+1>=cs.L.length)cs.fo=.001;else{cs.li++;cs.lt=0}};
$('cutSkip').onclick=e=>{e.stopPropagation();endCut()};

/* ---------- modo Hitman: contratos de sniper de cima dos prédios ---------- */
let hitman=0,hm={pc:[],pi:0,open:[]};
const _nr=newRound;newRound=function(){_nr();if(!hitman)return;const P=players[0];
hm.open=[];const wl=[];for(let z=1;z<MAP.length-1;z++)for(let x=1;x<W-1;x++){const c=MAP[z][x];if('#c~'.indexOf(c)<0)hm.open.push({x:(x+.5)*S,z:(z+.5)*S});else if(c=='#'&&[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>MAP[z+b][x+a]=='#').length>=2)wl.push({x:(x+.5)*S,z:(z+.5)*S,k:x})}
wl.sort((a,b)=>a.k-b.k);hm.pc=[.12,.37,.63,.88].map(f=>wl[Math.floor(wl.length*f)]).filter(Boolean);hm.pi=0;hm.m=undefined;
P.inv={1:give('sniper'),2:give('pistola'),3:give('faca')};P.inv[1].mag=5;P.inv[1].res=9;P.cur=1;P.armor=100;P.hp=100;
const nT=2+(round>2?1:0),gN=2+round*2,g=bots.filter(b=>b.team),p0=hm.pc[0];
g.slice(0,nT).forEach((b,i)=>{b.tg=1;b.name='Alvo '+(i+1);let p=pick(hm.open);for(let k=0;k<30&&dst(p,p0)<24;k++)p=pick(hm.open);b.x=p.x;b.z=p.z;b.path=[];b.pg=null});
bots=g.slice(0,nT+gN);timer=170;perchSet();msg('CONTRATO '+round+' · elimine '+nT+' alvos de cima do prédio',4.5)};
function perchSet(){const P=players[0],q=hm.pc[hm.pi];if(!q)return;P.x=q.x;P.z=q.z;P.y=solid(q.x,q.z);P.vy=0;P.yaw=Math.atan2(-(W*S/2-q.x),-(MAP.length*S/2-q.z));P.pit=-.2}
function perchNext(){if(!hitman||!hm.pc.length||paused||endT)return;hm.pi=(hm.pi+1)%hm.pc.length;perchSet()}
function hmTick(dt){const P=players[0],q=hm.pc[hm.pi];if(!P||!q)return;P.x=q.x;P.z=q.z;const gy=solid(q.x,q.z);if(P.y<gy)P.y=gy;if(P.vy<0)P.vy=0;
const w=P.inv[1],n=w?w.mag:0;if(hm.m!==undefined&&n<hm.m)for(const b of bots)if(b.tg&&b.hp>0&&dst(b,P)<80){let f=pick(hm.open);for(let i=0;i<5;i++){const c=pick(hm.open);if(dst(c,P)>dst(f,P))f=c}b.pg=f;b.run=8}hm.m=n}
function hmTarget(b,dt){b.run=(b.run||0)-dt;b.pt=(b.pt||0)-dt;if(!b.pg||dst(b,b.pg)<1.2||b.pt<=0){b.pg=pick(hm.open);b.pt=14}goTo(b,b.pg,b.run>0?4.6:1.6,dt)}
function hmEnd(){const P=players[0];if(bots.filter(b=>b.tg).every(b=>b.hp<=0))end(true,'alvos eliminados');else if(P.hp<=0)end(false,'você foi morto');else if(timer<=0)end(false,'o tempo acabou');else{const w=P.inv[1];if(w&&w.mag<=0&&w.res<=0&&P.reload<=0)end(false,'acabou a munição')}}
function hitmanHud(P,w,h,zoom,fov){const f=1/Math.tan(fov/2),asp=w/h,cy=Math.cos(P.yaw),sy=Math.sin(P.yaw),cp=Math.cos(P.pit),sp=Math.sin(P.pit),ex=P.x,ey=P.y+P.eh,ez=P.z,tg=bots.filter(b=>b.tg);
for(const b of tg){if(b.hp<=0)continue;const rx=b.x-ex,ry=1.9-ey,rz=b.z-ez,cz=-(rx*sy*cp-ry*sp+rz*cy*cp);if(cz<.5)continue;
const X=w/2+(rx*cy-rz*sy)/cz*f/asp*w/2,Y=h/2-(rx*sy*sp+ry*cp+rz*cy*sp)/cz*f*h/2;
q.fillStyle='#ff4a3a';q.strokeStyle='#000a';q.lineWidth=2;q.beginPath();q.moveTo(X,Y-22);q.lineTo(X+9,Y-34);q.lineTo(X,Y-46);q.lineTo(X-9,Y-34);q.closePath();q.fill();q.stroke();txt(Math.round(Math.hypot(rx,rz))+' m',X,Y-56,13,'#fff','center')}
txt('CONTRATO '+round+' · ALVOS '+tg.filter(b=>b.hp<=0).length+'/'+tg.length,w/2,74,20,GOLD,'center')}
$('hmOpen').onclick=()=>{hitman=1;ww=0;spec=-1;applyHero(0);story=-1;winN=3;coop=0;mp=0;dirty=true;$('main').hidden=true;$('play').click()};
$('perchBtn').onclick=perchNext;addEventListener('keydown',e=>{if(e.code=='KeyX')perchNext()});
setInterval(()=>{$('perchBtn').hidden=!(hitman&&!paused&&state=='play')},300);

/* ---------- campanha da Segunda Guerra (história separada, mapas próprios) ---------- */
LAYOUTS.push(["########################",
"#AAAA   #  DD  #   BBBB#",
"#AcAA      DD      BBcB#",
"#AAAA   #      #   BBBB#",
"#  c    ##    ##    c  #",
"#      c        c      #",
"###  c            c  ###",
"#      ##      ##      #",
"# c                  c #",
"#    c   cc  cc   c    #",
"#  ##              ##  #",
"# c      c    c      c #",
"#      ##      ##      #",
"#~~ ~~~ ~~~~~~~~ ~~~ ~~#",
"#~~~~~c~~~~~~~~~~c~~~~~#",
"#~~~ ~~~~~ ~~ ~~~~~ ~~~#",
"#~~c~~~~~c~~~~c~~~~~c~~#",
"#~~~~~~~~~~~~~~~~~~~~~~#",
"#####   ###  ###   #####",
"#        TTTT          #",
"#   cc   TTTT     cc   #",
"########################"],
["########################",
"#AAAA   #  DD  #   BBBB#",
"#AcAA      DD      BBcB#",
"#AAAA   #      #   BBBB#",
"# #   c  #    #  c   # #",
"#   #    #    #    #   #",
"#c   ##   c  c   ##   c#",
"# #       #  #       # #",
"#   c  ##      ##  c   #",
"###     c  ##  c     ###",
"#   #   #      #   #   #",
"# c    c  #  #  c    c #",
"#   ##            ##   #",
"##    c   #  #   c    ##",
"#   #     c  c     #   #",
"# c    ##      ##    c #",
"#   #   #  cc  #   #   #",
"#  c     #    #     c  #",
"#####   ###  ###   #####",
"#        TTTT          #",
"#   cc   TTTT     cc   #",
"########################"],
["########################",
"#AAAA   #  DD  #   BBBB#",
"#AcAA      DD      BBcB#",
"#AAAA   #      #   BBBB#",
"# ##    c      c    ## #",
"#  c   ##      ##   c  #",
"#    c            c    #",
"#~~~~~~~~~~  ~~~~~~~~~~#",
"#~~~~~~~~~~  ~~~~~~~~~~#",
"#~~~~~~~~~~  ~~~~~~~~~~#",
"#   c  ##      ##  c   #",
"# ##       cc       ## #",
"#    c   ##  ##   c    #",
"#  ##              ##  #",
"# c     c  ##  c     c #",
"#    ##          ##    #",
"#  c      c  c      c  #",
"#     ##        ##     #",
"#####   ###  ###   #####",
"#        TTTT          #",
"#   cc   TTTT     cc   #",
"########################"],
["########################",
"#AAAA   #  DD  #   BBBB#",
"#AcAA      DD      BBcB#",
"#AAAA   #      #   BBBB#",
"#  ##  ##      ##  ##  #",
"#  ##  ##  cc  ##  ##  #",
"#c         cc         c#",
"# #### ####  #### #### #",
"#        c    c        #",
"# ##  ##        ##  ## #",
"# ##  ##  c  c  ##  ## #",
"#    c            c    #",
"# ######  ####  ###### #",
"#        c    c        #",
"#c  ##    ####    ##  c#",
"#   ##            ##   #",
"# c      c    c      c #",
"#  ####  ##  ##  ####  #",
"#####   ###  ###   #####",
"#        TTTT          #",
"#   cc   TTTT     cc   #",
"########################"],
["########################",
"#AAAA   #  DD  #   BBBB#",
"#AcAA      DD      BBcB#",
"#AAAA   #      #   BBBB#",
"# ###   c  ##  c   ### #",
"# #      c    c      # #",
"#   #  ##      ##  #   #",
"#c    ##   ##   ##    c#",
"#  #      c  c      #  #",
"# ## c    ####    c ## #",
"#    #  ##    ##  #    #",
"#c   #            #   c#",
"#  ##   c  ##  c   ##  #",
"# #      ##  ##      # #",
"#   c  #        #  c   #",
"###    #  c  c  #    ###",
"#  c    ##    ##    c  #",
"# #   c          c   # #",
"#####   ###  ###   #####",
"#        TTTT          #",
"#   cc   TTTT     cc   #",
"########################"],
["########################",
"#AAAA   #  DD  #   BBBB#",
"#AcAA      DD      BBcB#",
"#AAAA   #      #   BBBB#",
"#  c   ##      ##   c  #",
"#      ##  cc  ##      #",
"### ################ ###",
"#                      #",
"# c   ##   cc   ##   c #",
"#     ##        ##     #",
"### ################ ###",
"#                      #",
"#  c  ##  c  c  ##  c  #",
"#     ##        ##     #",
"### ################ ###",
"#                      #",
"# c        cc        c #",
"#    ####      ####    #",
"#####   ###  ###   #####",
"#        TTTT          #",
"#   cc   TTTT     cc   #",
"########################"]);
THEMES.push(
{wall:[.6,.58,.52],trim:[.4,.4,.38],ground:[.66,.6,.5],crate:[.3,.32,.28],sun:[.3,.6,.4],sunC:[.9,.92,.95],amb:[.55,.6,.68],top:[.45,.5,.56],hor:[.72,.74,.75],fog:[.66,.69,.72],snow:0,foe:[.27,.31,.24]},
{wall:[.34,.28,.2],trim:[.24,.2,.14],ground:[.28,.24,.13],crate:[.36,.3,.2],sun:[.2,.75,.3],sunC:[.9,.82,.6],amb:[.38,.46,.4],top:[.2,.3,.3],hor:[.52,.58,.48],fog:[.4,.46,.38],snow:0,jungle:1,fd:.03,foe:[.27,.31,.24]},
{wall:[.58,.56,.52],trim:[.36,.38,.4],ground:[.46,.45,.43],crate:[.28,.3,.26],sun:[.4,.5,.3],sunC:[1,.95,.85],amb:[.5,.56,.66],top:[.32,.42,.58],hor:[.8,.8,.78],fog:[.7,.72,.74],snow:0,foe:[.27,.31,.24]},
{wall:[.42,.34,.3],trim:[.22,.2,.2],ground:[.26,.25,.25],crate:[.3,.3,.26],sun:[.5,.4,.3],sunC:[1.2,.8,.5],amb:[.5,.46,.5],top:[.2,.16,.16],hor:[.85,.5,.3],fog:[.45,.34,.3],snow:0,foe:[.27,.31,.24]},
{wall:[.36,.33,.31],trim:[.2,.18,.18],ground:[.28,.27,.27],crate:[.34,.32,.28],sun:[.6,.35,.3],sunC:[1.35,.7,.4],amb:[.55,.42,.42],top:[.16,.09,.07],hor:[.95,.42,.2],fog:[.42,.28,.24],snow:0,foe:[.27,.31,.24]},
{wall:[.46,.46,.44],trim:[.28,.28,.3],ground:[.3,.3,.3],crate:[.3,.28,.22],sun:[.2,.9,.2],sunC:[.7,.68,.6],amb:[.4,.4,.46],top:[.05,.05,.07],hor:[.22,.22,.25],fog:[.14,.14,.17],snow:0,foe:[.27,.31,.24]});
const WCH=[
{t:'Dia D',m:4,d:0,q:6,w:2,i:'6 de junho de 1944. Tome o bunker da praia da Normandia e abra caminho para os Aliados desembarcarem.',o:'A praia está aberta. A Resistência francesa oferece guiar o esquadrão até a fronteira alemã.'},
{t:'Floresta de Hürtgen',m:5,d:0,q:6,w:3,i:'Outono de 1944, já em território alemão. Lama, árvores e emboscadas em cada trilha.',o:'A floresta ficou para trás. O próximo obstáculo é o rio Reno.'},
{t:'Ponte do Reno',m:6,d:1,q:9,w:3,i:'Março de 1945. Assuma a ponte antes que o inimigo detone as cargas de demolição.',o:'A ponte é nossa e as tropas estão atravessando. O próximo alvo é a indústria de guerra do Ruhr.'},
{t:'Fábrica do Ruhr',m:7,d:1,q:9,w:3,i:'O coração industrial da Alemanha. Destrua a produção de munição do regime.',o:'A produção foi interrompida. O caminho até Berlim está livre.'},
{t:'Berlim em Ruínas',m:8,d:2,q:9,w:4,i:'Abril de 1945. A capital está cercada e em chamas. Avance rua por rua.',o:'O centro foi tomado. O comando inimigo está escondido no subsolo.'},
{t:'O Bunker',m:9,d:2,q:9,w:1,i:'A missão final. Entre no bunker e elimine o ditador. Não existe segunda chance.',o:'O ditador foi eliminado e o regime ruiu. A guerra na Europa chegou ao fim.'}];
const WCUT=[
{bg:{s:['#3a4552','#aab4bb'],l:['#5b6670','#434c55','#7d7463'],p:'r',r:1},
a:[['Narrador','6 de junho de 1944. A Europa está ocupada pelo regime alemão há quase cinco anos.'],['Narrador','Os Aliados lançam a maior operação anfíbia da história para libertar o continente.'],['Narrador','Esta campanha é uma ficção inspirada nesses fatos. Você é o Sargento Hale, e a sua missão vai até o fim da guerra.'],['Cap. Reeves','Sargento, a primeira onda está presa na areia. Precisamos tomar o bunker da praia.'],['Sgt. Hale','Então vamos abrir caminho. Em frente!']],
b:[['Cap. Reeves','O bunker caiu e a praia está aberta. Bom trabalho, Hale.'],['Dubois','Sou da Resistência. Posso guiar vocês pelas florestas até a fronteira alemã.'],['Sgt. Hale','Aceitamos a ajuda. Vamos.']]},
{bg:{s:['#2a3a2a','#8a9a78'],l:['#1d2a1d','#142014','#0c140c'],p:'r'},
a:[['Narrador','Outono de 1944. A floresta de Hürtgen, na Alemanha, é uma das batalhas mais duras da guerra.'],['Cap. Reeves','Árvores, lama e emboscada em cada trilha. Mantenham o grupo unido.'],['Dubois','Eles conhecem cada caminho. Vamos usar a névoa a nosso favor.']],
b:[['Cap. Reeves','A floresta é nossa, mas o caminho para o Reno ainda está fechado.'],['Sgt. Hale','Então seguimos para a ponte.']]},
{bg:{s:['#6a7a8a','#d9d2c0'],l:['#4a5560','#39434c','#2a3138'],p:'a',r:1,f:1},
a:[['Narrador','Março de 1945. O rio Reno é a última grande barreira natural antes do coração da Alemanha.'],['Cap. Reeves','A ponte ainda está de pé, mas o inimigo plantou explosivos. Temos que assumi-la antes que a destruam.'],['Sgt. Hale','Então é uma corrida contra o tempo.']],
b:[['Cap. Reeves','Ponte garantida! Nossas tropas já estão atravessando.'],['Dubois','O próximo alvo é a fábrica que abastece o exército deles, no Ruhr.']]},
{bg:{s:['#40302a','#c9783a'],l:['#2b221f','#1d1715','#120e0d'],p:'a',r:1,f:1},
a:[['Narrador','O vale do Ruhr era o coração industrial da Alemanha. Sem ele, o regime ficaria sem armas.'],['Cap. Reeves','Cada fábrica que cai é menos munição para eles. Destruam as cargas!'],['Sgt. Hale','Entramos pelos fundos e saímos antes da explosão.']],
b:[['Cap. Reeves','A produção parou. O caminho até Berlim está aberto.'],['Dubois','Falta pouco, mas o inimigo vai lutar até o fim.']]},
{bg:{s:['#2a1510','#d86a2a'],l:['#26201f','#181212','#0d0909'],p:'a',r:1,f:1},
a:[['Narrador','Abril de 1945. Berlim está cercada e em chamas. A guerra na Europa está nos seus últimos dias.'],['Cap. Reeves','Rua por rua, prédio por prédio. Não deixem nenhum atirador nas janelas.'],['Sgt. Hale','Esquadrão, comigo. Vamos terminar isso.']],
b:[['Cap. Reeves','O centro foi tomado. Os prisioneiros contaram onde o comando se esconde: um bunker, no subsolo.'],['Sgt. Hale','Então é lá que isso acaba.']]},
{bg:{s:['#050508','#1a1a22'],l:['#14141a','#0d0d12','#07070a'],p:'d'},
a:[['Narrador','Nas profundezas da cidade, o ditador que levou o mundo à guerra se esconde, cercado pelos últimos fiéis.'],['Cap. Reeves','Hale, é a missão mais importante da guerra. Encontre-o e acabe com isso.'],['Sgt. Hale','Considere feito.'],['O Ditador','Vocês chegaram tarde demais... a guerra ainda não acabou.'],['Sgt. Hale','Para você, acabou.']],
b:[['Narrador','Poucos dias depois, a Alemanha se rendeu e a guerra na Europa chegou ao fim.'],['Narrador','Milhões de pessoas perderam a vida. Que essa história nunca se repita.'],['Cap. Reeves','Missão cumprida, Sargento. Vamos para casa.']]}];
const CH0=CH.slice(),CUT0=CUT.slice();let camp=0,ww=0,wwb=null;
function setCamp(k){camp=k;spMode=0;SPL.splice(0,SPL.length,...(k?SPL1:SPL0));$('spOpen').textContent='Missões especiais';CH.splice(0,CH.length,...(k?WCH:CH0));CUT.splice(0,CUT.length,...(k?WCUT:CUT0));try{stDone=+localStorage[k?'pw':'pq']||0}catch(e){stDone=0}$('story').querySelector('h1').textContent=k?'Segunda Guerra':'Modo História'}
$('wwOpen').onclick=()=>{setCamp(1);stList();$('story').hidden=false};
const _nr2=newRound;newRound=function(){_nr2();wwb=null;if(ww)bots.forEach(b=>{if(b.team)b.name='Soldado alemão '+(b.i+1)});const sp=spec>=0?SPL[spec]:null;if(sp&&sp.time)timer=sp.time;const bc=ww&&story==CH.length-1?{n:'O Ditador',h:350}:sp&&sp.type=='boss'?{n:sp.nm,h:sp.hp}:null;if(!bc)return;const b=bots.find(b=>b.team);if(b){b.hp=b.mhp=bc.h;b.name=bc.n;wwb=b}};
function bossHud(P,w,h,fov){const f=1/Math.tan(fov/2),asp=w/h,cy=Math.cos(P.yaw),sy=Math.sin(P.yaw),cp=Math.cos(P.pit),sp=Math.sin(P.pit),b=wwb,rx=b.x-P.x,ry=2.1-(P.y+P.eh),rz=b.z-P.z,cz=-(rx*sy*cp-ry*sp+rz*cy*cp);
if(cz>.5){const X=w/2+(rx*cy-rz*sy)/cz*f/asp*w/2,Y=h/2-(rx*sy*sp+ry*cp+rz*cy*sp)/cz*f*h/2;q.fillStyle='#ff4a3a';q.beginPath();q.moveTo(X,Y-14);q.lineTo(X+8,Y-26);q.lineTo(X,Y-38);q.lineTo(X-8,Y-26);q.fill()}
txt(wwb.name.toUpperCase(),w/2,74,18,'#ff6b5a','center');q.fillStyle='#000a';q.fillRect(w/2-110,86,220,9);q.fillStyle='#d33';q.fillRect(w/2-110,86,220*Math.max(0,b.hp/b.mhp),9)}

/* ---------- missões especiais, voz das cenas e criador de soldado ---------- */
let spec=-1,spMode=0,HERO=null,voiceOn=true;try{HERO=JSON.parse(localStorage.hero||'null');voiceOn=localStorage.vz!=='0'}catch(e){}
const SPL0=[
{t:'Alvo: Capitão Rocha',type:'boss',nm:'Capitão Rocha',hp:220,m:1,d:1,q:9,w:1,bi:1,un:2,i:'Um oficial da milícia coordena o comboio e está escondido entre os defensores. Elimine o alvo marcado antes que escape.',a:[['Sgt. Lima','Comandante, o Capitão Rocha coordena o comboio. Sem ele, a milícia se desorganiza.'],['Comandante','Onde ele está?'],['Sgt. Lima','Escondido entre os guardas. Procure o homem marcado de vermelho.']],b:[['Sgt. Lima','Rocha eliminado. O comboio parou.']],o:'O oficial caiu e a milícia perdeu a coordenação.'},
{t:'Olho de Águia',type:'hit',m:2,d:1,q:9,w:2,bi:2,un:3,i:'Suba nos telhados com o rifle de precisão e elimine os alvos marcados à distância.',a:[['Sgt. Lima','Há líderes andando pela vila. Do alto dos telhados, você enxerga todos.'],['Comandante','Rifle de precisão e um tiro por alvo.'],['Sgt. Lima','Isso mesmo. Mantenha a calma.']],b:[['Sgt. Lima','Alvos eliminados. Foi um trabalho limpo.']],o:'Os líderes caíram sem que ninguém visse de onde veio o tiro.'},
{t:'Contra o Relógio',type:'time',time:55,m:3,d:2,q:6,w:2,bi:3,un:4,i:'Uma tempestade se aproxima. Você tem só 55 segundos por rodada.',a:[['Sgt. Lima','A tempestade fecha em um minuto. Entramos, plantamos e saímos.'],['Comandante','Sem tempo a perder. Vamos!']],b:[['Sgt. Lima','Bem na hora. A tempestade fechou logo depois.']],o:'Missão cumprida com segundos de sobra.'}];
const SPL1=[
{t:'Alvo: Coronel Adler',type:'boss',nm:'Coronel Adler',hp:240,m:5,d:1,q:9,w:1,bi:1,un:2,i:'Um coronel comanda a defesa da floresta e está entre os soldados. Elimine o oficial marcado para quebrar a linha inimiga.',a:[['Cap. Reeves','Sargento, o Coronel Adler coordena toda a defesa da floresta.'],['Dubois','Ele usa o uniforme comum para não ser reconhecido, mas eu sei quem ele é. Procure o marcado.'],['Sgt. Hale','Entendido. Vou até ele.']],b:[['Cap. Reeves','Adler caiu. A linha de defesa ruiu.']],o:'Sem o coronel, a defesa alemã na floresta se desfez.'},
{t:'Franco-atirador em Berlim',type:'hit',m:8,d:2,q:9,w:2,bi:4,un:4,i:'Dos telhados de Berlim, elimine os oficiais marcados com o rifle de precisão.',a:[['Cap. Reeves','Há oficiais organizando a defesa de rua. Do alto, você enxerga todos.'],['Sgt. Hale','Um tiro por alvo. Sem desperdício.'],['Cap. Reeves','Boa sorte, Sargento.']],b:[['Cap. Reeves','Oficiais neutralizados. A defesa de rua está sem comando.']],o:'Sem os oficiais, a resistência nas ruas perdeu a direção.'},
{t:'Ponte em 60 Segundos',type:'time',time:60,m:6,d:1,q:6,w:2,bi:2,un:3,i:'O inimigo vai detonar a ponte em breve. Você tem só 60 segundos por rodada.',a:[['Cap. Reeves','Ouvimos o contador deles. A ponte explode em um minuto.'],['Sgt. Hale','Então não vamos esperar. Vamos!']],b:[['Cap. Reeves','Ponte salva a tempo. Excelente trabalho.']],o:'A ponte foi salva no último instante.'}];
const SPL=SPL0.slice();
const HC=[[.3,.36,.2],[.5,.42,.25],[.2,.3,.5],[.4,.42,.45],[.5,.18,.15],[.14,.14,.16]],HK=[[.95,.78,.65],[.82,.58,.43],[.6,.4,.28],[.4,.27,.2]];
const hc=(c,k)=>'rgb('+c.map(v=>Math.round(Math.min(1,v*k*1.6)*255)).join()+')';
const dn=n=>HERO&&(n=='Comandante'||n=='Sgt. Hale')?HERO.n:n,dtx=t=>HERO?t.replace(/Hale/g,HERO.n):t;
const DEF_SKIN=SKINS.length-1;SKINS.push({n:'Seu soldado',c:[.3,.36,.2]});const CUS=SKINS.length-1;
function applyHero(on){if(on&&HERO){SKINS[CUS].c=HERO.c;SKINS[CUS].sk=HERO.k;skin=CUS}else skin=DEF_SKIN}
/* voz */
function say(who,text){if(!voiceOn||!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text.replace(/\([^)]*\)\s*/g,'')),vs=speechSynthesis.getVoices().filter(v=>/^pt/i.test(v.lang));u.lang='pt-BR';if(vs.length)u.voice=vs.find(v=>/pt-BR/i.test(v.lang))||vs[0];
const p={'Narrador':[.95,.92],'Cap. Reeves':[.75,1],'Sgt. Hale':[1,1.05],'Comandante':[1,1.05],'Sgt. Lima':[1.4,1.05],'Dubois':[1.25,1],'Vargas':[.55,.95],'O Ditador':[.4,.88]}[who]||[1,1];u.pitch=p[0];u.rate=p[1];speechSynthesis.speak(u)}catch(e){}}
$('cutVoice').textContent=voiceOn?'🔊 Voz':'🔇 Voz';
$('cutVoice').onclick=e=>{e.stopPropagation();voiceOn=!voiceOn;try{localStorage.vz=voiceOn?'1':'0';speechSynthesis.cancel()}catch(x){}$('cutVoice').textContent=voiceOn?'🔊 Voz':'🔇 Voz';if(voiceOn&&cs&&cs.lt>=0)cs.said=undefined};
/* criador de soldado */
let hd={n:'Hale',c:0,k:1};
function hPrev(){const c=$('hcv').getContext('2d'),col=HC[hd.c],sk=HK[hd.k];c.setTransform(1,0,0,1,0,0);c.fillStyle='#17150f';c.fillRect(0,0,200,220);c.translate(100,205);
c.fillStyle=hc(col,.45);c.fillRect(-18,-60,13,60);c.fillRect(5,-60,13,60);c.fillStyle=hc(col,.62);c.fillRect(-30,-125,60,70);c.fillRect(-44,-122,14,56);c.fillRect(30,-122,14,56);
c.fillStyle=hc(sk,.62);c.beginPath();c.arc(0,-146,19,0,7);c.fill();c.fillStyle=hc(col,.5);c.beginPath();c.arc(0,-150,22,Math.PI,0);c.fill();c.fillRect(-24,-152,48,6);
c.strokeStyle='#111';c.lineWidth=6;c.beginPath();c.moveTo(-40,-70);c.lineTo(44,-100);c.stroke()}
function hBuild(){for(const [id,arr,key] of[['hcol',HC,'c'],['hskin',HK,'k']]){const g=$(id);g.innerHTML='';arr.forEach((v,i)=>{const b=document.createElement('button');b.className='sw';b.style.background=hc(v,.62);b.style.outline=hd[key]==i?'3px solid #ffc54d':'none';b.onclick=()=>{hd[key]=i;hBuild();hPrev()};g.appendChild(b)})}}
$('hOpen').onclick=()=>{hd=HERO?{n:HERO.n,c:HERO.ci,k:HERO.ki}:{n:'Hale',c:0,k:1};$('hnm').value=hd.n;$('story').hidden=true;$('creator').hidden=false;hBuild();hPrev()};
$('hsave').onclick=()=>{hd.n=$('hnm').value.trim().slice(0,14)||'Hale';HERO={n:hd.n,ci:hd.c,ki:hd.k,c:HC[hd.c],k:HK[hd.k]};try{localStorage.hero=JSON.stringify(HERO)}catch(e){}$('creator').hidden=true;$('story').hidden=false};
/* missões especiais */
function spList(){const L=$('chl');L.innerHTML='';let dd=[];try{dd=JSON.parse(localStorage['sd'+camp]||'[]')}catch(e){}SPL.forEach((x,j)=>{const b=document.createElement('button'),lk=stDone<x.un;b.style.cssText='width:100%;margin:4px 0;text-align:left';b.disabled=lk;b.textContent=(lk?'🔒 ':dd[j]?'✔ ':'★ ')+x.t+(lk?' · conclua o capítulo '+x.un:'');b.onclick=()=>spBrief(j);L.appendChild(b)})}
function spBack(){$('brief').hidden=true;spMode=1;spList();$('story').hidden=false;$('spOpen').textContent='Capítulos'}
function spBrief(j){const x=SPL[j];$('story').hidden=true;$('bTag').textContent='Missão especial';$('bT').textContent=x.t;$('bX').textContent=x.i;$('bGo').textContent='Começar missão';$('bGo').onclick=()=>spStart(j);$('bAlt').onclick=spBack;$('brief').hidden=false}
const spSc=x=>({bg:(camp?WCUT:CUT0)[x.bi].bg,a:x.a,b:x.b,ti:x.t,su:'MISSÃO ESPECIAL'});
function spStart(j){$('brief').hidden=true;cutscene(spSc(SPL[j]),0,()=>spGo(j))}
function spGo(j){const x=SPL[j];spec=j;story=-1;hitman=x.type=='hit'?1:0;ww=camp;applyHero(1);mapa=x.m;diff=x.d;qtd=x.q;winN=x.w;coop=0;mp=0;dirty=true;$('main').hidden=true;$('story').hidden=true;$('play').click();msg('MISSÃO ESPECIAL · '+x.t.toUpperCase(),4)}
function spEnd(win){const x=SPL[spec],j=spec;if(win){let dd=[];try{dd=JSON.parse(localStorage['sd'+camp]||'[]')}catch(e){}dd[j]=1;try{localStorage['sd'+camp]=JSON.stringify(dd)}catch(e){}}
$('bTag').textContent=win?'Missão concluída':'Missão fracassada';$('bT').textContent=x.t;$('bX').textContent=win?x.o:'A missão falhou. Ajuste a estratégia e tente de novo.';$('bGo').textContent=win?'Missões especiais':'Tentar de novo';$('bGo').onclick=()=>win?spBack():spBrief(j);$('bAlt').onclick=toList;
const show=()=>{$('brief').hidden=false};if(win)cutscene(spSc(x),1,show);else show()}
$('spOpen').onclick=()=>{spMode=spMode?0:1;spMode?spList():stList();$('spOpen').textContent=spMode?'Capítulos':'Missões especiais'};
/* detalhes extras: rachaduras, manchas, marcas de pneu, entulho, cápsulas, vegetação; marcas, furos e placas nas paredes */
const _bm=buildMap;buildMap=function(){_bm();const w=world,th=theme,g=th.ground,hh=(x,z,i)=>(((x*73856093)^(z*19349663)^(i*83492791))>>>0)%1000/1000,
pal=[[.75,.28,.15],[.2,.4,.7],[.85,.55,.2],[.9,.75,.3]][mapa]||[.8,.3,.2];
MAP.forEach((r,z)=>[...r].forEach((ch,x)=>{const X=(x+.5)*S,Z=(z+.5)*S;
if(ch=='#'){for(const [dx,dz] of[[1,0],[-1,0],[0,1],[0,-1]]){const c=(MAP[z+dz]||'')[x+dx];if(!c||c=='#'||c=='c')continue;const t=hh(x+dx*7,z+dz*5,40),pt=(sd,y,wd,ht,col,k=0)=>box(w,X+dx*(S/2+.028)+dz*sd,y,Z+dz*(S/2+.028)+dx*sd,dx?.03:wd,ht,dx?wd:.03,col,k),sd=(hh(x,z,dx*3+dz*5+9)-.5)*S*.6;
if(t<.28){const l=.5+hh(x,z,2)*1.8;pt(sd,4.4-l,.22+hh(x,z,3)*.3,l,th.jungle?[.12,.3,.1]:th.wall.map(v=>v*.55))}
else if(t<.46){for(let i=0;i<5;i++)pt(sd+(hh(x,z,i+11)-.5)*.5,1+hh(x,z,i+17)*1.1,.07,.07,[.05,.05,.05])}
else if(t<.6){pt(sd,2.2,1.1,.55,pal);pt(sd,2.42,.7,.06,[.95,.93,.85]);pt(sd,2.62,.35,.06,[.95,.93,.85])}
else if(t<.7){pt(sd,3.1,.8,.5,[.2,.2,.22],1);for(let i=0;i<4;i++)pt(sd,3.17+i*.1,.74,.03,[.07,.07,.08],1)}}return}
if(ch=='~'||ch=='c')return;
for(let i=0;i<3;i++){const px=X+(hh(x,z,i)-.5)*S*.9,pz=Z+(hh(x,z,i+9)-.5)*S*.9,t=hh(x,z,i+20),a=hh(x,z,i+5)*6.28,ln=.8+hh(x,z,i+3)*1.4;
if(t<.18)box(w,px,.03,pz,ln,.006,.06,g.map(v=>v*.5),0,a);
else if(t<.28)box(w,px,.03,pz,.7,.006,.6,[.05,.05,.06],7,a);
else if(t<.36){for(const o of[-.45,.45])box(w,px+Math.cos(a+1.57)*o,.03,pz+Math.sin(a+1.57)*o,ln*2.2,.005,.1,g.map(v=>v*.62),0,-a)}
else if(t<.5){for(let j=0;j<3;j++)box(w,px+(hh(x,z,j+30)-.5)*.5,0,pz+(hh(x,z,j+33)-.5)*.5,.12+hh(x,z,j+36)*.2,.08+hh(x,z,j+39)*.1,.12+hh(x,z,j+42)*.15,th.wall.map(v=>v*(.7+j*.1)),1,hh(x,z,j)*3)}
else if(t<.58)for(let j=0;j<4;j++)box(w,px+j*.06,.02,pz+(hh(x,z,j)-.5)*.1,.035,.02,.035,[.85,.65,.2],7,j)
else if(t<.66&&!th.snow&&!th.jungle)for(let j=0;j<5;j++){const b=j*1.25+a;cyl(w,[px,0,pz],[px+Math.cos(b)*.3,.28+(j%2)*.1,pz+Math.sin(b)*.3],.012,.006,[.35,.27,.15],0,3)}
else if(t<.7)box(w,px,0,pz,ln,.035,.14,[.42,.3,.17],1,a);
else if(t<.78&&th.snow)box(w,px,0,pz,.9,.1,.7,[.95,.97,1],3,a);
else if(t<.78&&th.jungle){cyl(w,[px,0,pz],[px,.22,pz],.012,.012,[.2,.45,.14],0,3);ball(w,[px,.24,pz],.045,[.9,.8,.2],7,5)}}}));
world3d?.setStatic(w,staticBoxes)};
if(world3d){newMatch();paused=true;requestAnimationFrame(loop)}
