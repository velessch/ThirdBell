import {makeRoll} from './credits.mjs';
import content from "./content.json" with { type: "json" };
const {questions, pairs}=content;
export const capacity=Math.min(24,pairs.length);
const requireThat=(ok,msg="Состояние игры изменилось. Повторите действие.")=>{if(!ok)throw new GameError(msg)};
export class GameError extends Error {}
const random=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
const uid=()=>crypto.randomUUID();
const shuffled=items=>{
  const a=[...items];
  for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a;
};
const indices=list=>list.map((_,i)=>i);
export const newRoom=token=>({owner:token,phase:'lobby',roster:[],quiz:null,mail:null});
// Everyone sees the same shuffle. The server owns the clock and the answer key.
const questionMs=20000, revealMs=4000, teamGoal=50;
const wonQuiz=q=>q.score>=teamGoal;
function openQuestion(q,now){
  const n=q.order[q.index];
  q.task={id:uid(),n,choices:shuffled(questions[n].slice(1))};
  q.picks={};q.hits=[];q.stage='live';q.until=now+questionMs;
}
function beginQuiz(room,now){
  const q=room.quiz={id:uid(),order:shuffled(indices(questions)),index:0,score:0};
  for(const p of room.roster){p.happy=0;p.points=0}
  openQuestion(q,now);
}
function reveal(room,now){
  const q=room.quiz;
  q.stage='reveal';q.until=now+revealMs;
  const correct=questions[q.task.n][1];
  // Credit everyone in the round, even if the team crosses the goal mid-count.
  for(const p of room.roster){
    if(q.task.choices[q.picks[p.id]]===correct){
      p.points++;p.happy=now+2600;
      q.score++;q.hits.push(p.id);
    }
  }
}
// Called on authenticated polls and actions. One committed transition scores
// the round once, even if several players reach the deadline together.
function tickQuiz(room,now){
  const q=room.quiz;
  if(room.phase!=='quiz'||!q||q.stage==='done'||now<q.until)return false;
  if(q.stage==='live')reveal(room,now);
  else if(wonQuiz(q)||q.index+1===q.order.length){
    q.stage='done';q.until=null;q.hits=[];
  }else{
    q.index++;openQuestion(q,now);
  }
  return true;
}
function quizView(room,v,p){
  const q=room.quiz;
  v.quiz={id:q.id,stage:q.stage,index:q.index+1,total:q.order.length,score:q.score,
     goal:teamGoal,progress:Math.min(q.score,teamGoal),won:wonQuiz(q),
     answered:Object.keys(q.picks).length,until:q.until,duration:questionMs};
  if(q.stage==='done')return;
  v.task=publicQuestion(q.task);
  if(p)v.quiz.pick=q.picks[p.id];
  if(q.stage==='reveal'){
    const correct=questions[q.task.n][1];
    v.quiz.correct=q.task.choices.indexOf(correct);
    v.quiz.right=q.hits.length;
    if(v.host)v.quiz.hits=q.hits;
    if(p)v.feedback={ok:q.hits.includes(p.id),missed:q.picks[p.id]===undefined,correct,until:q.until};
  }
}
function beginMail(room){
  const people=room.roster.map(p=>p.id);
  if(people.length===1)people.push("demo");
  const terms=shuffled(indices(pairs)).slice(0,people.length);
  const order=shuffled(indices(people));
  const cards=people.map((id,i)=>({id,want:terms[i],hand:[{term:terms[order[(order.indexOf(i)+1)%order.length]],id:uid()}]}));
  room.mail={cards,id:uid(),attempt:0};
}
// Only evaluate terms once every participant has explicitly submitted.
// A new attempt invalidates delayed taps even if the same piece is reattached.
function review(m){
 if(!m.cards.every(c=>c.ready))return;
 let wrong=0;
 for(const c of m.cards){
   if(c.fixed)continue;
   const x=c.hand.find(piece=>piece.id===c.attached);
   if(x&&x.term===c.want)c.fixed=true;
   else{
     c.ready=false;c.attached=null;wrong++;
   }
 }
 m.attempt=(m.attempt||0)+1;
 m.wrong=wrong;
}
function give(source,target,index,name){
 const [piece]=source.hand.splice(index,1);
 target.hand.push({term:piece.term,id:uid(),from:name});
}
// Only the server knows which law each situation illustrates.
// A round is scored from its final snapshot. Polling never awards extra points.
const {scenes,credits=[]}=content;
const laws=scenes.map(item=>item.law);
const duration=30000;
function newContest(){
  return {order:shuffled(indices(scenes)),rounds:[],ranked:false,id:uid()};
}
const lastRound=c=>c?.rounds.at(-1);
function stopClock(room,now){
  const r=lastRound(room.contest);
  if(room.phase==='contest'&&r&&now<r.until)r.left=Math.min(duration,r.until-now);
}
function resumeClock(c,now){
  const r=lastRound(c);
  if(r?.left){
    r.start=now+1500;r.until=r.start+r.left;r.id=uid();delete r.left;
  }
}
function advance(c,now,b){
  const r=lastRound(c);
  requireThat(c&&!c.ranked&&b.id===(r?.id||c.id)&&(!r||r.until<=now));
  if(c.rounds.length===scenes.length){c.ranked=true;return}
  const start=now+1500;
  c.rounds.push({id:uid(),picks:{},start,until:start+duration});
}
function showContest(c,players,now){
  const r=lastRound(c),ended=r&&now>=r.until;
  const n=c.rounds.length;
  const stage=c.ranked?'ranking':!r?'brief':ended?'reveal':now<r.start?'ready':'live';
  const scene=scenes[c.order[n-1]];
  for(const person of players){
    person.score=c.rounds.reduce((sum,round,i)=>sum+Number(round.until<=now&&round.picks[person.id]===c.order[i]),0);
    person.pick=r?.picks[person.id]??null;
    person.happy=Boolean(ended&&person.pick===c.order[n-1]);
  }
  for(const person of players)person.place=1+players.filter(other=>other.score>person.score).length;
  return {stage,id:r?.id||c.id,n,laws,start:r?.start,until:r?.until,
    story:r?scene.story:undefined,
    answer:ended?c.order[n-1]:undefined,why:ended?scene.why:undefined};
}
function toShow(room,b,now){
  const a=b.action,c=room.contest;
  if(a==='contest'){
    room.contest??=newContest();
    resumeClock(room.contest,now);
    room.phase='contest';
  }else if(a==='nextScene'){
    requireThat(room.phase==='contest');
    advance(c,now,b);
  }else if(a==='ballot'){
    room.poll??={id:uid(),voted:{},totals:[0,0,0],closed:false};
    room.phase=room.poll.closed?'results':'ballot';
  }else if(a==='tally'){
    requireThat(room.phase==='ballot'&&room.poll.id===b.id);
    room.poll.closed=true;room.phase='results';
  }else if(a==='credits'){
    requireThat(room.poll?.closed);
    room.roll=makeRoll(now,room.roster.length,credits.length);
    room.phase='credits';
  }else if(a==='finale'){
    requireThat(room.phase==='credits'&&room.poll?.closed);
    room.phase='finale';
  }else return false;
  room.drafts=[];
  return true;
}
function theaterView(room,v,p,now){
  if(room.phase==='contest')v.contest=showContest(room.contest,v.players,now);
  if(room.phase==='ballot'||room.phase==='results'){
    const poll=room.poll;
    // No ballot choice is ever stored on a player or sent to another client.
    v.ballot={id:poll.id,count:Object.keys(poll.voted).length,
      voted:p?!!poll.voted[p.id]:undefined,totals:poll.closed?poll.totals:undefined};
  }
  if(room.phase==='credits'){
    if(now>=room.roll.end)v.phase='finale';
    else v.roll={...room.roll,credits};
  }
  v.hasContest=!!room.contest;v.hasBallot=!!room.poll;v.polled=!!room.poll?.closed;
}

