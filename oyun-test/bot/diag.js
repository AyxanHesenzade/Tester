// Diaqnostika: beam search hər dərinlikdə nə vəziyyətdədir
const S = require("./sim.js");
const lv = +process.argv[2], width = +process.argv[3] || 500;
const start = S.initLevel(lv);
const { evaluate: ev } = require("./heur.js");
function evOld(s){let h=s.cleared*10000;for(let i=0;i<20;i++){let n=0;for(let j=0;j<10;j++)n+=i<10?s.board[i*10+j]:s.board[j*10+i-10];h+=n*n*n}return h}
let beam=[start];
for(let d=0;d<start.cfg.moveLimit&&beam.length;d++){
  const next=new Map();
  for(const s of beam)for(let k=0;k<3;k++){const sid=s.pieces[k];if(s.pieces.indexOf(sid)<k)continue;
    for(let y=0;y<10;y++)for(let x=0;x<10;x++){if(!S.canPlace(s.board,sid,x,y))continue;const n=S.applyMove(s,k,x,y);
      const key=Buffer.from(n.board).toString("base64")+n.pieces.slice().sort()+n.rng;if(!next.has(key)){n.h=ev(n);next.set(key,n)}}}
  beam=[...next.values()].sort((a,b)=>b.h-a.h).slice(0,width);
  const b=beam[0];console.log(`d=${d+1} beam=${beam.length} maxCleared=${b?Math.max(...beam.map(s=>s.cleared)):0} filled=${b?b.board.reduce((a,c)=>a+c,0):0}`);
}
