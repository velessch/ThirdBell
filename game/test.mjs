import {creditFrame,makeRoll} from './credits.mjs'
import assert from 'node:assert/strict'
import {dispatch} from './engine.mjs'
import {memoryStore} from './memory.mjs'
import content from './content.json' with {type:'json'}
const key=i=>i.toString(16).padStart(40,'0')
for(const count of [1,2,3,9,16,24]){
 const store=memoryStore()
 const {code}=await dispatch(store,{action:'create',token:key(0)})
 const act=(n,action='state',data={})=>dispatch(store,{code,action,token:key(n),...data})
 const nums=Array.from({length:count},(_,i)=>i+1)
 await Promise.all(nums.map(i=>act(i,'join',{name:'Игрок '+i,shape:i%3})))
 assert.equal((await act(0)).players.length,count)
 if(count===24)await assert.rejects(act(25,'join',{name:'Лишний',shape:1}))
 await assert.rejects(act(1,'quiz'))
 await assert.rejects(act(1,'close'))
 await act(0,'quiz')
 const question=async i=>{
  const v=await act(i)
  assert(!JSON.stringify(v).includes(key(0)))
  const answer=content.questions.find(q=>q[0]===v.task.text)[1]
  return {i,id:v.task.id,choice:v.task.choices.indexOf(answer)}
 }
 const jobs=await Promise.all(nums.map(question))
 assert.equal(new Set(jobs.map(j=>j.id)).size,1)
 await Promise.all(jobs.map(j=>act(j.i,'answer',j)))
 assert.equal((await act(1)).feedback.ok,true)
 const score=(await act(0)).quiz.score
 assert.equal(score,count)
 assert.equal((await act(1,'answer',jobs[0])).quiz.score,count)
 await act(0,'intro')
 await act(0,'mail')
 let snap=await act(0)
 const map=new Map(await Promise.all(nums.map(async i=>[(await act(i)).me,i])))
 const getState=()=>JSON.parse(store.read(code).data)
 let rounds=0
 assert(snap.players.every(p=>!p.matched))
 const hub=snap.players[0].id
 const mail=async(n,action,piece,data={})=>{
   const v=await act(n)
   return act(n,action,{round:v.round,attempt:v.attempt,piece,...data})
 }
 const send=(a,b,piece)=>mail(map.get(a),'send',piece,{to:b})
 const pair=async n=>{
   const v=await act(n),piece=v.pieces[0].id
   await assert.rejects(mail(n,'ready',piece,{value:true}))
   const placed=await mail(n,'attach',piece)
   assert(placed.pieces[0].attached&&!placed.pieces[0].fixed)
   await assert.rejects(mail(n,'send',piece,{to:v.players.find(x=>x.id!==v.me).id}))
   await mail(n,'detach',piece)
   await mail(n,'attach',piece)
   return piece
 }
 const submit=async n=>mail(n,'ready',(await act(n)).pieces[0].id,{value:true})
 await Promise.all(nums.map(pair))
 if(count>1){
   const pending=await submit(1)
   assert.equal(pending.wrong,undefined)
   await assert.rejects(mail(1,'detach',pending.pieces[0].id))
   await mail(1,'ready',pending.pieces[0].id,{value:false})
 }
 await Promise.all(nums.map(submit))
 snap=await act(0)
 assert.equal(snap.wrong,Math.max(2,count))
 assert.equal(snap.attempt,1)
 assert(snap.players.every(p=>!p.matched&&!p.attached&&!p.ready))
 const gather=await Promise.all(snap.players.filter(x=>x.id!==hub&&x.id!=='demo').map(async x=>{
   const piece=(await act(map.get(x.id))).pieces[0].id
   await send(x.id,hub,piece)
   await assert.rejects(send(x.id,hub,piece))
   return piece
 }))
 assert.equal((await act(map.get(hub))).pieces.length,count)
 assert.equal(getState().mail.cards.flatMap(c=>c.hand).length,Math.max(count,2))
 await act(0,'quiz');await act(0,'intro');await act(0,'mail')
 const hand=getState().mail.cards.find(c=>c.id===hub)
 for(const piece of hand.hand){
   const target=getState().mail.cards.find(c=>c.want===piece.term)
   if(target.id===hub)continue
   await send(hub,target.id,piece.id)
   rounds++
 }
 snap=await act(0)
 assert(snap.players.every(p=>!p.matched&&!p.attached&&!p.ready))
 await Promise.all(nums.map(pair))
 await Promise.all(nums.slice(1).map(submit))
 snap=await act(0)
 assert(!snap.players.some(p=>p.matched||p.term))
 assert.equal(snap.attempt,1)
 await submit(1)
 snap=await act(0)
 assert.equal(snap.wrong,0)
 assert.equal(snap.attempt,2)
 assert(snap.players.every(p=>p.matched&&p.count===0))
 assert.equal(rounds,Math.max(1,count-1))
 assert.equal((await act(0,'quiz')).quiz.score,count)
 await act(0,'intro')
 assert((await act(0,'mail')).players.every(p=>p.matched))
 await act(0,'lobby')
 await act(0,'quiz')
 const bad=await question(1)
 bad.choice=(bad.choice+1)%4
 const wrong=await act(1,'answer',bad)
 assert.equal(wrong.quiz.score,0)
 if(count===1){
   assert.equal(wrong.feedback.ok,false)
   assert.equal(wrong.feedback.until-wrong.now,4000)
 }else assert.equal(wrong.feedback,undefined)
 assert.equal((await act(1,'answer',{id:wrong.task.id,choice:0})).quiz.answered,1)
 await act(0,'close')
 assert.equal((await act(1)).gone,true)
 console.log('OK',count,'players,',score,'simultaneous answers,',rounds,'forwards, quiz lock, resume, close')
}