const hostActions=['contest','nextScene','ballot','tally','credits','finale','close','lobby','remove','quiz','intro','mail','restart'];
// Updates are committed only after the entire action passes server-side checks.
function change(room,b,now) {
  const {token,action}=b;
  let p=room.roster.find(x=>x.secret===token);
  if(action==="join"||action==="preview"){
    if(p)return false;
    requireThat(token!==room.owner);
    requireThat(room.phase==="lobby"||(room.phase==="intro"&&!room.quiz&&!room.mail&&!room.contest&&!room.poll),"Раунд уже начался. Дождитесь возвращения в лобби.");
    const name=typeof b.name==='string'?b.name.normalize('NFC').replace(/[\p{Cf}\p{Cc}]/gu,'').trim().replace(/\s+/g,' '):'';
    const valid=Number.isInteger(b.shape)&&b.shape>=0&&b.shape<10;
    const drafts=(room.drafts||[]).filter(d=>now-d.seen<30000);
    const draft=drafts.find(d=>d.secret===token);
    if(action==='preview'){
      if(!Number.isSafeInteger(b.seq)||(draft&&b.seq<=draft.seq))return false;
      if(!draft&&drafts.length>=capacity*2)return false;
      room.drafts=drafts.filter(d=>!b.cancel||d!==draft);
      if(!b.cancel){
        if(!draft)room.drafts.push({id:uid(),secret:token});
        Object.assign(draft||room.drafts.at(-1),{name:name.slice(0,16),shape:valid?b.shape:-1,seen:now,seq:b.seq});
      }
      return true;
    }
    requireThat(name&&name.length<=16,"Введите имя длиной до 16 знаков.");
    requireThat(!room.roster.some(x=>x.name.toLowerCase()===name.toLowerCase()),"Это имя уже занято. Выберите другое.");
    requireThat(room.roster.length<capacity,"Все места в комнате заняты.");
    requireThat(valid,"Выберите портрет.");
    room.drafts=drafts.filter(d=>d!==draft);
    room.roster.push({id:draft?.id||uid(),secret:token,name,shape:b.shape,seen:now,happy:0,points:0});
    return true;
  }
  if(action==='state'){
    requireThat(p||token===room.owner,"Вы больше не в комнате.");
    if(p&&now-p.seen>=14000){p.seen=now;return true}
    return false;
  }
  if(hostActions.includes(action)){
    requireThat(token===room.owner,"Действие доступно только ведущему.");
    if(action==="close"){room.closed=true;return true}
    if(action==="remove"){
      requireThat(room.phase==="lobby");
      room.roster=room.roster.filter(x=>x.id!==b.id);
      return true;
    }
    if(action==="lobby"){
      room.phase="lobby";room.mail=null;room.quiz=null;room.contest=null;room.poll=null;room.roll=null;
      for(const player of room.roster){player.happy=0;player.points=0}
      return true;
    }
    if(room.phase==='quiz'&&['intro','contest','ballot','credits'].includes(action)&&room.quiz.stage!=='done'){
      room.quiz.left=Math.max(0,room.quiz.until-now);
    }
    if(['intro','quiz','ballot','credits'].includes(action))stopClock(room,now);
    if(action==="intro"){
      room.phase="intro";return true;
    }
    requireThat(room.roster.length>0,"В комнате пока нет игроков.");
    if(toShow(room,b,now))return true;
    if(action==="quiz"){
      room.drafts=[];
      if(!room.quiz?.id)beginQuiz(room,now);
      else if(room.quiz.left!==undefined){
        room.quiz.until=now+room.quiz.left;delete room.quiz.left;
        room.quiz.task.id=uid();
      }
      room.phase="quiz";return true;
    }
    if(action==="mail"){
      requireThat(room.phase==="intro");
      room.drafts=[];
      if(!room.mail?.id)beginMail(room);
      room.phase="mail";return true;
    }
    if(action==="restart"){
      requireThat(['quiz','mail','contest'].includes(room.phase));
      if(room.phase==='contest'){
        room.contest=newContest();
        return true;
      }
      if(room.phase==="quiz")beginQuiz(room,now);
      else beginMail(room);
      return true;
    }
  }
  if(action==='answer'&&token===room.owner)throw new GameError("Отвечать могут только игроки.");
  requireThat(p,"Вы больше не в комнате.");
  p.seen=now;
  if(action==="leave"){
    requireThat(room.phase==="lobby");
    room.roster=room.roster.filter(x=>x!==p);
    return true;
  }
  if(action==='choose'){
    const r=lastRound(room.contest);
    requireThat(room.phase==='contest'&&r&&b.id===r.id&&!room.contest.ranked);
    if(now>=r.until)return false;
    requireThat(now>=r.start&&Number.isInteger(b.choice)&&b.choice>=0&&b.choice<laws.length);
    if(r.picks[p.id]===b.choice)return false;
    r.picks[p.id]=b.choice;
    return true;
  }
  if(action==='vote'){
    const poll=room.poll;
    requireThat(room.phase==='ballot'&&poll&&!poll.closed&&poll.id===b.id);
    if(poll.voted[p.id])return false;
    requireThat([0,1,2].includes(b.choice));
    poll.totals[b.choice]++;
    poll.voted[p.id]=true;
    return true;
  }
  if(action==="answer"){
    const q=room.quiz;
    requireThat(room.phase==='quiz'&&q);
    // Duplicate taps, timeouts and delayed packets cannot answer the next card.
    if(q.stage!=='live'||b.id!==q.task.id||now>=q.until||q.picks[p.id]!==undefined)return false;
    requireThat(Number.isInteger(b.choice)&&b.choice>=0&&b.choice<q.task.choices.length);
    q.picks[p.id]=b.choice;
    if(Object.keys(q.picks).length===room.roster.length)reveal(room,now);
    return true;
  }
  const m=room.mail;
  requireThat(room.phase==="mail"&&m);
  const mine=m.cards.find(c=>c.id===p.id);
  requireThat(mine&&!mine.fixed,"Это письмо уже закреплено.");
  requireThat(b.round===m.id&&b.attempt===(m.attempt||0),"Проверка уже завершена. Посмотрите результат.");
  const index=mine.hand.findIndex(x=>x.id===b.piece);
  requireThat(index>=0,"Этот обрывок уже передан.");
  if(action==='ready'){
    requireThat(mine.attached===b.piece&&typeof b.value==='boolean');
    if(!!mine.ready===b.value)return false;
    mine.ready=b.value;
    const bot=m.cards.find(c=>c.id==='demo');
    if(bot){
      // In a solo rehearsal the second letter is submitted at the same instant.
      requireThat(bot.hand.length===1);
      bot.attached=bot.hand[0].id;bot.ready=b.value;
    }
    review(m);
    return true;
  }
  if(action==='detach'){
    requireThat(mine.attached===b.piece&&!mine.ready);
    mine.attached=null;return true;
  }
  if(action==='attach'){
    requireThat(!mine.attached&&!mine.ready);
    mine.attached=b.piece;return true;
  }
  requireThat(action==='send'&&b.piece!==mine.attached);
  const target=m.cards.find(c=>c.id===b.to);
  requireThat(target&&target!==mine&&!target.fixed,"Это письмо уже закреплено.");
  requireThat(target.id==='demo'||room.roster.some(v=>v.id===target.id&&now-v.seen<44000),"Игрок потерял связь.");
  give(mine,target,index,p.name);
  if(target.id==='demo')give(target,mine,0,'Автоигрок');
  return true;
}
const publicQuestion=t=>({id:t.id,text:questions[t.n][0],choices:t.choices});
function view(room,token,now) {
  const host=room.owner===token;
  const p=room.roster.find(x=>x.secret===token);
  const {phase,mail:m}=room;

  const players=room.roster.map(x=>({id:x.id,name:x.name,shape:x.shape,happy:phase==='quiz'&&now<x.happy,online:now-x.seen<44000,points:x.points}));
  const v={phase,host,players,me:p?.id,capacity,now,hasQuiz:!!room.quiz,hasMail:!!m};
  if(host&&phase==='lobby'){
    v.drafts=(room.drafts||[]).filter(d=>now-d.seen<30000).slice(0,capacity-players.length)
      .map(({id,name,shape})=>({id,name,shape,choosing:true,online:true}));
  }
  if(phase==='quiz')quizView(room,v,p);
  if(phase==='mail'){
    if(m.cards.length>players.length)players.push({id:'demo',name:'Автоигрок',shape:2,online:true,happy:false,points:0});
    for(const person of players){
      const card=m.cards.find(c=>c.id===person.id);
      person.matched=!!card.fixed;
      person.ready=!!card.ready;
      person.attached=!!card.attached;
      person.count=card.hand.length-Number(person.attached);
      if(person.matched)person.term=pairs[card.want][0];
      if(p?.id===person.id){
        person.description=pairs[card.want][1];
        v.pieces=card.hand.map(x=>({id:x.id,term:pairs[x.term][0],from:x.from,attached:x.id===card.attached,fixed:!!card.fixed&&x.id===card.attached}));
      }
    }
    v.round=m.id;
    v.attempt=m.attempt||0;
    if(v.attempt)v.wrong=m.wrong;
  }
  theaterView(room,v,p,now);
  return v;
}
// Both the D1 adapter and the portable server use this same compare-and-swap protocol.
export async function dispatch(store,b){
  requireThat(b&&typeof b.token==='string'&&/^[0-9a-f]{40}$/.test(b.token),"Неверный ключ подключения.");
  const now=Date.now();
  if(b.action==="create"){
    await store.clean(now);
    for(let i=0;i<8;i++){
      const code=String(100000+random(900000)),room=newRoom(b.token);
      if(await store.add(code,JSON.stringify(room),now))return {code,rev:1,...view(room,b.token,now)};
    }
    throw new GameError("Не удалось создать комнату. Повторите попытку.");
  }
  requireThat(typeof b.code==='string'&&/^\d{6}$/.test(b.code),"Введите шестизначный код.");
  for(let i=0;i<36;i++){
    const row=await store.read(b.code);
    const stamp=Date.now();
    if(!row||row.expires<=stamp)return {gone:true};
    const room=JSON.parse(row.data);
    const migrate=room.mail&&!room.mail.id;
    if(migrate)beginMail(room);
    const advanced=tickQuiz(room,stamp);
    const update=change(room,b,stamp)||advanced||!!migrate;
    if(update){
      if(!await store.commit(b.code,row.rev,room.closed?null:JSON.stringify(room),stamp)){if(i>1)await new Promise(resolve=>setTimeout(resolve,10+random(55)));continue;}
      if(room.closed||b.action==='leave')return {gone:true};
    }
    if(b.action==='preview')return {ok:true};
    return {code:b.code,rev:row.rev+Number(update),...view(room,b.token,stamp)};
  }
  throw new GameError("Много одновременных действий. Нажмите ещё раз.");
}
export async function respond(store,req) {
  const reply=(json,status=200)=>Response.json(json,{status,headers:{"Cache-Control":"no-store, private"}});
  try{
    if(!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get('content-length'))>4096)return reply({error:"Неверный формат."},400);
    const str=await req.text();
    if(str.length>4096)return reply({error:"Слишком длинный запрос."},400);
    return reply(await dispatch(store,JSON.parse(str)));
  }catch(e){
    if(e instanceof GameError||e instanceof SyntaxError)return reply({error:e.message},400);
    console.error("Room service failure",e.message);
    return reply({error:"Не удалось обновить комнату."},503);
  }
}
