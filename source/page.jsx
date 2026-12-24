'use client';
import React, {useState,useEffect,useRef} from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {Show,acts,finalePhases} from "./Show";
import {Clock3,Layers,Vote,Clapperboard,Theater,ArrowRight,AlignLeft,Music,MessageCircleMore,Check,Copy,DoorOpen,House,Mail,Maximize,Minimize,Play,RotateCcw,Smartphone,Volume2,VolumeX,X,UsersRound,Snowflake,Gift,WifiOff,Search,Hourglass} from 'lucide-react';
import {Battle,Meter} from './Battle';
import {Shape,shapeNames,rider,Toy,Envelope,Title,Snow,IntroPictures} from './art';

let audio,muted=false;
function sound(type='click'){
 if(muted || typeof window==='undefined')return;
 try{
  const ac=audio||=new (window.AudioContext||window.webkitAudioContext)();
  if(ac.state==='suspended')ac.resume();
  if(type==='hit'){
   const thud=ac.createOscillator(),level=ac.createGain(),t=ac.currentTime;
   thud.frequency.setValueAtTime(260,t);thud.frequency.exponentialRampToValueAtTime(49,t+.18);
   level.gain.setValueAtTime(.13,t);level.gain.exponentialRampToValueAtTime(.0001,t+.26);
   thud.connect(level).connect(ac.destination);thud.start();thud.stop(t+.27);
  }
  const notes=type==='bell'?[784,1175,1568]:type==='win'?[523,659,784,1047,1319]:type==='hit'?[988,1568,1976]:type==='correct'?[659,988]:type==='wrong'?[330,277]:[784];
  notes.forEach((hz,i)=>{
   const tone=ac.createOscillator(),gain=ac.createGain(),start=ac.currentTime+.115*i;
   tone.type='sine';tone.frequency.value=hz;gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(type==='hit'?.033:.085,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+(type==='click'?.22:.78));
   tone.connect(gain).connect(ac.destination);tone.start(start);tone.stop(start+.8);
  });
 }catch{}
}
const keygen=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>b.toString(16).padStart(2,'0')).join('');
// Some in-app browsers throw even when retrieving the storage object.
// An active room uses React state, so persistence can safely be optional.
function updateAddress(path){
 try{history.replaceState({},'',path)}catch{}
}
function read(store,key){
 try{return JSON.parse(window[store].getItem(key))}catch{return null}
}
function save(store,key,value){
 try{
   if(value)window[store].setItem(key,JSON.stringify(value));
   else window[store].removeItem(key);
 }catch{}
}
const api=async(body)=>{
 const sent=Date.now(),ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),10000);
 try{
   const res=await fetch('/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:ctl.signal,cache:'no-store'});
   if(res.status>=500)throw Error();
   const data=await res.json();return {...data,received:Date.now(),trip:Date.now()-sent};
 }finally{clearTimeout(timer)}
};
// Original 16-bar music-box waltz. Schedule only on the host.
function carol(){
 if(!audio)return;
 const ac=audio,bus=ac.createGain(),beat=.61;
 bus.gain.value=.46;bus.connect(ac.destination);
 const chords=[[50,57,66],[43,55,62],[47,54,62],[45,52,61],[43,55,62],[50,57,66],[40,55,59],[45,52,61],
 [50,57,66],[43,55,62],[47,54,62],[45,52,61],[43,55,62],[40,55,59],[45,52,61],[50,57,66]];
 const tune=[[78,0,81],[79,0,74],[78,76,74],[73,0,0],[71,74,79],[78,0,74],[76,0,79],[81,0,0],
 [81,78,86],[83,0,79],[78,0,74],[76,0,0],[79,78,74],[71,0,76],[73,76,81],[74,0,0]];
 function note(n,start,gain,length){
  const o=ac.createOscillator(),g=ac.createGain();
  o.frequency.value=440*2**((n-69)/12);o.connect(g).connect(bus);
  g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(gain,start+.027);
  g.gain.exponentialRampToValueAtTime(.00001,start+length);
  o.start(start);o.stop(start+length);
 }
 let at=ac.currentTime+.12,i=0;
 function schedule(){
  if(ac.state!=='running')return;
  if(at<ac.currentTime)at=ac.currentTime+.05;
  while(at<ac.currentTime+.7){
   const bar=Math.floor(i/3)%16,k=i%3,n=tune[bar][k];
   note(chords[bar][k],at,k?.019:.032,k?1.55:2.9);
   if(n){note(n,at,.037,2.4);note(n+12,at,.007,1.25);note(n+24,at,.0025,.42)}
   i++;at+=beat;
  }
 }
 schedule();const timer=setInterval(schedule,230);
 return ()=>{clearInterval(timer);bus.gain.setTargetAtTime(0,ac.currentTime,.065);setTimeout(()=>bus.disconnect(),500)};
}
const steps=['Прочитайте свой термин и определение. Обсудите, у кого какая часть письма.','Чтобы отдать термин, выберите его, нажмите «Передать игроку» и коснитесь имени.','Нажмите на термин, затем на определение. Поставьте галочку. Когда все будут готовы, игра проверит письма.'];
function Btn({icon:Icon,children,kind='primary',className='',...props}){
 return <button type="button" className={'btn '+kind+' '+className} {...props}>{Icon&&<Icon aria-hidden="true" fill={Icon===Play?'currentColor':'none'}/>}{children}</button>
}
function IconBtn({icon:Icon,label,...props}){
 return <button type="button" className="iconbtn" title={label} aria-label={label} {...props}><Icon/></button>
}
function Modal({children,close,title}){
 const dialog=useRef();
 useEffect(()=>{const d=dialog.current;d.showModal();return ()=>d.close()},[]);
 return <dialog ref={dialog} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}><div className="dialogBody"><div className="bar"><h2>{title}</h2><IconBtn icon={X} label="Закрыть" onClick={close}/></div>{children}</div></dialog>
}
function Code({close,enter}){
 const [code,set]=useState('');
 return <Modal title="Войти в комнату" close={close}><form className="stack" onSubmit={e=>{e.preventDefault();enter(code)}}><label>Код комнаты<input type="text" placeholder="000000" inputMode="numeric" pattern="[0-9]{6}" autoFocus maxLength={6} value={code} onChange={e=>set(e.target.value.replace(/\D/g,''))}/></label><Btn type="submit" disabled={code.length!==6}>Далее</Btn></form></Modal>
}
function Join({code,act,pending,home,session}){
 const [name,setName]=useState(session.name||''),[shape,setShape]=useState(session.shape??-1);
 const [issue,setIssue]=useState('');
 const state=useRef({name,shape}),serial=useRef(session.seq||0);
 state.current={name,shape};
 useEffect(()=>{
   let mounted=true;
   const remember=()=>save('sessionStorage','snowBuild'+code,{token:session.token,seq:serial.current,name,shape});
   remember();
   const send=async(cancel=false)=>{
     const seq=++serial.current;
     if(cancel)save('sessionStorage','snowBuild'+code,null);
     else remember();
     try{
       const r=await api({code,token:session.token,action:'preview',...state.current,seq,cancel});
       if(mounted&&seq===serial.current)setIssue(r.gone?'Комната закрыта или код неверен':r.error||'');
     }catch{if(mounted&&seq===serial.current)setIssue('Связь прервалась. Подключаемся…')}
   };
   session.cancel=()=>send(true);
   const initial=setTimeout(send,serial.current?100:0);
   const heartbeat=setInterval(send,9000);
   const resume=()=>{if(!document.hidden)send()};
   document.addEventListener('visibilitychange',resume);
   return ()=>{mounted=false;clearTimeout(initial);clearInterval(heartbeat);document.removeEventListener('visibilitychange',resume)};
 },[session,code,name,shape]);
 return <section className="mobile join panel">
   <div className="roommark"><Smartphone size={19}/>Комната {code}</div>
   <h1>Выберите персонажа</h1>
   <form onSubmit={e=>{e.preventDefault();if(!pending&&name.trim()&&shape>=0)act('join',{name,shape})}} className="stack">
    <div className="choose">{shapeNames.map((item,i)=><button type="button" key={i} aria-label={item} aria-pressed={shape===i} onClick={()=>setShape(i)}><Shape n={i} happy={shape===i}/>{shape===i&&<Check/>}</button>)}</div>
    <label>Ваше имя<input value={name} placeholder="Введите имя" onChange={e=>setName(e.target.value)} autoComplete="off" maxLength={16} required/></label>
    {issue&&<div role="status">{issue}</div>}
    <Btn type="submit" disabled={pending||!name.trim()||shape<0}>Присоединиться</Btn>
    <button className="plain" type="button" onClick={()=>{session.cancel?.();home()}}>В главное меню</button>
   </form>
 </section>
}
function Roster({players,remove}){
 return <div className={'roster '+(players.length>12?'lots':players.length>6?'many':'')}>{players.map((p,i)=><div className={'person '+(!p.online?'away ':'')+(p.choosing?'draft':'ready')} key={p.id} style={{'--delay':-i*.51+'s'}}>
    {p.shape<0?<div className="selecting"><Smartphone/></div>:<Shape n={p.shape} happy={p.happy}/>}
    <span className="name" title={p.name}>{!p.online?<WifiOff size={15}/>:p.choosing?<Hourglass size={15}/>:<Check size={16}/>}{p.name||'Выбирает…'}</span>
    {!p.choosing&&remove&&<button type="button" className="kick" title={'Убрать игрока '+p.name} aria-label={'Убрать игрока '+p.name} onClick={()=>remove(p)}><X/></button>}
 </div>)}</div>
}
// Online guests always enter through the public domain, never a deployment URL.
export const gameURL='https://thirdbell-seven.vercel.app/';
// Keep the room in the path so scanner apps need no query or fragment.
export const inviteURL=code=>gameURL+'join/'+code;
export function playerCode(){
 const path=/^\/join\/(\d{6})\/?$/.exec(location.pathname);
 if(path)return path[1];
 // Previously issued invitations still work.
 const match=/^#join=(\d{6})$/.exec(location.hash);
 return match?match[1]:new URLSearchParams(location.search).get('join');
}
const localGame=document.documentElement.hasAttribute('data-offline');
function Lobby({room,act,ask,notify}){
 const {players,code,capacity,drafts=[]}=room;
 const all=[...players,...drafts];
 function start(){
    if(drafts.length)ask('Начать с готовыми игроками?', 'Ещё выбирают персонажа — '+drafts.length+'. Они смогут войти, когда вы вернётесь в лобби.','Начать',()=>act('quiz'));
    else act('quiz');
 }
 const link=inviteURL(code);
 async function copy(){
  try{await navigator.clipboard.writeText(link);notify('Ссылка скопирована')}
  catch{const field=document.createElement('textarea');field.value=link;document.body.appendChild(field);field.select();const ok=document.execCommand('copy');field.remove();notify(ok?'Ссылка скопирована':link)}
 }
 return <section className="lobby stage">
  <h1>Лобби</h1>
  <div className="lobbygrid">
   <div className="ticket">
    <h2>Войти с телефона</h2>
    {localGame?<p>Откройте на телефоне страницу из окна запуска и введите код комнаты.</p>:<a className="qr" href={link} target="_blank" rel="noopener noreferrer" aria-label="Открыть экран игрока в новой вкладке"><QRCodeSVG value={link} size={410} level="M" marginSize={4} fgColor="#000000" bgColor="#fff"/></a>}
    <div className="code">{code}</div>
    {!localGame&&<button type="button" className="plain" onClick={copy}><Copy size="17"/>Скопировать ссылку</button>}
   </div>
   <div className="players panel">
    <div className="playersCount"><UsersRound/>Игроки <span>Готовы {players.length} / {capacity}</span></div>
    {all.length?<Roster players={all} remove={p=>ask('Убрать игрока «'+p.name+'»?',null,'Убрать',()=>act('remove',{id:p.id}))}/>:<div className="empty"><Smartphone/><div>{localGame?'Введите код комнаты':'Отсканируйте QR-код'}<br/>и выберите персонажа</div></div>}
   </div>
  </div>
  <div className="lobbyBottom"><Btn icon={Play} disabled={!players.length} onClick={start}>Начать</Btn></div>
 </section>
}
function Progress({done,total,label}){
 return <div className="progress">
  <div><span>{label}</span><b>{done} / {total}</b></div>
  <div className="track" role="progressbar" aria-label={label} aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}><i style={{width:(100*done/total)+'%'}}/></div>
 </div>
}
function QuizBoard({room,act,pending}){
 const {quiz:q,task:t,host,players,feedback}=room;
 const [,tick]=useState(0);
 useEffect(()=>{
   const timer=setInterval(()=>tick(x=>x+1),100);
   return ()=>clearInterval(timer);
 },[]);
 const now=room.now+Math.max(0,Date.now()-room.received)+Math.min(room.trip/2,300);
 const left=Math.max(0,q.until-now),seconds=Math.ceil(left/1000);
 const reveal=q.stage==='reveal',picked=q.pick!==undefined;
 const letter=i=>'АБВГ'[i];
 const label=reveal?'Правильный ответ — '+letter(q.correct):!left?'Время вышло':picked?'Ответ принят':'Ответили '+q.answered+' из '+players.length;
 const next=q.won||q.index===q.total?'Итоги':'Дальше';
 return <section className={(host?'quizBoard':'mobile stack question')+(reveal?' revealed':'')+(!reveal&&seconds<=5?' urgent':'')}>
   <div className="quizMeta">
     <strong>{host?<><UsersRound/>{reveal?'Верно ответили '+q.right+' из '+players.length:'Ответили '+q.answered+' из '+players.length}</>:'Вопрос '+q.index+' из '+q.total}</strong>
     {reveal?<span className="nextCard">{next} через {seconds} с</span>:<span role="timer" className="quizTimer"><Clock3/>{seconds} с</span>}
   </div>
   <div className="quizBar" aria-hidden="true"><i style={{transform:'scaleX('+(reveal?0:Math.min(1,left/q.duration))+')'}}/></div>
   <h2>{t.text}</h2>
   <div className="answers">
    {t.choices.map((choice,i)=>{
      const selected=i===q.pick,right=reveal&&q.correct===i;
      const style=reveal?(right?'right':selected?'wrong':'faded'):selected?'chosen':'';
      const inner=<><b>{letter(i)}</b><span>{choice}</span>{right||(!reveal&&selected)?<Check aria-hidden="true"/>:reveal&&selected?<X aria-hidden="true"/>:null}</>;
      return host?<div key={i} className={'answer '+style}>{inner}</div>:
        <button type="button" className={'answer '+style} key={i} disabled={pending||picked||reveal||!left} aria-pressed={selected} onClick={()=>act('answer',{id:t.id,choice:i})}>{inner}</button>
    })}
   </div>
   {host?reveal&&<div className="hostKey" role="status"><Check/>{label}</div>:
    <div role="status" className={'quizNote '+(reveal?(feedback.ok?'good':'miss'):picked?'held':'')}>
     {reveal?<>{feedback.ok?'Верно! +1':feedback.missed?'Время вышло':'Неверно'} · {label}</>:picked?<><Check/>Ответ принят · {q.answered} из {players.length}</>:label}
    </div>}
 </section>
}
function quantity(n,one,few,many){
 if(n%100>=11&&n%100<=14)return many;
 return n%10===1?one:n%10>=2&&n%10<=4?few:many;
}
const pointsWord=n=>quantity(n,'балл','балла','баллов');
const questionsWord=n=>quantity(n,'вопрос','вопроса','вопросов');
function QuizHost({room,act}){
 const q=room.quiz,done=q.stage==='done';
 return <div className={'quizShow'+(done?' complete':'')}>
   <Meter score={q.progress} goal={q.goal}/>
   {!done&&<QuizBoard room={room} key={room.task.id}/>}
   <Battle room={room} key={q.id} sound={sound}>
     <h1>{q.won?'Злодей побеждён!':'Вопросы закончились'}</h1>
     <p>Команда набрала {q.score} {pointsWord(q.score)} за {q.index} {questionsWord(q.index)}.</p>
     <div className="actions"><Btn icon={Mail} onClick={()=>act('intro')}>К письмам</Btn><Btn kind="secondary" icon={RotateCcw} onClick={()=>act('restart')}>Ещё раз</Btn></div>
   </Battle>
 </div>
}
function QuizPhone({room,act,pending}){
 const me=room.players.find(p=>p.id===room.me),q=room.quiz;
 if(q.stage==='done')return <section className="mobile stack center panel">
   <Shape n={me.shape} happy={q.won}/><h1>{q.won?'Злодей побеждён!':'Вопросы закончились'}</h1>
   <strong>Ваши верные ответы — {me.points} из {q.index}</strong><div>У команды — {q.score} {pointsWord(q.score)}</div>
 </section>;
 return <QuizBoard key={room.task.id} {...{room,act,pending}}/>;
}
function Intro({room,act}){
 return <section className={'stage intro '+(room.host?'':'phoneIntro')}>
  <h1>Письма Деду Морозу</h1>
  <div className="steps">{steps.map((s,i)=><div className="paper step" key={i}><Lesson i={i}/><p><b>{i+1}.</b> {s}</p></div>)}</div>
  {room.host?<><Btn icon={Play} disabled={!room.players.length} onClick={()=>act('mail')}>{room.hasMail?'Продолжить':'Начать'}</Btn>{!room.players.length&&<div className="hint">Добавьте игроков в лобби</div>}</>:<div className="hint">Ожидаем ведущего</div>}
 </section>
}
function Seal(){return <i className="seal"><Snowflake/></i>}
function Lesson({i}){
 return <div className={'picture postpic p'+i}>
 {i===0?<><Shape n={0}/><MessageCircleMore/><Shape n={3}/></>:i===2?<><div className="sample"><div className="ripTop"><Snowflake/></div><div className="ripBase"><AlignLeft/></div></div><Check/></>:<><div className="ripTop"><Snowflake/></div><ArrowRight/><Shape n={2}/></>}
 </div>
}
function MailHost({room,act}){
 const {players}=room,total=players.length,done=players.filter(p=>p.matched).length,ready=players.filter(p=>p.ready).length,win=done===total
 return <section className="stage mailHost">
  <Progress label={win?'Письма закреплены':'Готовы к проверке'} done={ready} total={total}/>
  <div className="postStatus" role="status" key={room.attempt}>
    {!!room.attempt&&<strong>Неверных сочетаний — {room.wrong}</strong>}
    {!win&&<span>Закреплено писем — {done} из {total}</span>}
  </div>
  <div className={'postGrid '+(total>16?'dense':total>8?'medium':'')} style={{'--cols':total>16?6:total>6?4:total>4?3:total}}>
   {players.map(p=><div key={p.id} className={'postSlot '+(p.matched?'complete':p.ready?'submitted':p.attached?'paired':'')}>
    <div className="ripTop"><Shape n={p.shape} happy={p.matched}/><strong>{!p.online&&<WifiOff size={14}/>}{p.name}</strong></div>
    <div className="ripBase" key={p.count+'-'+p.attached+'-'+p.matched}>{p.matched?<><Seal/>{p.term}</>:p.ready?<><Check/>Готово</>:p.attached?<><Mail/>Части соединены</>:<><Mail/> {p.count?'Обрывков · '+p.count:'Ждёт термин'}</>}</div>
    {!!p.count&&p.attached&&<b className="quantity" title="Свободных обрывков">{p.count}</b>}
   </div>)}
  </div>
  {win&&<div className="finish"><h1>Все письма собраны!</h1><Btn icon={Theater} onClick={()=>act('contest')}>Шесть окон</Btn><Btn kind="secondary" icon={RotateCcw} onClick={()=>act('restart')}>Ещё раз</Btn></div>}
 </section>
}
function MailPhone({room,act,pending}){
 const {players,pieces,round,attempt}=room,me=players.find(p=>p.id===room.me)
 const [query,search]=useState(''),[choice,choose]=useState(''),[open,toggle]=useState(null)
 const loose=pieces.filter(x=>!x.attached),paired=pieces.find(x=>x.attached)
 const chosen=loose.find(x=>x.id===choice)
 const visible=chosen||loose[loose.length-1]
 const targets=players.filter(p=>p.id!==me.id&&!p.matched&&p.name.toLowerCase().includes(query.trim().toLowerCase()))
 const latest=loose[loose.length-1],win=players.every(p=>p.matched),ready=players.filter(p=>p.ready).length
 const close=()=>{toggle(null);search('')}
 const sendable=chosen||(loose.length===1?visible:null)
 const post=(action,piece,data={})=>act(action,{piece:piece.id,round,attempt,...data})
 useEffect(()=>{if(open&&!loose.some(x=>x.id===open.id))close()},[open,room.rev])
 useEffect(()=>{if(choice&&!chosen)choose('')},[choice,chosen])
 const slip=x=><button type="button" key={x.id} className={'ripTop slip '+(x.attached?'attached ':'')+(x.fixed?'stamped':'')}
   disabled={pending||x.attached} aria-pressed={x.attached||x.id===choice} onClick={()=>choose(x.id===choice?'':x.id)}>
   <Snowflake/>{x.term}{x.fixed?<Seal/>:x.id===choice&&<i className="picked"><Check/></i>}</button>
 const hint=me.matched?(win?'Все письма собраны!':'Ваше письмо закреплено'):me.ready?'Ожидаем остальных · '+ready+' / '+players.length:
   paired?'Подтвердите готовность галочкой':chosen?'Нажмите на определение, чтобы соединить части':visible?'Нажмите на термин, затем на определение':'Обсудите с другими игроками, какой термин вам нужен'
 return <section className="mobile postPhone">
  {!!attempt&&<div key={attempt} role="status" className="lastReview">Неверных сочетаний — {room.wrong}</div>}
  <div className="stationery">
    {paired?slip(paired):visible?slip(visible):<div className="vacant">Ждём обрывок с термином</div>}
    <button type="button" className={'ripBase definition '+(chosen&&!paired?'placeHere':'')} disabled={!chosen||!!paired||pending} onClick={()=>post('attach',chosen)}>
      <span><Mail/>Деду Морозу</span>{me.description}
    </button>
  </div>
  <div className={'paperHint '+(me.matched?'completed':'')} role="status">{me.matched&&<Check/>}{hint}</div>
  {!me.matched&&paired&&<div className="postConfirm">
    {!me.ready&&<button type="button" className="unstick" disabled={pending} onClick={()=>post('detach',paired)}><RotateCcw size={19}/>Разъединить</button>}
    <button type="button" className="confirmLetter" aria-pressed={me.ready} disabled={pending} onClick={()=>post('ready',paired,{value:!me.ready})}><Check strokeWidth={3}/>{me.ready?'Снять готовность':'Готово'}</button>
  </div>}
  {latest?.from&&<div role="status" className="delivery" key={latest.id}>{latest.from} → «{latest.term}»</div>}
  {paired&&visible&&slip(visible)}
  {loose.length>1&&<div className="inventory"><h2>Выберите обрывок · {loose.length}</h2>
   <div>{loose.map(x=><button type="button" key={x.id} aria-pressed={choice===x.id} onClick={()=>choose(x.id)}>{x.term}{x.id===choice&&<Check size={17}/>}</button>)}</div>
  </div>}
  {!!loose.length&&<Btn className="pass" icon={UsersRound} disabled={!sendable||pending} onClick={()=>toggle(sendable)}>Передать игроку</Btn>}
  {open&&<Modal title="Кому передать?" close={close}><div className="address"><div className="ripTop">{open.term}</div>
   {players.length>7&&<input type="search" placeholder="Поиск по имени" value={query} onChange={e=>search(e.target.value)}/>}
   <div className="recipients">{targets.map(p=><button type="button" className="recipient" disabled={pending||!p.online} key={p.id} onClick={()=>{close();post('send',open,{to:p.id})}}>
    <Shape n={p.shape}/><span>{p.name}{!p.online&&<small>Нет связи</small>}{p.ready&&<Check size={16}/>}</span>
   </button>)}</div>
   {!targets.length&&<div>Игрок не найден</div>}
  </div></Modal>}
 </section>
}
function Phone({room,act,pending}){
 if(finalePhases.includes(room.phase))return <Show {...{room,act,pending}}/>;
 const me=room.players.find(p=>p.id===room.me);
 return <div className="phone">
  <div className="identity"><Shape n={me.shape} happy={me.happy}/><span>{me.name}</span><span>{room.code}</span></div>
  {room.phase==='quiz'&&<Meter score={room.quiz.progress} goal={room.quiz.goal}/>}
  {room.phase==='lobby'?<section className="mobile waiting panel center stack"><Shape n={me.shape}/><h1>Вы в лобби</h1><p><Hourglass size="19"/>Ожидаем начала игры</p><button className="plain" onClick={()=>act('leave')}>Выйти из комнаты</button></section>:room.phase==='quiz'?<QuizPhone {...{room,act,pending}}/>:room.phase==='intro'?<Intro {...{room,act}}/>:<MailPhone key={room.round+room.attempt} {...{room,act,pending}}/>}
 </div>
}


