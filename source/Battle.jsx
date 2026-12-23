import React,{useState,useRef,useEffect} from 'react';
import {WifiOff,Star} from 'lucide-react';
import {rider} from './art';

export function Meter({score,goal}){
 const x=(154+1864*Math.min(1,score/goal))/21.72;
 return <div className="meter" role="progressbar" aria-label="Номер вопроса" aria-valuenow={score} aria-valuemin={0} aria-valuemax={goal}>
  <div className="rail">
   <img src="/art/rail.webp" alt=""/>
   <img src="/art/fill.webp" alt="" style={{clipPath:'inset(0 '+(100-x)+'% 0 0)'}}/>
   <img src="/art/marker.webp" alt="" className="marker" style={{left:x+'%'}}/>
  </div>
  <b>Вопрос {score} / {goal}</b>
 </div>
}
const tau=2*Math.PI;
function between(min,max){return min+Math.random()*(max-min)}
function at(s,t){
 const a=(1-t)*(1-t),b=2*t*(1-t),c=t*t;
 return {x:a*s.x+b*s.cx+c*s.tx,y:a*s.y+b*s.cy+c*s.ty}
}

// The host plays every awarded point, even when a single poll delivers a whole volley.
function projector(stage,initial,showScore,sound){
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d'),enemy=stage.querySelector('.adversary');
 const star=new Image();star.src='/art/spark.webp';
 const crew=new Map(Array.from(stage.querySelectorAll('[data-actor]'),e=>[e.dataset.actor,e]));
 const wait=[],flights=[],blasts=[],particles=[],smiles=new Map();
 let width,height,k,raf,queued=initial,score=initial,next=0,lastChime=-100,playing=true;
 const resize=()=>{
   width=stage.clientWidth;height=stage.clientHeight;
   const d=Math.min(window.devicePixelRatio||1,1.6);
   canvas.width=width*d;canvas.height=height*d;ctx.setTransform(d,0,0,d,0,0);
   k=Math.max(.55,Math.min(height/810,width/1190,2));
 };
 const watcher=new ResizeObserver(resize);watcher.observe(stage);resize();
 const sparkle=(x,y,r,angle,color)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();
   for(let j=0;j<8;j++){
     const a=j*tau/8,v=j%2?r*.24:r;
     ctx.lineTo(Math.cos(a)*v,Math.sin(a)*v);
   }
   ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.restore();
 };
 function glow(x,y,r,hot=false){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fff');g.addColorStop(.2,hot?'#ffdd78ef':'#93edffef');
    g.addColorStop(.48,hot?'#ff841872':'#409dff88');g.addColorStop(1,'#0c55d000');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 function shard(pos,time,power,trail=false){
    const a=between(-Math.PI,Math.PI),v=between(70,430)*k*power;
    particles.push({x:pos.x,y:pos.y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,spin:between(-7,7),
        color:['#fffbe5','#8eefff','#ffca62','#defeff'][Math.floor(Math.random()*4)],
        time,life:trail?between(180,390):between(420,970),r:k*between(3,12)*(trail?.55:1),trail});
 }
 function launch({id,final},t,base){
   const actor=crew.get(id),rect=actor?.querySelector('.broom').getBoundingClientRect();
   const x=rect?rect.left+rect.width*(rect.left+rect.width*.5<base.left+width*.5?.72:.28)-base.left:width*.5;
   const y=rect?rect.top+rect.height*.48-base.top:height*.77;
   if(actor){
     actor.classList.add('casting');smiles.set(actor,t+1610);
     if(!reduced)actor.querySelector('.surge').animate?.([
      {transform:'translateY(0)'},{transform:'translateY(4%) rotate(-4deg)',offset:.14},
      {transform:'translateY(-14%) rotate(6deg)',offset:.39},{transform:'translateY(1%)',offset:.78},
      {transform:'translateY(0)'}],{duration:760,easing:'ease-in-out'});
   }
   const bend=(x<width/2?-1:1)*between(65,142)*k;
   flights.push({x,y,final,cx:(x+width*.5)*.5+bend,cy:y*.41,t:t+(reduced?0:140),side:bend<0?-1:1,
     dt:reduced?200:745,angle:between(0,tau),last:0,aim:between(-.035,.035)});
 }
 function impact(s,t){
   score++;showScore(score);
   const final=s.final,point={x:s.tx,y:s.ty,time:t,final};
   blasts.push(point);
   if(!reduced){
     for(let n=0;n<(final?95:32);n++)shard(point,t,final?1.65:1);
     if(!final)enemy.querySelector('.recoil').animate?.([
      {transform:'translate(0,0)',filter:'brightness(1)'},
      {transform:'translate('+(-s.side*2)+'%,-6%) rotate('+(-s.side*5)+'deg)',filter:'brightness(2.7) saturate(.35)',offset:.14},
      {transform:'translate(0,2%) rotate('+(s.side*2)+'deg)',filter:'brightness(1.12)',offset:.49},
      {transform:'translate(0,0)',filter:'brightness(1)'}
     ],{duration:510,easing:'ease-out'});
   }
   if(t-lastChime>120||final){sound(final?'win':'hit');lastChime=t}

 }
 function paintStar(s,t){
   const u=Math.max(0,(t-s.t)/s.dt),p=u*(.68+.32*u),pos=at(s,p);
   if(!reduced){
    for(let i=12;i>0;i--){
     const pre=at(s,Math.max(0,p-.014*i)),post=at(s,Math.max(0,p-.014*(i-1)));
     ctx.lineCap='round';ctx.globalAlpha=(1-i/13)*.82;
     ctx.strokeStyle='#47bfff';ctx.lineWidth=k*18*(1-i/13);
     ctx.beginPath();ctx.moveTo(pre.x,pre.y);ctx.lineTo(post.x,post.y);ctx.stroke();
     ctx.strokeStyle='#fff';ctx.lineWidth*=.32;ctx.stroke();
    }
    if(t-s.last>29){shard(pos,t,.22,true);s.last=t}
   }
   ctx.globalAlpha=1;
   const r=k*(t<s.t?12+Math.max(0,140+t-s.t)*.36:62+14*Math.sin(u*Math.PI));
   glow(pos.x,pos.y,r*.76);
   if(star.complete&&star.naturalWidth){
     ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(s.angle+p*4*s.side);ctx.drawImage(star,-r,-r,r*2,r*2);ctx.restore();
   }else sparkle(pos.x,pos.y,r*.5,p*5,'#e9ffff');
 }
 function paintBurst(b,u){
    const {x,y,final}=b,scale=(final?1.8:1)*k*(reduced?.55:1);
    const radius=scale*(43+109*(1-(1-u)**3));
    ctx.globalAlpha=(1-u)**1.6;glow(x,y,radius*1.22,final);
    ctx.lineWidth=scale*(1+5*(1-u));ctx.strokeStyle='#abf5ff';
    ctx.beginPath();ctx.arc(x,y,radius*.84,0,tau);ctx.stroke();
    for(let i=0;i<8;i++){
      const angle=tau*i/8+.18+u*.32,reach=radius*(i%2?.65:1.24);
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=i%2?'#ffc56f':'#cbfbff';
      ctx.beginPath();ctx.moveTo(0,-8*scale*(1-u));ctx.lineTo(reach,0);ctx.lineTo(0,8*scale*(1-u));ctx.fill();ctx.restore();
    }
    sparkle(x,y,scale*74*(1-u),u*1.2,'white');
 }
 function tick(t){
   raf=0;if(!playing)return;
   const base=stage.getBoundingClientRect();
   if(wait.length&&t>=next){
      launch(wait.shift(),t,base);
      next=t+(reduced?35:Math.min(123,1750/(wait.length+1)));
   }
   for(const [player,until] of smiles)if(t>=until){player.classList.remove('casting');smiles.delete(player)}
   ctx.clearRect(0,0,width,height);
   ctx.globalCompositeOperation='lighter';
   if(flights.length){
     const box=enemy.getBoundingClientRect();
     for(let i=0;i<flights.length;i++){
       const s=flights[i];
       s.tx=box.left-base.left+box.width*(.505+s.aim);
       s.ty=box.top-base.top+box.height*.612;
       if(t>=s.t+s.dt){impact(s,t);flights.splice(i--,1)}else paintStar(s,t);
     }
   }
   if(blasts.length>1)ctx.globalCompositeOperation='source-over';
   for(let i=blasts.length-1;i>=0;i--){
     const b=blasts[i],u=(t-b.time)/(b.final?1190:605);
     if(u>=1)blasts.splice(i,1);else paintBurst(b,u);
   }
   ctx.globalCompositeOperation='lighter';
   for(let i=particles.length-1;i>=0;i--){
     const a=particles[i],dt=(t-a.time)/1000,u=(t-a.time)/a.life;
     if(u>=1){particles.splice(i,1);continue}
     ctx.globalAlpha=1-u*u;
     const x=a.x+a.dx*dt*(1-u*.37),y=a.y+a.dy*dt*(1-u*.37)+k*265*dt*dt;
     sparkle(x,y,a.r*(1-u*.89),dt*a.spin,a.color);
   }
   ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;

   if(wait.length||flights.length||blasts.length||particles.length||smiles.size)raf=requestAnimationFrame(tick);
 }
 return {
   sync(q){
     const hits=q.hits||[];
     const before=q.score-hits.length;
     if(queued<before){queued=score=before;showScore(score)}
     while(queued<q.score){
       wait.push({id:hits[queued-before],final:q.index===q.total&&queued+1===q.score});
       queued++;
     }
     if(!raf&&wait.length)raf=requestAnimationFrame(tick);
   },
   destroy(){playing=false;watcher.disconnect();cancelAnimationFrame(raf)}
 };
}
export function Battle({room,sound,children}){
 const {quiz:q,players}=room;
 const initial=q.score-(q.hits?.length||0);
 const [score,setScore]=useState(initial);
 const won=q.stage==='done';
 const stage=useRef(),controller=useRef();
 useEffect(()=>{
    controller.current=projector(stage.current,initial,setScore,sound);
    return ()=>controller.current.destroy();
 },[]);
 useEffect(()=>{controller.current.sync(q)},[q.score]);
 const rows=players.length<=5?1:players.length<=14?2:3,columns=Math.ceil(players.length/rows);
 return <section className={'duel row-'+rows+(won?' won':'')} ref={stage}>
    {!won&&<div className="teamStars"><Star fill="currentColor"/>Очки команды <b>{score}</b></div>}
    <div className={'adversary'+(q.stage==='reveal'&&q.index===q.total&&q.score?' closing':'')}><div className="vanish"><div className="recoil"><img src="/art/night.webp" alt="Злодей" draggable={false}/></div></div></div>
    <div className="squad" style={{'--cols':columns,'--rows':rows}}>
      {players.map((p,i)=>{
        const mirror=i%columns>=(Math.min(columns,players.length-Math.floor(i/columns)*columns))/2;
        return <div className={'flyer'+(p.online?'':' unavailable')} key={p.id} data-actor={p.id} style={{'--stagger':-i*1.337+'s','--period':(3.9+(i*7%6)*.35)+'s','--face':mirror?-1:1}}>
          <div className="broom"><div className="surge">
           <img className="idle" src={rider(p.shape)} alt="" draggable={false}/><img className="joy" src={rider(p.shape,true)} alt="" draggable={false}/>
          </div></div>
          <span className="name" title={p.name}>{!p.online&&<WifiOff size={14}/>}{p.name}</span>
        </div>
      })}
    </div>
    <canvas aria-hidden="true"/>
    {won&&<div className="finish">{children}</div>}
 </section>
}
