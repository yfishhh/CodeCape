import {test} from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../tools/content.mjs'
import {review} from '../data/review.mjs'
import {dayKey,dayAt,daysOfWeek,streak,empty,norm,check,active,addResults,atLesson,switchTrack,complete,splitGrade,pct,shuffle,fresh,dailyPlan,reviewDue,pointStatus,session,series,submitOne,finish,restore} from '../src/engine.mjs'
import {gcdFrames,ringCommand,ringValues,grow,changeFlag,sorted,binaryFrames,dpFrames,ports,breadthFrames} from '../src/models.mjs'
const {questions,lessons,stages}=content(),bank=Object.fromEntries(questions.map(x=>[x.id,x]))
const theory=questions.filter(q=>q.t!=='c')
const now=new Date(2026,1,28,13),today=dayKey(now)
const roundTrip=p=>restore(JSON.parse(JSON.stringify(p)),questions,lessons)
test('Question text and program examples are distinct after whitespace normalization',()=>{
  const distinct=(pairs)=>{
    const seen=new Map()
    for(const [id,text] of pairs){
      const key=text.replace(/\s+/g,'')
      assert(key,id+' is empty')
      assert(!seen.has(key),id+' duplicates '+seen.get(key))
      seen.set(key,id)
    }
  }
  for(const type of ['m','b','o','c']){
    const group=questions.filter(q=>q.t===type)
    distinct(group.map(q=>[q.id,type==='o'?q.code:q.prompt]))
  }
  distinct([...lessons.map(l=>['lesson '+l.id,l.source]),...questions.map(q=>[q.id,q.t==='c'?q.solution:q.demo])])
})
test('Inventory of language tracks, unique lessons, topics, formats and projects',()=>{
  assert.equal(review.length,48)
  assert.equal(new Set(review).size,48)
  assert.equal(stages.length,12)
  assert.equal(lessons.length,48)
  assert.equal(questions.length,192)
  assert.deepEqual(questions.map(q=>q.no),questions.map((q,i)=>i+1))
  for(const lang of ['c','cpp']){
    assert.equal(lessons.filter(l=>l.lang===lang).length,24)
    assert.equal(questions.filter(q=>q.lang===lang).length,96)
    assert.equal(questions.filter(q=>q.lang===lang&&q.project).length,6)
  }
  for(const l of lessons){
    const qs=questions.filter(q=>q.lesson===l.id)
    assert.equal(l.items.length,3)
    assert.deepEqual(qs.map(q=>q.t).sort(),['b','c','m','o'])
    assert.deepEqual(qs.map(q=>q.point),[0,1,2,-1])
    assert(qs.every(q=>q.stage===l.stage&&q.lang===l.lang))
    assert(l.steps.every(s=>s.focus.every(i=>i>=1&&i<=l.source.split('\n').length)))
    assert.equal(qs[3].project,l.order===4)
    assert.equal((qs[3].solution.match(/\bmain\(/g)||[]).length,1)
    assert(qs[3].cases.length>=4)
    assert(qs[3].starter.includes('/* TODO 在此补全 */'))
    assert(!JSON.stringify(qs).match(/[«»∣¦↵␠]/))
  }
})
test('All answer keys pass, each distractor fails, CRLF and spacing',()=>{
  for(const q of theory){
    for(const a of q.answer.split('∥'))assert(check(q,a),q.id)
    if(q.options)for(const x of q.options)assert.equal(check(q,x),x===q.answer)
    assert(!check(q,''))
  }
  assert(check(bank['09-02'],' a [ 0 ] '))
  assert(check(bank['15-02'],'int  * *'))
  assert(check(bank['01-03'],'Sea 1\r\nGo  \r\n'))
  assert(!check(bank['01-03'],'Sea 1 Go'))
  assert(!check(bank['01-03'],'Sea 1\ngo'))
  assert.equal(norm('  ab \r\ncd   '),'  ab \ncd')
})
test('Independent track positions and backups survive switching and completion',()=>{
  let p=atLesson(empty(),8)
  assert.equal(p.track,'c')
  p=switchTrack(p,'cpp')
  assert.equal(p.last,25)
  p=complete(atLesson(p,33),33,34,now)
  assert.equal(p.positions.cpp,34)
  p=switchTrack(p,'c')
  assert.equal(p.last,8)
  p=complete(p,8,9,now)
  p=complete(p,8,9,now)
  p={...p,drafts:{freeC:'hello',freeCpp:'world','01-04':'1',L25:'2','E01-03':'3'},notes:{1:'abc','01-04':'def'},stars:['01-04']}
  assert.deepEqual(p.done,[33,8])
  assert.deepEqual(roundTrip(p),p)
  assert.equal(switchTrack(roundTrip(p),'cpp').last,34)
})
test('Unique daily progress, two correct retries and independent code mastery',()=>{
  const q=theory[0],lab='01-04'
  let p=empty()
  const state=()=>pointStatus(p.history[q.id],p.history[lab])
  assert.equal(state(),'new')
  p=addResults(p,[[q.id,false]],now)
  assert.equal(state(),'review')
  p=addResults(p,[[q.id,true]],now)
  assert(active(p.history[q.id]))
  p=addResults(p,[[q.id,true]],now)
  assert.equal(state(),'lab')
  assert.equal(p.days[today].total,3)
  assert.deepEqual(p.days[today].ids,[q.id])
  p=addResults(p,[[lab,true]],now)
  assert.equal(state(),'solid')
  p=addResults(p,[[lab,false]],now)
  assert.equal(state(),'lab')
  p=addResults(p,[[lab,true],[lab,true]],now)
  assert.equal(state(),'solid')
  assert.equal(p.days[today].ids.length,2)
  assert.deepEqual(splitGrade(p,questions),{attempted:2,total:7,right:5,solved:2,pending:0})
  assert.deepEqual(roundTrip(p),p)
})
test('Review calendar respects thresholds and tracks, no repeat IDs',()=>{
  for(const [i,gap] of [1,3,7,14,30,30].entries()){
    const h={wrong:0,chain:i+1,date:today}
    assert(!reviewDue(h,dayKey(dayAt(gap-1,now))))
    assert(reviewDue(h,dayKey(dayAt(gap,now))))
  }
  let p=complete(empty(),1,2,dayAt(-2,now))
  p=addResults(p,[['01-01',false],['01-02',true],['25-01',false]],dayAt(-1,now))
  const {items}=dailyPlan(p,theory,today)
  assert.equal(items.length,4)
  assert(items.every(q=>q.lang==='c'&&q.lesson<=2))
  assert.equal(items[0].id,'01-01')
  assert.equal(items[1].id,'01-02')
  assert.equal(new Set(items).size,items.length)
  const next=dailyPlan(switchTrack(p,'cpp'),theory,today)
  assert.equal(next.items[0].id,'25-01')
  assert(next.items.every(q=>q.lang==='cpp'))
  assert.equal(dailyPlan(empty(),theory,today).items.length,3)
  assert.equal(streak(p,now),2)
  assert.equal(daysOfWeek(now)[5],today)
  assert.equal(dayKey(dayAt(1,now)),'2026-03-01')
})
test('Only the current question can be graded once, results resume correctly',()=>{
  const [a,b]=theory
  let p={...empty(),session:session('test',[a,b],'knowledge/1')}
  p.session.answers[a.id]=a.answer
  assert.equal(submitOne(p,b,now),p)
  p=submitOne(p,a,now)
  assert.equal(submitOne(p,a,now),p)
  assert.equal(roundTrip(p).session.marks[a.id],true)
  p=finish(p,bank,now)
  assert(p.session.finished)
  assert.equal(Object.keys(p.history).length,1)
  assert.equal(finish(p,bank,now),p)
  const s=series('全部',theory,'bank')
  assert.equal(s.ids.length,20)
  assert.equal(s.queue.length,124)
  assert.deepEqual(roundTrip({...p,session:s}).session.queue,s.queue)
})
test('Exam: skipped items affect score but do not count as practice or errors',()=>{
  const [a,b,c]=theory
  let p={...empty(),session:session('考试',[a,b,c],'bank',15)}
  p.session.answers={[a.id]:a.answer,[b.id]:'bad'}
  assert.equal(submitOne(p,a,now),p)
  p=finish(p,bank,now)
  assert.equal(p.exams[0].correct,1)
  assert.equal(p.exams[0].count,3)
  assert.equal(p.days[today].total,2)
  assert(!p.history[c.id])
  assert.equal(p.session.marks[c.id],false)
  assert.equal(roundTrip(p).exams.length,1)
  assert.equal(pct(1,3),'33%')
})
test('Backup schema rejects malformed and foreign data',()=>{
  const failures=[{app:'JavaTrail'},{track:'cpp'},{positions:{cpp:1,c:4}},{done:[49]},{goal:0},{name:' '},{days:{'2026-02-30':{}}},{stars:['01-01','01-01']},{drafts:{free:'test'}},{notes:{'00':'?'}},{session:session('evil',theory.slice(0,2),'https://fake.invalid')},{session:session('lab',[questions[3]],'stats')}]
  for(const patch of failures)assert.throws(()=>roundTrip({...empty(),...patch}),/CodeCape/)
  assert.deepEqual(roundTrip(empty()),empty())
})
test('GCD recursion follows a strictly decreasing nonnegative argument',()=>{
  for(let a=1;a<=80;a++)for(let b=0;b<=80;b++){
    const f=gcdFrames(a,b),last=f.at(-1)
    assert.equal(last.b,0)
    assert.equal(a%last.a,0);assert.equal(b%last.a,0)
    assert(f.slice(1).every((v,i)=>v.b<f[i].b))
  }
})
test('Circular array is equivalent to a FIFO over all 10-operation sequences',()=>{
  for(let commands=0;commands<1024;commands++){
    let s={head:0,size:0,slots:[null,null,null]}
    const expected=[]
    for(let i=0;i<10;i++){
      const push=!!(commands&(1<<i))
      if(push&&expected.length<3)expected.push(i)
      else if(!push)expected.shift()
      s=ringCommand(s,push?'push':'pop',i)
      assert.deepEqual(ringValues(s),expected)
      assert(s.head>=0&&s.head<3&&s.size<=3&&s.size>=0)
    }
  }
})
test('Allocation failure preserves data, all bit operations are local',()=>{
  let s={cap:2,items:[1,2]}
  const failed=grow(s,true)
  assert.equal(failed.cap,2)
  assert.deepEqual(failed.items,[1,2])
  for(const cap of [4,4,8,8,8,8]){s=grow(s);assert.equal(s.cap,cap)}
  for(let n=0;n<256;n++)for(let i=0;i<8;i++){
    const m=2**i
    assert.equal(changeFlag(n,i,'toggle')^n,m)
    assert.equal(changeFlag(n,i,'set')&m,m)
    assert.equal(changeFlag(n,i,'clear')&m,0)
  }
})
test('Binary search bounds, BFS distances and dynamic programming models',()=>{
  for(let key=0;key<=13;key++)for(const upper of [true,false]){
    const states=binaryFrames(key,upper),s=states.at(-1)
    assert.equal(s.l,s.r)
    assert.equal(s.l,sorted.filter(k=>upper?k<=key:k<key).length)
  }
  for(let i=0;i<ports.length;i++){
    const states=breadthFrames(i),end=states.at(-1)
    assert.equal(end.done.length,ports.length)
    assert.equal(new Set(end.done).size,end.done.length)
    assert.equal(end.dist[i],0)
    assert.equal(breadthFrames(i,true).at(-1).dist[5],i===5?0:-1)
  }
  assert.deepEqual(breadthFrames(0).at(-1).dist,[0,1,1,2,2,3])
  for(const a of [[2,7,9,3,1],[4,7,4],[-5,-1,-2],[8,2,9,7,3,8]]){
    const brute=(i=0)=>i>=a.length?0:Math.max(brute(i+1),a[i]+brute(i+2))
    assert.equal(dpFrames(a).at(-1).best,brute())
  }
})