function Host({room,act,ask,notify,pending}){
 const inLobby=room.phase==='lobby',onQuiz=room.phase==='quiz',intro=room.phase==='intro';
 const [stages,toggle]=useState(false)
 const current=room.phase==='mail'?'intro':room.phase==='results'?'ballot':room.phase
 function home(){
  if(inLobby) ask('Закрыть комнату?','Все игроки будут отключены.','Закрыть комнату',()=>act('close'));
  else if(intro&&!room.hasQuiz&&!room.hasMail&&!room.hasContest&&!room.hasBallot)act('lobby');
  else ask('Вернуться в лобби?','Игроки останутся в комнате. Все очки, письма и голоса будут сброшены.','В лобби',()=>act('lobby'));
 }
 const go=action=>{toggle(false);act(action)}
 return <>
 <div className="hostnav">
  <IconBtn icon={inLobby?House:UsersRound} label={inLobby?'Главное меню':'В лобби'} onClick={home}/>
  <button type="button" className="mode" onClick={()=>toggle(true)}><Layers/>Этапы</button>
 </div>
 {stages&&<Modal title="Этапы игры" close={()=>toggle(false)}><div className="switcher">
  {[...acts,{name:room.polled?'Итоги голосования':'Голосование',icon:Vote,go:'ballot'},...(room.polled?[{name:'Титры',icon:Clapperboard,go:'credits'}]:[])].map(({name,icon:Icon,go:action})=>
   <button key={action} type="button" disabled={pending||current===action||(!room.players.length&&action!=='intro')} onClick={()=>go(action)}><Icon/>{name}{current===action&&<Check/>}</button>)}
  {current==='contest'&&room.contest.n>0&&<button type="button" onClick={()=>{toggle(false);ask('Начать «Шесть окон» заново?','Счёт этого этапа обнулится.','Начать заново',()=>act('restart'))}}><RotateCcw/>Сбросить «Шесть окон»</button>}
  {!room.players.length&&<p>Сначала подключите игроков в лобби.</p>}
 </div></Modal>}
 {inLobby?<Lobby {...{room,act,ask,notify}}/>:onQuiz?<QuizHost {...{room,act}}/>:intro?<Intro {...{room,act}}/>:room.phase==='mail'?<MailHost {...{room,act}}/>:<Show {...{room,act,ask,pending}}/>}
 </>
}
export default function Game(){
 const [app,setApp]=useState({page:'boot'}),[pending,setPending]=useState(false),[offline,setOffline]=useState(false),[note,setNote]=useState(''),[modal,setModal]=useState(null);
 const [silent,setSilent]=useState(false),[full,setFull]=useState(false);
 const ref=useRef({}),toastTimer=useRef(),active=useRef(false);
 const {page,room,code}=app,host=room?.host;
 const notify=text=>{clearTimeout(toastTimer.current);setNote(text);toastTimer.current=setTimeout(()=>setNote(''),3500)};
 const ask=(title,body,accept,cb)=>setModal({title,body,accept,cb});
 function home(){
   ref.current={};setApp({page:'menu'});setModal(null);setOffline(false);setNote('');updateAddress('/');
 }
 function forget(s){
   save('sessionStorage','snow'+s.role+s.code,null);
   if(s.role==='join'&&read('localStorage','snowLast'+s.code)===s.token)save('localStorage','snowLast'+s.code,null);
 }
 function accept(s,r,action){
   if(ref.current!==s)return;
   setOffline(false);
   if(r.gone||r.error==='Вы больше не в комнате.'){
     forget(s);
     if(action==='close'||action==='leave'||r.error){home();if(r.error)notify(r.error)}
     else{ref.current={};setApp({page:'closed'});setModal(null)}
     return;
   }
   if(r.error){notify(r.error);return}
   if(s.last&&(r.rev<s.last.rev||(r.rev===s.last.rev&&r.now<s.last.now)))return;
   if(!s.last){
    s.code=r.code;
    save('sessionStorage','snow'+s.role+s.code,s.token);
    if(s.role==='join'){save('localStorage','snowLast'+s.code,s.token);save('sessionStorage','snowBuild'+s.code,null)}
    if(s.role==='host')updateAddress('/?host='+s.code);
   }
   const last=s.last;
   if(last){
    if(r.phase!==last.phase)setModal(null);
    if(r.host&&r.contest?.stage==='reveal'&&last.contest?.stage==='live')sound('bell');
    if(r.host&&(r.contest?.stage==='ranking'&&last.contest?.stage==='reveal'||r.phase==='finale'&&last.phase==='credits'))sound('win');
    if(r.host&&r.contest?.stage==='live'&&last.contest?.stage==='ready')sound('correct');
    if(!r.host&&r.quiz?.stage==='done'&&last.quiz?.stage!=='done')sound(r.quiz.won?'win':'bell');
    else if(r.host&&r.quiz?.stage==='reveal'&&last.quiz?.stage==='live')sound('bell');
    else if(r.feedback&&r.feedback.until!==last.feedback?.until)sound(r.feedback.ok?'correct':'wrong');
    else if((r.host&&r.players.length>last.players.length))sound('correct');
    if(r.phase==='mail'&&last.phase==='mail'){
     if(r.round===last.round&&r.attempt>last.attempt)sound(r.wrong?'bell':'win');
     if(!r.host&&r.round===last.round){
       const arrived=r.pieces.filter(x=>!last.pieces.some(y=>x.id===y.id));
       if(arrived.length&&r.attempt===last.attempt)sound('correct');
       if(action==='send')notify('Обрывок отправлен');
     }
    }
   }
   s.last=r;setApp({page:'room',room:r,code:r.code});
 }
 async function act(action,data={}){
   if(active.current)return;
   if(action==='create')ref.current={role:'host',token:keygen()};
   const s=ref.current;active.current=true;setPending(true);
   try{accept(s,await api({code:s.code,token:s.token,action,...data}),action)}
   catch{notify('Не удалось подключиться. Проверьте сеть и повторите попытку.')}
   finally{active.current=false;setPending(false)}
 }
 function initJoin(code){
   const draft=read('sessionStorage','snowBuild'+code);
   const s={code,role:'join',token:draft?.token||keygen(),seq:draft?.seq,name:draft?.name,shape:draft?.shape};
   ref.current=s;setApp({page:'join',code,recover:read('localStorage','snowLast'+code)});
 }
 function restore(code,role,token){
   ref.current={code,role,token};setApp({page:'restoring',code});
 }
 useEffect(()=>{
   if(!host||room.phase!=='lobby')return;
   const preload=src=>{const img=new Image();img.fetchPriority='low';img.src=src};
   for(const file of ['town','rail','fill','marker','night','spark','desk','theatertown','premiere','loge'])preload('/art/'+file+'.webp');
   for(let n=0;n<shapeNames.length;n++)for(const joy of [false,true])preload(rider(n,joy));
 },[host,room?.phase]);
 function enterRoom(n){
   setModal(null);
   const token=read('sessionStorage','snowjoin'+n);
   if(token)restore(n,'join',token);else initJoin(n);
 }
 useEffect(()=>{
   muted=!!read('localStorage','snowMute');setSilent(muted);
   const route=()=>{
     const player=playerCode();
     if(player&&/^\d{6}$/.test(player)){enterRoom(player);return}
     const code=new URLSearchParams(location.search).get('host');
     const token=code&&/^\d{6}$/.test(code)&&read('sessionStorage','snowhost'+code);
     if(token)restore(code,'host',token);else home();
   };
   route();
   window.addEventListener('hashchange',route);
   const change=()=>setFull(!!document.fullscreenElement);
   document.addEventListener('fullscreenchange',change);
   return ()=>{document.removeEventListener('fullscreenchange',change);window.removeEventListener('hashchange',route)}
 },[]);
 useEffect(()=>{
   if(page!=='room'&&page!=='restoring')return;
   let stopped=false,timer,loading=false;
   const s=ref.current;
   async function poll(){
     if(loading||stopped)return;
     clearTimeout(timer);loading=true;let delay=s.role==='host'?300:800;
     try{
      const r=await api({code:s.code,token:s.token,action:'state'});
      if(!stopped&&s===ref.current)accept(s,r,'state');
      if(r.contest?.stage==='ready'||r.contest?.stage==='live'){
        const cutoff=r.contest.stage==='ready'?r.contest.start:r.contest.until;
        delay=Math.min(s.role==='host'?220:670,Math.max(75,cutoff-r.now-r.trip+20));
      }
      if(r.quiz?.until){
        const edge=r.quiz.until-r.now-Math.min(r.trip/2,300);
        delay=Math.min(s.role==='host'?280:530,Math.max(70,edge+10));
      }
     }catch{if(!stopped)setOffline(true);delay=2100}
     finally{loading=false;if(!stopped)timer=setTimeout(poll,document.hidden?5000:delay)}
   }
   timer=setTimeout(poll,page==='restoring'?0:550);
   const visible=()=>{if(!document.hidden)poll()};
   document.addEventListener('visibilitychange',visible);window.addEventListener('online',poll);
   return ()=>{stopped=true;clearTimeout(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',poll)}
 },[page,code]);
 useEffect(()=>{window.scrollTo(0,0)},[room?.phase,page,room?.attempt,room?.task?.id,room?.contest?.stage,room?.contest?.id]);
 async function fullscreen(){
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
   catch{notify('Полноэкранный режим недоступен в этом браузере.')}
 }
 const [music,musicOn]=useState(true);
 useEffect(()=>musicOn(!read('localStorage','noMusic')),[]);
 const playing=host&&room.phase!=='lobby';
 useEffect(()=>{
   if(!playing||silent||!music)return;
   if(audio)return carol();
   let stop;
   function unlock(){sound();stop=carol()}
   window.addEventListener('click',unlock,{once:true});
   return ()=>{window.removeEventListener('click',unlock);stop?.()};
 },[playing,silent,music]);
 useEffect(()=>{
   if(host&&(room?.phase==='ballot'||room?.phase==='results'||room?.phase==='credits')){
     for(const name of ['arina','lesya','duet','sergey']){const img=new Image();img.src='/art/credit-'+name+'.webp?v=6'}
   }
 },[room?.phase]);
 useEffect(()=>{
   if(page!=='boot')window.thirdBellReady?.();
 },[page]);
 const wood=room?.phase==='mail'||room?.phase==='intro';
 const menu=page==='menu'||page==='exit'||page==='boot'||room?.phase==='finale',showTools=host||page==='menu';
 return <main className={(menu?'mainmenu':wood?'wood':'clearing')+(host?' host':'')+(room?.phase?' is-'+room.phase:'')} onClickCapture={e=>{if(e.target.closest('button:not(:disabled)'))sound()}}>
  {!wood&&<Snow/>}
  {showTools&&<div className="tools">
    {page==='menu'&&<IconBtn icon={Smartphone} label="Ввести код комнаты" onClick={()=>setModal('code')}/>}
    {playing&&<IconBtn icon={Music} label={music?'Выключить музыку':'Включить музыку'} aria-pressed={music} onClick={()=>{save('localStorage','noMusic',music);musicOn(!music)}}/>}
    <IconBtn icon={silent?VolumeX:Volume2} label={silent?'Включить звук':'Выключить звук'} onClick={()=>{muted=!muted;save('localStorage','snowMute',muted);setSilent(muted);if(!muted)sound()}}/>
    <IconBtn icon={full?Minimize:Maximize} label={full?'Свернуть':'Во весь экран'} onClick={fullscreen}/>
  </div>}
  {page==='menu'&&<section className="mainBlock">
    <Title/>
    <div className="mainActions">
     <Btn icon={Play} disabled={pending} onClick={()=>act('create')}>{pending?'Создаём…':'Начать игру'}</Btn>
     <Btn kind="secondary" icon={DoorOpen} onClick={()=>{setApp({page:'exit'});try{if(document.fullscreenElement)document.exitFullscreen();if(window.opener||window.history.length===1)window.close()}catch{}}}>Выйти</Btn>
     <button className="plain enterCode" onClick={()=>setModal('code')}><Smartphone size="18"/>Ввести код комнаты</button>
    </div>
  </section>}
  {page==='exit'&&<section className="mainBlock center panel stack"><h1>Игра закрыта</h1><p>Можно закрыть вкладку.</p><Btn kind="secondary" onClick={home}>Главное меню</Btn></section>}
  {page==='join'&&<div className="joinframe">{app.recover&&<Btn kind="secondary" icon={RotateCcw} onClick={()=>{ref.current.cancel?.();restore(code,'join',app.recover)}}>Вернуться в игру</Btn>}<Join key={code} {...{code,act,pending,home}} session={ref.current}/></div>}
  {page==='room'&&(host?<Host {...{room,act,ask,notify,pending}}/>:<Phone {...{room,act,pending}}/>)}
  {page==='closed'&&<section className="mobile stack center panel"><h2>Комната закрыта или код неверен</h2><Btn onClick={()=>setModal('code')}>Ввести другой код</Btn><button className="plain" onClick={home}>Главное меню</button></section>}
  {page==='restoring'&&<section className="mobile stack center panel"><h2>Подключение…</h2><Btn kind="secondary" onClick={home}>Главное меню</Btn></section>}
  {modal==='code'?<Code enter={n=>{updateAddress('/#join='+n);enterRoom(n)}} close={()=>setModal(null)}/>:modal&&<Modal title={modal.title} close={()=>setModal(null)}><div className="stack">{modal.body&&<p>{modal.body}</p>}<Btn onClick={()=>{setModal(null);modal.cb()}}>{modal.accept}</Btn><Btn kind="secondary" onClick={()=>setModal(null)}>Отмена</Btn></div></Modal>}
  {(note||offline)&&<div role="status" className="toast">{note||'Связь прервалась. Подключаемся…'}</div>}
 </main>
}