// Advance the server clock to verify shared deadlines and automatic reveals.
const realNow=Date.now
let clock=realNow()
try {
 Date.now=()=>clock
 const store=memoryStore()
 const {code}=await dispatch(store,{action:'create',token:key(0)})
 const act=(n,action='state',data={})=>dispatch(store,{code,action,token:key(n),...data})
 const people=Array.from({length:24},(_,i)=>i+1)
 await act(1,'preview',{seq:1,shape:-1})
 const draft=(await act(0)).drafts[0]
 assert.equal(draft.shape,-1)
 assert(!JSON.stringify(draft).includes(key(1)))
 await act(1,'preview',{seq:3,shape:9,name:'Аня'})
 await act(1,'preview',{seq:2,shape:2,name:'Ан'})
 const current=await act(0)
 assert.equal(current.drafts[0].name,'Аня')
 assert.equal(current.drafts[0].shape,9)
 await assert.rejects(act(0,'quiz'))
 const one=await act(1,'join',{shape:9,name:'Аня'})
 assert.equal(one.me,draft.id)
 await act(1,'preview',{seq:4,shape:0,name:'Опоздавший запрос'})
 await act(25,'preview',{seq:1,shape:5,name:'Ушёл'})
 assert.equal((await act(0)).drafts.length,1)
 assert.equal((await act(1)).drafts,undefined)
 clock+=31000
 assert.equal((await act(0)).drafts.length,0)
 await assert.rejects(act(2,'join',{shape:10,name:'Борис'}))
 await assert.rejects(act(2,'join',{shape:9,name:'аня'}))
 await Promise.all(people.slice(1).map(i=>act(i,'join',{shape:i%10,name:'Участник '+i})))
 const host=await act(0,'quiz')
 assert.equal(host.quiz.total,50)
 assert.equal(host.quiz.goal,50)
 assert.equal(host.quiz.progress,0)
 assert.equal(host.quiz.won,false)
 assert.equal(host.quiz.until-clock,20000)
 assert.equal(host.quiz.correct,undefined)
 await assert.rejects(act(0,'answer',{id:host.task.id,choice:0}))
 await assert.rejects(act(2,'answer',{id:host.task.id,choice:4}))
 for(let wave=0;wave<3;wave++){
   const snapshot=await act(0)
   const requests=await Promise.all(people.map(n=>act(n)))
   for(const req of requests){
     assert.deepEqual(req.task,snapshot.task)
     assert.equal(req.quiz.until,snapshot.quiz.until)
     assert.equal(req.quiz.stage,'live')
     assert(!req.quiz.order&&!req.quiz.hits&&!req.feedback&&!req.quiz.picks)
   }
   const t=snapshot.task
   const correct=t.choices.indexOf(content.questions.find(q=>q[0]===t.text)[1])
   const input={id:t.id,choice:correct}
   const early=await act(1,'answer',input)
   assert.equal(early.quiz.pick,correct)
   assert.equal(early.quiz.answered,1)
   assert.equal(early.quiz.score,24*wave)
   assert.equal(early.feedback,undefined)
   assert.equal(early.quiz.correct,undefined)
   assert.equal((await act(0)).quiz.pick,undefined)
   assert.equal((await act(2)).quiz.pick,undefined)
   assert.equal((await act(1,'answer',{...input,choice:(correct+1)%4})).quiz.pick,correct)
   clock+=1700
   await Promise.all(people.slice(1).map(n=>act(n,'answer',input)))
   const r=await act(0)
   assert.equal(r.quiz.stage,'reveal')
   assert.equal(r.quiz.correct,correct)
   assert.equal(r.quiz.until-clock,4000)
   assert.equal(r.quiz.score,24*(wave+1))
   assert.equal(r.quiz.progress,Math.min(50,r.quiz.score))
   assert.equal(r.quiz.won,wave===2)
   assert.equal(r.quiz.hits.length,24)
   assert(r.players.every(p=>p.points===wave+1))
   clock+=3999
   assert.equal((await act(1)).feedback.ok,true)
   clock++
   const next=await act(0)
   if(wave===2){
     assert.equal(next.quiz.stage,'done')
     assert.equal(next.quiz.index,3)
     assert.equal(next.quiz.score,72)
     assert.equal(next.quiz.progress,50)
     assert.equal(next.task,undefined)
     assert.equal((await act(1,'answer',input)).quiz.score,72)
     break
   }
   assert.equal(next.quiz.index,wave+2)
   assert.notEqual(next.task.id,t.id)
   assert.equal(next.quiz.until-clock,20000)
   assert.equal((await act(1,'answer',input)).quiz.answered,0)
 }
 const next=await act(0,'restart')
 assert.notEqual(next.quiz.id,host.quiz.id)
 assert.equal(next.quiz.score,0)
 assert.equal(next.quiz.progress,0)
 assert.equal(next.quiz.won,false)
 assert(next.players.every(p=>p.points===0))
 assert.equal(next.quiz.answered,0)
 const choice=next.task.choices.indexOf(content.questions.find(q=>q[0]===next.task.text)[1])
 const id=next.task.id
 await act(1,'answer',{id,choice})
 clock+=5000
 await act(0,'intro')
 clock+=91000
 const resume=await act(0,'quiz')
 assert.equal(resume.quiz.until-clock,15000)
 assert.equal((await act(1)).quiz.pick,choice)
 assert.equal((await act(2,'answer',{id,choice})).quiz.answered,1)
 clock+=14999
 assert.equal((await act(0)).quiz.stage,'live')
 clock++
 const late=await act(2,'answer',{id:resume.task.id,choice})
 assert.equal(late.quiz.stage,'reveal')
 assert.equal(late.quiz.answered,1)
 assert.equal(late.quiz.score,1)
 assert.equal(late.feedback.missed,true)
 assert.equal(late.quiz.correct,choice)
 assert.equal((await act(1)).feedback.ok,true)
 clock+=1200
 await act(0,'contest')
 clock+=65000
 const returned=await act(0,'quiz')
 assert.equal(returned.quiz.until-clock,2800)
 clock+=2800
 assert.equal((await act(0)).quiz.index,2)
 clock+=20000
 const zero=await Promise.all(people.map(n=>act(n)))
 assert(zero.every(r=>r.quiz.stage==='reveal'&&r.quiz.right===0&&r.feedback.missed))
 assert.equal((await act(0)).quiz.score,1)
 console.log('OK synchronized quiz, 24 players, 72 hits, duplicate and late answers, pause, timeout and no responses')
 const single=memoryStore()
 const start=await dispatch(single,{action:'create',token:key(0)})
 const run=(n,action,data={})=>dispatch(single,{code:start.code,token:key(n),action,...data})
 await run(1,'join',{name:'Один',shape:6})
 await run(0,'quiz')
 const seen=new Set()
 for(let n=0;n<50;n++){
   const {task,quiz}=await run(1,'state')
   assert.equal(quiz.index,n+1)
   assert.equal(quiz.stage,'live')
   assert.equal(quiz.until-clock,20000)
   seen.add(task.text)
   const correct=content.questions.find(q=>q[0]===task.text)[1]
   const r=await run(1,'answer',{id:task.id,choice:(task.choices.indexOf(correct)+(n%2))%4})
   assert.equal(r.quiz.score,Math.ceil((n+1)/2))
   assert.equal(r.quiz.stage,'reveal')
   assert.equal(r.feedback.correct,correct)
   clock+=4000
 }
 const done=await run(0,'state')
 assert.equal(seen.size,50)
 assert.equal(done.quiz.score,25)
 assert.equal(done.quiz.progress,25)
 assert.equal(done.quiz.won,false)
 assert.equal(done.quiz.stage,'done')
 assert.equal(done.task,undefined)
 assert.equal((await run(0,'restart')).quiz.index,1)
 console.log('OK solo complete after exactly 50 unique questions, including the final reveal')

 // Test the requested team size both at the exact goal on timeout and above it.
 for(const finish of [8,14]){
   const group=memoryStore()
   const {code}=await dispatch(group,{action:'create',token:key(0)})
   const play=(i,action='state',input={})=>dispatch(group,{code,action,token:key(i),...input})
   const ids=people.slice(0,14)
   await Promise.all(ids.map(i=>play(i,'join',{name:'Игрок '+i,shape:i%10})))
   await play(0,'quiz')
   for(let round=1;round<=4;round++){
     const {quiz,task}=await play(0)
     assert.equal(quiz.stage,'live')
     assert.equal(quiz.index,round)
     assert.equal(quiz.progress,(round-1)*14)
     const answer=content.questions.find(a=>a[0]===task.text)[1]
     const input={id:task.id,choice:task.choices.indexOf(answer)}
     const correct=round===4?finish:14
     await Promise.all(ids.slice(0,correct).map(i=>play(i,'answer',input)))
     if(correct<14){
       clock+=19999
       const waiting=await play(0)
       assert.equal(waiting.quiz.progress,42)
       assert.equal(waiting.quiz.correct,undefined)
       assert.equal(waiting.quiz.stage,'live')
       clock++
     }
     const view=await play(0)
     assert.equal(view.quiz.stage,'reveal')
     assert.equal(view.quiz.right,correct)
     assert.equal(view.quiz.score,(round-1)*14+correct)
     assert.equal(view.quiz.progress,Math.min(50,14*round))
     assert.equal(view.quiz.won,round===4)
     assert.equal(view.quiz.correct,input.choice)
     assert.equal(view.quiz.until-clock,4000)
     const guests=await Promise.all(ids.map(i=>play(i)))
     assert(guests.every(r=>r.quiz.progress===view.quiz.progress&&r.feedback.correct===answer))
     assert.equal(guests.filter(r=>r.feedback.ok).length,correct)
     clock+=3999
     assert.equal((await play(0)).quiz.stage,'reveal')
     clock++
   }
   const end=await play(0)
   assert.equal(end.quiz.stage,'done')
   assert.equal(end.quiz.index,4)
   assert.equal(end.quiz.score,42+finish)
   assert.equal(end.quiz.progress,50)
   assert.equal(end.players.reduce((sum,p)=>sum+p.points,0),42+finish)
   assert.equal(end.task,undefined)
   console.log('OK 14 players, scores 0,14,28,42,'+end.quiz.score+', four reveals, goal 50')
 }
}finally{Date.now=realNow}

