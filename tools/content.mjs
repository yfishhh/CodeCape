import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {followUp} from '../data/demos.mjs'
import {stages} from '../data/stages.mjs'

const pad=n=>String(n).padStart(2,'0')
const clean=s=>s.replaceAll('↵','\n').replaceAll('∣','|').replaceAll('␠',' ')
const fields=s=>s.split(/(?<!\|)\|(?!\|)|｜/).map(clean)
function program(raw,l){
  const extra=[], defaults=l.source.split('\n').filter(line=>line.startsWith('#include'))
  if(/^@\S/.test(raw)){
    const end=raw.indexOf('\n')
    assert(end>0,raw)
    for(const name of raw.slice(1,end).split(' '))extra.push('#include <'+name+'>')
    raw=raw.slice(end+1)
  }
  const code=raw.replaceAll('¦','\n').replaceAll('«','').replaceAll('»','')
  if(raw.startsWith('#include'))return {code,full:raw}
  const pieces=raw.split('¦')
  assert(pieces.length<=2)
  let body=pieces.pop().trim()
  let helper=pieces.join('').trim()
  const head=[...new Set([...defaults,...extra])].join('\n')
  const signature=l.lang==='c'?'int main(void)':'int main()'
  if(!/\bint main\(/.test(body)){
    body=signature+' {\n'+body.split('\n').map(x=>x?'    '+x:'').join('\n')+'\n    return 0;\n}'
  }
  return {code:code.trim(),full:[head,helper,body].filter(Boolean).join('\n')}
}
function parse(raw,stage,order,questions){
  const id=(stage.id-1)*4+order
  const fail=msg=>{throw Error('Lesson '+id+' / '+msg)}
  const [headK,headQ]=raw.trim().split('\n?\n')
  if(!headQ)fail('missing ?')
  const [head,traces]=headK.split('\n~\n')
  const [text,source]=head.split('\n+\n')
  const lines=text.split('\n')
  const take=prefix=>{const v=lines.shift();if(!v?.startsWith(prefix))fail('expected '+prefix+', saw '+v);return v.slice(prefix.length)}
  const [name,time]=fields(lines.shift()),intro=clean(lines.shift())
  const items=[1,2,3].map(()=>fields(take('- ')))
  const trap=clean(take('! ')),[task,tip]=fields(take('> '))
  const stdin=lines[0].startsWith('< ')?clean(take('< ')):''
  const expected=clean(take('= '))
  if(lines.length||!intro||!tip||!expected||!source||!traces||!Number(time))fail(text)
  if(!items.every(([a,b,...rest])=>a?.trim()&&b?.length>=14&&!rest.length))fail('point description '+JSON.stringify(items))
  const src=clean(source), rows=src.split('\n')
  const steps=traces.split('\n').map(line=>{
    const [indices,title,states,explain,...etc]=fields(line)
    const focus=indices.split(',').flatMap(part=>{
      const [i,j]=part.split('-').map(Number)
      return Array.from({length:(j||i)-i+1},(_,n)=>n+i)
    })
    if(!focus.length||!focus.every(n=>rows[n-1]?.trim())||!title||!explain||etc.length)fail('step '+line)
    const values=states.split('；').map(s=>{const at=s.indexOf('=');if(at<1||at===s.length-1)fail('state '+s);return [s.slice(0,at),s.slice(at+1)]})
    return {title,explain,fields:values,focus}
  })
  if(steps.length<3)fail('too few steps')
  const l={id,stage:stage.id,lang:stage.lang,order,name,minutes:Number(time),intro,items,trap,task,tip,stdin,expected,source:src,steps}
  const qhead=(t,point,grade=stage.order<=2?1:stage.order<=5?2:3)=>({
    id:pad(id)+'-'+pad(point<0?4:point+1),no:questions.length+1,t,stage:stage.id,lesson:id,lang:l.lang,point,grade
  })
  const [tests,lab]=headQ.split('\n* ')
  if(!lab||tests.split('\n').length!==3)fail('3 questions then lab')
  const forms=new Set()
  tests.split('\n').forEach((line,i)=>{
    const [t,...f]=fields(line)
    const q=qhead(t,i)
    if(t==='m'){
      const [prompt,answer,w1,w2,w3,why,code]=f, options=[w1,w2,w3]
      if(f.length<6||f.length>7)fail(line)
      options.splice((id*7+Math.floor(id/3)+i*3)%4,0,answer)
      if(new Set(options).size!==4||options.some(x=>!x))fail('options '+line)
      Object.assign(q,{prompt,answer,options,why,code})
    }else if(t==='b'){
      const [prompt,answer,why,code]=f
      if(f.length!==4||!code?.includes('___'))fail('blank '+line)
      Object.assign(q,{prompt,answer,why,code})
    }else if(t==='o'){
      const [snippet,answer,why,prompt]=f
      if(f.length!==3&&f.length!==4)fail(line)
      const {code,full}=program(snippet,l)
      Object.assign(q,{prompt:prompt||'假设已包含所需头文件。这段代码会输出什么？',answer,why,code,demo:full})
    }else fail(line)
    if(!q.prompt||!q.answer||!q.why)fail(line)
    if(t==='o'){
      q.expected=q.answer
      q.note='先按题目原样运行，再修改一处表达式，观察结果有何变化。'
      q.stdin=''
    }else{
      const {snippet,expected,note,stdin}=followUp(q)
      if(!snippet||!expected||!note||/[◇◆◈]/.test(snippet))fail('missing follow-up')
      Object.assign(q,{demo:program(snippet,l).full,expected,note,stdin})
    }
    questions.push(q); forms.add(t)
  })
  if(forms.size!==3)fail('need m, b, o')
  const [problem,...body]=lab.split('\n')
  const [title,prompt,why,grade]=fields(problem)
  if(!title||!prompt||!why||![1,2,3].includes(+grade))fail(problem)
  const cases=[],solutionLines=[]
  for(const line of body){
    if(line.startsWith(':')){
      const [input,output,...bad]=fields(line.slice(1))
      if(!output||bad.length||cases.some(c=>c.input===input))fail('case '+line)
      cases.push({input,output})
    }else solutionLines.push(clean(line))
  }
  if(cases.length<4||cases.length>12)fail('need 4-12 tests')
  const {full}=program(solutionLines.join('\n'),l)
  const solution=full.replace(/[«»]/g,'')
  const starter=full.replace(/«[^«»]+»/g,'/* TODO 在此补全 */')
  if(/[«»]/.test(starter)||starter===solution)fail('starter markers')
  questions.push({...qhead('c',-1,+grade),title,prompt,why,starter,solution,cases,project:order===4})
  return l
}
export function content({partial=false}={}){
  const lessons=[],questions=[]
  for(const s of stages){
    const path='data/'+pad(s.id)+'.cape'
    if(partial&&!existsSync(path))continue
    const chunks=readFileSync(path,'utf8').replace(/\r/g,'').trim().split(/^# /m).filter(Boolean)
    if(!partial)assert.equal(chunks.length,4,path)
    chunks.forEach((chunk,i)=>lessons.push(parse(chunk,s,i+1,questions)))
  }
  if(!partial){assert.equal(lessons.length,48);assert.equal(questions.length,192)}
  const distinct=arr=>assert.equal(new Set(arr).size,arr.length,'duplicate '+arr.find((x,i)=>arr.indexOf(x)!==i))
  distinct(lessons.map(l=>l.name))
  distinct(lessons.flatMap(l=>l.items.map(([x])=>x)))
  distinct(questions.map(q=>q.id))
  distinct(questions.map(q=>q.title||q.prompt+'\n'+(q.code||'')))
  distinct(lessons.map(l=>l.source).concat(questions.flatMap(q=>[q.demo,q.solution].filter(Boolean))))
  return {stages,lessons,questions}
}
