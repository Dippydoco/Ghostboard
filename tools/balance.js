/* Balance check: a bot plays every hero many times. Run: node tools/balance.js 100 */
const fs=require('fs'),vm=require('vm');for(const f of['data/art','data/units','sim','run'])vm.runInThisContext(fs.readFileSync(require('path').join(__dirname,'../js',f+'.js'),'utf8'),f);
const R=G.Run,H=Object.keys(G.HEROES);let N=+process.argv[2]||150;
const wl=Array(15).fill(0),wn=Array(15).fill(0);let tt=0,tn=0,mx=0;
for(const mode of['boss','ghost'])for(const h of H){let w=0,rd=0;for(let i=0;i<N;i++){const s=R.create(mode,h,i*7919+13);while(!s.done){G.botTurn(s);const m=new G.Sim(R.team(s),s.foe.team,R.fightSeed(s));const o=m.run();tt+=m.t;tn++;mx=Math.max(mx,m.t);if(mode=='boss'){wn[s.round-1]++;if(o=='A')wl[s.round-1]++}R.settle(s,o,m);if(!s.done)R.nextRound(s)}w+=s.done=='win';rd+=s.round}console.log(mode,h,(100*w/N).toFixed(0)+'%','rounds',(rd/N).toFixed(1))}
console.log('wave win%',wl.map((x,i)=>Math.round(100*x/wn[i])).join(' '),'avg s',(tt/tn/20).toFixed(1),'max',mx/20);
let a=0,b=0;for(let i=0;i<400;i++){const t=G.starterGhost(i*2,8);t.hero=null;const o=new G.Sim(t,t,i).run();a+=o=='A';b+=o=='B'}console.log('mirror',a,b);
const t=G.starterGhost(5,9),u=G.starterGhost(6,9);const x=()=>{const m=new G.Sim(t,u,9);m.run();return m.t+m.over+m.units.map(q=>q.hp)};console.log('repeatable',x()===x());
const pw={},pn={};for(let i=0;i<1500;i++){const p=G.starterGhost(i*3+1,9),q=G.starterGhost(i*5+2,9);p.hero=q.hero=null;const o=new G.Sim(p,q,i).run();[[p,'A'],[q,'B']].forEach(([z,s])=>{for(const v of new Set(z.units.map(u=>u.id))){pn[v]=(pn[v]||0)+1;if(o==s)pw[v]=(pw[v]||0)+1}})}
console.log(Object.keys(pn).map(k=>k+':'+Math.round(100*pw[k]/pn[k])+'('+pn[k]+')').join(' '));
