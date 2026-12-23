import {creditFrame} from '../game/credits.mjs'
import React,{useEffect,useState,useRef} from 'react'
import {Bell,Clock3,ArrowRight,Check,Play,RotateCcw,Theater,Star,Trophy,Mail,LockKeyhole,Vote,Clapperboard,House,ChevronDown,ChevronUp,SkipForward,UsersRound} from 'lucide-react'
import {Shape,Title} from './art'

export const acts=[
  {name:'Звёздная викторина',icon:Star,go:'quiz'},
  {name:'Письма Деду Морозу',icon:Mail,go:'intro'},
  {name:'Шесть окон',icon:Theater,go:'contest'}
]
export const finalePhases=['contest','ballot','results','credits','finale']
const nowAt=r=>r.now+Math.max(0,Date.now()-r.received)+Math.min(r.trip/2,300)
function useClock(room){
 const [,update]=useState(0)
 useEffect(()=>{
   const timer=setInterval(()=>update(n=>n+1),100)
   return ()=>clearInterval(timer)
 },[])
 return nowAt(room)
}
function Action({icon:Icon,children,onClick,secondary=false,disabled=false}){
 return <button className={'btn '+(secondary?'secondary':'primary')} type="button" onClick={onClick} disabled={disabled}>{Icon&&<Icon/>}{children}</button>
}
function HowTo({room,act,pending}){
 return <section className="playbill">
   <div className="boxDemo"><Shape n={3}/><Shape n={0} happy/><Shape n={8}/></div>
   <h1>Шесть окон</h1>
   <div className="rules">
    <p><Clock3/><span>На каждую из шести ситуаций у вас <b>30 секунд</b>. Выберите на телефоне закон, который здесь проявился.</span></p>
    <p><Theater/><span>Все видят, в какое окно вы перелетели. До звонка можно менять выбор. Другие игроки тоже могут хитрить.</span></p>
    <p><Star/><span>За верный ответ — <b>1 балл</b>. Ошибка или пропуск — 0. Все играют до конца.</span></p>
   </div>
   {room.host?<Action icon={Play} disabled={pending} onClick={()=>act('nextScene',{id:room.contest.id})}>Начать</Action>:<p className="waitingLine">Ожидаем ведущего</p>}
 </section>
}
function RoundClock({room,me,left,ready}){
 const c=room.contest,shown=c.stage==='reveal',count=room.players.filter(x=>x.pick!==null).length
 return <div className={'roundClock '+(left<=5000&&!shown?'rush':'')}>
   <div><span>{c.n} / 6</span><b>{shown?<><Bell/> Разбор</>:ready?'Старт…':<><Clock3/> {Math.ceil(left/1000)} с</>}</b>
   {me?<span><Star/>{me.score}</span>:<span><UsersRound/>{count} / {room.players.length}</span>}</div>
   <div className="clockLine"><i style={{transform:'scaleX('+left/30000+')'}}/></div>
 </div>
}