// Three acts: secret answers until the deadline, honest ties, anonymous tally.
try{
 let time=realNow()
 Date.now=()=>time
 const store=memoryStore()
 const {code}=await dispatch(store,{action:'create',token:key(0)})
 const call=(id,action='state',data={})=>dispatch(store,{code,token:key(id),action,...data})
 const ids=Array.from({length:24},(_,i)=>i+1)
 await Promise.all(ids.map(n=>call(n,'join',{name:'Актёр '+n,shape:n%10})))
 await assert.rejects(call(1,'contest'))
 await assert.rejects(call(1,'tally'))
 const brief=await call(0,'contest')
 assert.equal(brief.contest.stage,'brief')
 let id=brief.contest.id,oldId
 const used=new Set()
 const targets=ids.map(n=>n<=4?7-n:n<=9?2:n<=13?1:0)
 for(let k=0;k<6;k++){
   const start=await call(0,'nextScene',{id})
   oldId=id;id=start.contest.id
   assert.equal(start.contest.stage,'ready')
   assert.equal(start.contest.until-start.contest.start,30000)
   assert.equal(start.contest.answer,undefined)
   await assert.rejects(call(1,'choose',{id,choice:1}))
   time=start.contest.start
   const live=await call(1)
   assert.equal(live.contest.stage,'live')
   assert.equal(live.contest.answer,undefined)
   assert.equal(live.contest.why,undefined)
   assert.equal(live.contest.order,undefined)
   const correct=content.scenes.findIndex(item=>item.story===live.contest.story)
   assert(correct>=0&&!used.has(correct))
   used.add(correct)
   const wrong=(correct+1)%6
   await assert.rejects(call(1,'nextScene',{id}))
   await assert.rejects(call(0,'nextScene',{id}))
   await assert.rejects(call(1,'choose',{id:oldId,choice:wrong}))
   await call(1,'choose',{id,choice:wrong})
   assert.equal((await call(0)).players.find(x=>x.id===live.me).pick,wrong)
   let deadline=start.contest.until
   if(k===1){
     time+=10400;await call(0,'intro');await call(0,'mail')
     time+=90000
     const resumed=await call(0,'contest')
     assert.equal(resumed.contest.until-resumed.contest.start,19600)
     time=resumed.contest.start
     await assert.rejects(call(1,'choose',{id,choice:correct}))
     id=resumed.contest.id
     deadline=resumed.contest.until
   }
   await Promise.all(ids.slice(1,23).map(n=>call(n,'choose',{id,choice:targets[n-1]>k?correct:wrong})))
   time=deadline-1
   await call(1,'choose',{id,choice:correct})
   const before=await call(0)
   assert.equal(before.contest.answer,undefined)
   assert.equal(before.players.find(x=>x.id===live.me).score,k)
   time=deadline
   const expired=await call(1,'choose',{id,choice:wrong})
   assert.equal(expired.contest.answer,correct)
   assert.equal(expired.contest.stage,'reveal')
   assert.equal(expired.players.find(x=>x.id===live.me).score,k+1)
   for(const player of expired.players)assert.equal(player.score,Math.min(k+1,targets[Number(player.name.split(' ')[1])-1]))
 }
 const last=await call(0,'nextScene',{id})
 assert.equal(last.contest.stage,'ranking')
 assert.equal(last.players.filter(x=>x.place<=5).length,9)
 assert.equal(last.players.filter(x=>x.place===5).length,5)
 assert.equal(last.players.filter(x=>x.place===10).length,4)
 assert.equal(used.size,6)
 const ballot=(await call(0,'ballot')).ballot
 assert.equal(ballot.count,0)
 await assert.rejects(call(0,'vote',{id:ballot.id,choice:1}))
 await assert.rejects(call(1,'vote',{id:ballot.id,choice:3}))
 await Promise.all(ids.map(n=>call(n,'vote',{id:ballot.id,choice:n%3})))
 const repeat=await call(1,'vote',{id:ballot.id,choice:0})
 assert.equal(repeat.ballot.count,24)
 assert.equal(repeat.ballot.totals,undefined)
 assert.equal(repeat.ballot.voted,true)
 const check=await call(0)
 assert.equal(check.ballot.totals,undefined)
 assert.equal(check.ballot.voted,undefined)
 assert(!check.players.some(x=>'voted' in x||'vote' in x||'choice' in x))
 const result=await call(0,'tally',{id:ballot.id})
 assert.deepEqual(result.ballot.totals,[8,8,8])
 await assert.rejects(call(1,'vote',{id:ballot.id,choice:2}))
 const roll=await call(0,'credits')
 const timeline=roll.roll
 assert.deepEqual(timeline.credits.map(x=>x[1]),['Арина','Леся','Даша и Соня','Серёжа'])
 for(const [index,entry] of timeline.credits.entries()){
   time=timeline.start+index*6000
   const handset=await call(1)
   assert.deepEqual(creditFrame(handset.roll,time),{stage:'portrait',index})
   assert.equal(creditFrame(timeline,time+5999).index,index)
 }
 time=timeline.castStart+3500
 const during=await call(1)
 assert.equal(during.players.length,24)
 assert.equal(new Set(during.players.map(p=>p.id)).size,24)
 assert.deepEqual(creditFrame(during.roll,time),{stage:'players',elapsed:3500})
 assert.equal(creditFrame(timeline,timeline.thanksStart-1).stage,'players')
 time=timeline.thanksStart
 assert.equal(creditFrame((await call(0)).roll,time).stage,'thanks')
 assert.equal(creditFrame((await call(1)).roll,time+4999).stage,'thanks')
 assert.equal(creditFrame(timeline,time+5000).stage,'finale')
 assert(makeRoll(0,1,4).castMs<timeline.castMs)
 time=roll.roll.end+10
 assert.equal((await call(1)).phase,'finale')
 assert.equal((await call(0)).phase,'finale')
 assert.equal((await call(0,'contest')).contest.stage,'ranking')
 assert.equal((await call(0,'ballot')).phase,'results')
 await call(0,'lobby')
 assert.equal((await call(0,'contest')).contest.stage,'brief')
 assert.equal((await call(0,'ballot')).ballot.count,0)
 console.log('OK 24 players: 6 timed scenes, live changes, paused clock, late answers, five at fifth place, 24 single votes and credits')
}finally{Date.now=realNow}

