import {content} from './content.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {strict as assert} from 'node:assert'
import {check} from '../src/engine.mjs'
const argv=process.argv.slice(2)
const partial=argv.includes('--partial')
const {lessons,questions}=content({partial})
const stages=argv.find(v=>v.startsWith('--stage='))?.slice(8).split(',').map(Number)
const jobs=[]
for(const l of lessons){
  if(stages&&!stages.includes(l.stage))continue
  const section=questions.filter(q=>q.lesson===l.id)
  assert.deepEqual(section.map(q=>q.point),[0,1,2,-1])
  const job=(id,source,inputs,outputs)=>jobs.push({id,lang:l.lang,source,inputs,outputs})
  job('L'+l.id,l.source,[l.stdin],[l.expected])
  for(const q of section){
    if(q.t==='c'){
      assert(q.starter.includes('TODO'))
      job('lab '+q.id,q.solution,q.cases.map(c=>c.input),q.cases.map(c=>c.output))
    }else{
      for(const a of q.answer.split('∥'))assert(check(q,a),q.id+' bad answer '+a)
      if(q.t==='m')assert.equal(q.options.filter(o=>check(q,o)).length,1)
      job(q.t+' '+q.id,q.demo,[q.stdin],[q.expected])
    }
  }
}
assert(jobs.length)
console.log('Content: '+lessons.length+' lessons / '+lessons.length*3+' points / '+questions.length+' questions / '+lessons.reduce((a,l)=>a+l.steps.length,0)+' walkthrough steps.')
if(!argv.includes('--structure')){
  mkdirSync('build',{recursive:true})
  const path='build/fixtures.json'
  writeFileSync(path,JSON.stringify(jobs))
  function run(file,args){
    const r=spawnSync(file,args,{stdio:'inherit',windowsHide:true})
    if(r.error)throw r.error
    if(r.status!==0)process.exit(r.status||1)
  }
  const compiler=join(process.env.WINDIR,'Microsoft.NET/Framework64/v4.0.30319/csc.exe')
  run(compiler,['/nologo','/platform:x64','/codepage:65001','/r:System.Web.Extensions.dll','/out:build\\check.exe','desktop\\Runner.cs','tests\\AllCases.cs'])
  run('build/check.exe',[path,...argv])
}