function CasePhone({room,act,me,ready,left}){
 const c=room.contest,reveal=c.stage==='reveal',correct=c.answer===me.pick
 const [desired,aim]=useState(null)
 // Requests are serialized, including a last-second change during a pending send.
 const next=useRef(null),sending=useRef(false)
 async function pick(choice){
   next.current=choice;aim(choice)
   if(sending.current)return
   sending.current=true
   try{
     while(next.current!==null){
       const target=next.current;next.current=null
       await act('choose',{id:c.id,choice:target})
     }
   }finally{sending.current=false;aim(null)}
 }
 const current=desired??me.pick
 return <section className="casePhone">
    <RoundClock {...{room,me,ready,left}}/>
    <h2>{ready?'Приготовьтесь…':c.story}</h2>
    {reveal&&<div className={'explanation '+(correct?'right':'')}>
      <b>{correct?'Верно · +1 балл':me.pick===null?'Время вышло · 0 баллов':'Неверно · 0 баллов'}</b>
      <strong>{c.laws[c.answer]}</strong>
      <p>{c.why}</p>
    </div>}
    <div className="lawList">{c.laws.map((law,i)=>
      <button type="button" key={i} onClick={()=>pick(i)} aria-pressed={current===i}
       disabled={ready||reveal||left<=0} className={reveal?(c.answer===i?'correctLaw':me.pick===i?'wrongLaw':''):''}>
       <b>{i+1}</b><span>{law}</span>{(reveal?c.answer===i:current===i)&&<Check/>}
      </button>)}</div>
    <div className="waitingLine">{reveal?'Ожидаем ведущего':desired!==null?'Отправляем…':current===null?'Выберите окно':'Окно '+(current+1)+' · Можно изменить до звонка'}</div>
 </section>
}
// Keep each player mounted while moving between the windows. All positions are
// fractions of the board so a resize or a change of seating follows the same path.
function seat(index,n,waiting,narrow){
 const max=waiting?(narrow?6:12):narrow?4:6
 const rows=Math.ceil(n/max),cols=Math.ceil(n/rows)
 const line=Math.floor(index/cols),size=Math.min(cols,n-line*cols)
 const w=waiting?Math.min(narrow?22:12,98/cols):Math.min(27,80/cols)
 const height=waiting?100/rows:48/rows
 return {x:50+(index%cols-(size-1)/2)*w,y:(waiting?0:43)+height*(line+.5),w,h:height}
}
function Placement({p,index,n,reveal}){
 const waiting=p.pick===null
 const position=narrow=>{
   const cols=narrow?2:3, rows=6/cols
   const a=seat(index,n,waiting,narrow)
   const x=waiting?a.x:(p.pick%cols*100+a.x)/cols
   const y=waiting?100+a.y*(narrow?.235:.16):(Math.floor(p.pick/cols)*100+a.y)/rows
   const w=waiting?a.w:a.w/cols, h=waiting?a.h*(narrow?.235:.16):a.h/rows
   return [x,y,w,h].map(v=>v+'%')
 }
 const [x,y,w,h]=position(false),[xm,ym,wm,hm]=position(true)
 return <div className={'actorSpot '+(waiting?'unplaced ':'')+(n>6?'tight ':'')+(waiting&&reveal?'hid':'')} style={{'--x':x,'--y':y,'--w':w,'--h':h,'--xm':xm,'--ym':ym,'--wm':wm,'--hm':hm}} title={p.name+' · '+p.score}>
   <Shape n={p.shape} happy={p.happy}/><span><b>{p.name}</b><i>{p.score}</i></span>
 </div>
}
function CaseHost({room,act,pending,left,ready}){
 const c=room.contest,reveal=c.stage==='reveal'
 const groups=Array.from({length:7},()=>[])
 for(const player of room.players)groups[player.pick??6].push(player.id)
 return <section className={'theaterBoard '+(reveal?'showKey':'')}>
   <RoundClock {...{room,left,ready}}/>
   <h2 className="plot">{ready?'Приготовьтесь…':c.story}</h2>
   <div className="loges">
    {c.laws.map((law,i)=><div key={law} className={'loge '+(i===c.answer?'golden':reveal?'fadedBox':'')}>
       <i>{i===c.answer?<Check/>:i+1}</i>
       <div className="lawCaption">{law}</div>
    </div>)}
    {room.players.map(p=>{
      const group=groups[p.pick??6]
      return <Placement key={p.id} p={p} index={group.indexOf(p.id)} n={group.length} reveal={reveal}/>
    })}
   </div>
   <div className="boardFoot">
    {reveal?<><div><strong>{c.laws[c.answer]}</strong><p>{c.why}</p></div>
     <Action icon={c.n===6?Trophy:ArrowRight} disabled={pending} onClick={()=>act('nextScene',{id:c.id})}>{c.n===6?'К итогам':'Дальше'}</Action></>:
      !groups[6].length&&<p>До звонка можно менять окно</p>}
   </div>
 </section>
}
function Case({room,act,pending,me}){
 const c=room.contest,t=useClock(room)
 const left=Math.max(0,Math.min(30000,c.until-t)),ready=t<c.start
 const props={room,act,pending,me,left,ready}
 return room.host?<CaseHost {...props}/>:<CasePhone {...props}/>
}
function Honors({room,act,ask,me,pending}){
 const [expanded,expand]=useState(false)
 const ordered=[...room.players].sort((a,b)=>b.score-a.score)
 const leaders=ordered.filter(p=>p.place<=5)
 const list=expanded?ordered:leaders
 return <section className="honors gala">
   <Trophy className="trophy"/>
   <h1>{expanded?'Все результаты':'Поздравляем!'}</h1>
   {me&&<p>Ваше место — {me.place} · Баллы — {me.score} из 6</p>}
   <div className={'ranking '+(list.length>6?'wide ':'')+(list.length>12?'fullRank':'')}>
     {list.map(p=><div key={p.id} className={'rankLine '+(p.place===1?'top ':'')+(p.id===me?.id?'myRank':'')}>
       <i>{p.place}</i><Shape n={p.shape} happy={p.place<=5}/><b title={p.name}>{p.name}</b><span><Star/>{p.score}</span>
     </div>)}
   </div>
   {ordered.length>leaders.length&&<button type="button" className="plain" onClick={()=>expand(!expanded)}>{expanded?'Только лидеры':'Все участники'}{expanded?<ChevronUp/>:<ChevronDown/>}</button>}
   {room.host?<div className="actions">
    <Action icon={Vote} disabled={pending} onClick={()=>act('ballot')}>{room.polled?'Итоги голосования':'К голосованию'}</Action>
    <button type="button" className="plain" onClick={()=>ask('Сыграть ещё раз?','Счёт в «Шести окнах» обнулится.','Ещё раз',()=>act('restart'))}><RotateCcw/>Ещё раз</button>
   </div>:<p className="waitingLine">Ожидаем ведущего</p>}
 </section>
}
function Ballot({room,act,pending,ask}){
 const {id,voted,count,totals}=room.ballot,all=count===room.players.length
 const [choice,select]=useState(null)
 const finish=()=>act('tally',{id})
 const close=()=>all?finish():ask('Завершить голосование?', 'Проголосовали '+count+' из '+room.players.length+'. После завершения голоса больше не принимаются.','Показать итоги',finish)
 if(!totals&&voted)return <section className="gala counted"><div className="ballotIcon"><Check/></div><h1>Голос принят</h1><p>Ожидаем итогов голосования</p></section>
 return <section className="gala ballots">
   <div className="ballotIcon">{totals?<Vote/>:<LockKeyhole/>}</div>
   <h1>{totals?'Итоги голосования':'Какой режим вам понравился больше всего?'}</h1>
   {!totals&&<p>{room.host?'Тайное голосование на телефонах':'Тайное голосование · Один вариант'}</p>}
   <div className="pollRows">
    {acts.map(({name,icon:Icon},i)=>{
      const Label=<><Icon/><span><b>{name}</b></span></>
      return room.host||totals?<div key={i} className={totals&&count&&totals[i]===Math.max(...totals)?'best':''}>
       {totals&&<i style={{'--share':(totals[i]/(count||1)*100)+'%'}}/>}{Label}
       {totals&&<strong>{totals[i]}</strong>}</div>:
       <button key={i} type="button" aria-pressed={choice===i} onClick={()=>select(i)} disabled={pending}>{Label}{choice===i&&<Check/>}</button>
    })}
   </div>
   {room.host||totals?<p>Проголосовали {count} из {room.players.length}</p>:null}
   {room.host?(totals?<Action icon={Clapperboard} disabled={pending} onClick={()=>act('credits')}>К титрам</Action>:<Action icon={Vote} disabled={pending} onClick={close}>Показать итоги</Action>)
    :!totals&&<Action icon={Vote} disabled={pending||choice===null} onClick={()=>act('vote',{choice,id})}>Проголосовать</Action>}
 </section>
}
function PlayerCredits({players,elapsed,duration}){
 const offset=useRef(elapsed).current
 return <div className="rollTrack" style={{animationDuration:duration+'ms',animationDelay:-offset+'ms'}}>
   <h1>До третьего звонка</h1>
   <h2>В ролях</h2>
   <div className="castList">{players.map(p=><div key={p.id}><Shape n={p.shape} happy/><span>{p.name}</span></div>)}</div>
 </div>
}
function Roll({room,act}){
 const frame=creditFrame(room.roll,useClock(room))
 const [role,names,picture]=room.roll.credits[frame.index]||[]
 return <section className="roll">
   {frame.stage==='portrait'?<div className="portraitScene" key={frame.index} aria-live="polite">
    {picture&&<img src={'/art/credit-'+picture+'.webp?v=6'} alt={names}/>}
    <div><h2>{names}</h2><p>{role}</p></div>
   </div>:frame.stage==='players'?
    <PlayerCredits players={room.players} elapsed={frame.elapsed} duration={room.roll.castMs}/>:
    <div className="thankScene"><h1>Спасибо за игру!</h1></div>}
   {room.host&&<button type="button" className="mode jump" onClick={()=>act('finale')}><SkipForward/>К финалу</button>}
 </section>
}
function Premiere({room,act,ask}){
 return <>
  <div className="openingLights" aria-hidden="true">{Array.from({length:40},(_,i)=><i key={i} style={{left:((i*31)%97)+'%',top:((i*47)%93)+'%',animationDelay:-(i%13)*.42+'s'}}/>)}</div>
  <section className="mainBlock premiere">
   <Title/>
   {room.host&&<div className="mainActions">
     <Action icon={House} onClick={()=>ask('Закрыть комнату?','Все игроки вернутся на экран выхода.','Закрыть комнату',()=>act('close'))}>Главное меню</Action>
     <Action secondary icon={Clapperboard} onClick={()=>act('credits')}>Титры</Action>
   </div>}
  </section>
 </>
}
export function Show(props){
 const {room}=props
 const me=room.players.find(x=>x.id===room.me)
 if(room.phase==='credits')return <Roll {...props}/>
 if(room.phase==='finale')return <Premiere {...props}/>
 const c=room.contest
 return <div className={room.host?'showHost':'showPhone'}>
   {!room.host&&<div className="identity"><Shape n={me.shape} happy={me.happy}/><span>{me.name}</span><span>{room.code}</span></div>}
   {!c?<Ballot {...props}/>:c.stage==='brief'?<HowTo {...props}/>:c.stage==='ranking'?<Honors {...props} me={me}/>:<Case key={c.id} {...props} me={me}/>}
 </div>
}