// One correct, two wrong. Re-check only the unresolved letters.
{
 const store=memoryStore()
 const {code}=await dispatch(store,{action:'create',token:key(0)})
 const call=(n,action='state',data={})=>dispatch(store,{code,token:key(n),action,...data})
 for(const n of [1,2,3])await call(n,'join',{name:'Участник '+n,shape:n})
 await call(0,'intro')
 const {players,round}=await call(0,'mail')
 const [a,b,c]=players
 const arr=JSON.parse(store.read(code).data).mail.cards
 const donor=arr.findIndex(x=>x.hand[0].term===arr[0].want)+1
 const hand=async n=>(await call(n)).pieces[0].id
 const send=async (n,to,attempt)=>call(n,'send',{round,attempt,piece:await hand(n),to})
 await send(1,players[donor-1].id,0)
 await send(donor,a.id,0)
 const place=async(n,attempt)=>{
   const data={round,attempt,piece:await hand(n)}
   await call(n,'attach',data)
   return call(n,'ready',{...data,value:true})
 }
 await place(1,0)
 await place(2,0)
 assert.equal((await call(0)).wrong,undefined)
 await call(0,'quiz')
 await call(0,'intro')
 const resumed=await call(0,'mail')
 assert(resumed.players[0].ready&&!resumed.players[0].matched)
 await place(3,0)
 const view=await call(0)
 assert.equal(view.wrong,2)
 assert.deepEqual(view.players.map(p=>p.matched),[true,false,false])
 assert.deepEqual(view.players.map(p=>p.ready),[true,false,false])
 await assert.rejects(send(1,b.id,1))
 await assert.rejects(send(2,a.id,1))
 await assert.rejects(send(2,c.id,0))
 await send(2,c.id,1)
 await send(3,b.id,1)
 await Promise.all([place(2,1),place(3,1)])
 assert.equal((await call(0)).wrong,0)
 assert((await call(0)).players.every(p=>p.matched))
 console.log('OK partial check, fixed pair protection, resume, stale send, second attempt')
}
