import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {openApp} from './browser.mjs'
import {empty,addResults,complete,dayAt,atLesson} from '../src/engine.mjs'
import axe from 'axe-core'
const {questions,lessons}=JSON.parse(readFileSync('build/content.json'))
const {page,loc,btn,click,state,load,go,close,shot}=await openApp()
const rects=[]
const labIds=[4,8,11,13,16,19,24,26,32,33,39,41,43,44,47]
const checkWidth=async name=>{
  let size=await page.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth,document.querySelector('dialog')?.clientWidth,document.querySelector('dialog')?.scrollWidth])
  if(size[1]>size[0]+1||size[3]>size[2]+1)rects.push({name,size})
}
async function capture(name){
  await page.waitForTimeout(170)
  await shot(name)
}
async function navigate(id){
  await go('lesson/'+id,'.article')
  await loc('.article>h1').filter({hasText:lessons[id-1].name}).waitFor()
}
async function next(){await loc('dialog').getByRole('button',{name:'下一步',exact:true}).click()}
const output=async()=>loc('.sim-state').innerText()
try{
  await go('play/c','.sandbox')
  await loc('.cm-content').click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText('int main(void) { return 0; }')
  await click('C++20')
  await page.waitForFunction(()=>document.querySelector('.cm-content')?.innerText.includes('iostream'))
  await loc('.cm-content').click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText('int main() { return 7; }')
  await click('C17')
  await page.reload()
  await loc('.cm-content').waitFor()
  assert.match(await loc('.cm-content').innerText(),/main\(void\)/)
  assert.match((await state()).drafts.freeCpp,/return 7/)
  await click('全屏编辑')
  await loc('.studio.full').waitFor()
  await page.keyboard.press('Escape')
  assert.equal(await loc('.studio.full').count(),0)
  await click('还原初始代码')
  await click('还原')
  assert.match(await loc('.cm-content').innerText(),/stdio.h/)
  assert.equal(await loc('.shelf-grid button').count(),7)
  await loc('.shelf-grid button').first().click()
  await click('回看课程')
  await page.waitForFunction(()=>location.hash==='#lesson/4')
  console.log('Editor modes, independent drafts, restoring C template and experiment navigation OK')
  await page.evaluate(axe.source)
  const violations=[]
  const scan=async name=>{
    const fail=await page.evaluate(()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},resultTypes:['violations']}).then(r=>r.violations.map(v=>[v.id,v.nodes.map(n=>[n.target,n.failureSummary])])))
    if(fail.length)violations.push([name,fail])
  }
  for(const l of lessons){
    await navigate(l.id)
    assert.equal(await loc('.point-shortcuts button').count(),3)
    assert.equal(await loc('.explain').count(),3)
    assert.equal(await loc('.lab-link').count(),1)
    assert.equal(await loc('.model-link').count(),Number(labIds.includes(l.id)))
    await loc('.walk-head .btn').click()
    await loc('.walk-dialog').waitFor()
    for(const [j,s] of l.steps.entries()){
      if(j)await page.keyboard.press('ArrowRight')
      await loc('.walk-detail h3').filter({hasText:s.title}).waitFor()
      assert.equal(await loc('.walk-line.lit').count(),s.focus.length)
      if(l.id===13&&j===2){await capture('pointer-walk');await scan('walkthrough')}
    }
    assert.equal(await loc('.walk-output pre').textContent(),l.expected)
    await click('回到示例')
  }
  console.log('All 48 lessons and 180 steps opened. Highlights, expected outputs and per-topic links OK')
  for(const mode of ['light','dark']){
    if(mode==='dark')await click('切换深色模式')
    for(const id of labIds){
      await navigate(id)
      await loc('.model-link').click()
      await loc('dialog .sim-stage').waitFor()
      await checkWidth(mode+id)
      if(id===4){await loc('.sim-slider input').last().fill('0');assert.match(await output(),/取余表达式/)}
      if(id===8){await next();assert.match(await output(),/18 % 12/)}
      if(id===11){await loc('.sim-tile').nth(1).click();assert.match(await output(),/strlen\(buf\) = 1/)}
      if(id===13){await click('p = &b');await click('*p 加一');assert.match(await output(),/10/);await click('p = NULL');assert(await btn('*p 加一').isDisabled())}
      if(id===16){await click('模拟扩容失败');assert.match(await output(),/NULL/);await click('追加一项');assert.match(await output(),/容量变为 4/)}
      if(id===19){await click('翻转');assert.match(await output(),/5 → 1/)}
      if(id===24){await click('入队 5');await click('入队 6');assert.match(await output(),/已满/);await click('出队');assert.match(await output(),/取出 4/)}
      if(id===26){await click('执行 r = b');assert.deepEqual(await loc('.sim-tile b').allTextContents(),['9','9','4'])}
      if(id===32){await loc('.sim-owners button').first().click();await loc('.sim-owners button').nth(1).click();await click('p = watch.lock()');assert.match(await output(),/无法|不能让已销毁/)}
      if(id===33){await click('Full 全票');assert.match(await output(),/Full::cost\(9\).*9/)}
      if(id===39){await click('小顶堆 · 最小优先');await click('取出下一项');assert.match(await output(),/取走 2/)}
      if(id===41){await click('upper_bound · 首个 >');await next();assert.match(await output(),/4, 7/)}
      if(id===43){await click('中间最大');await next();await next();assert.match(await output(),/= 8/)}
      if(id===44){
        await next();await next()
        if(mode==='light')await capture('bfs')
        await page.getByLabel('断开 5 号港').check()
        for(let i=0;i<5;i++)await next()
        assert.match(await output(),/不可达/)
      }
      if(id===47){await click('原子 fetch_add');await next();await next();assert.match(await output(),/最终结果都为 2/)}
      await scan('lab-'+mode+id)
      await click('重置实验')
      await page.keyboard.press('Escape')
      assert.equal(await loc('.sim-stage').count(),0)
    }
  }
  console.log('15 interactive models in both themes: actions, outputs and reset OK')
  await page.setViewportSize({width:320,height:650})
  for(const id of labIds){
    await navigate(id)
    await loc('.model-link').click()
    await loc('.sim-stage').waitFor()
    await checkWidth('mobile'+id)
    await page.keyboard.press('Escape')
  }
  await page.setViewportSize({width:1440,height:900})
  let p=empty()
  p=complete(p,1,2,dayAt(-2))
  p=addResults(p,[['01-01',true],['01-02',false],['01-03',true],['01-04',true]],dayAt(-1))
  await go('home','.dashboard')
  await load(p)
  await page.getByText('今天有 3 项到期复习').waitFor()
  await click('知识清单')
  await loc('.point-counts button').filter({hasText:'到期复习'}).click()
  assert.equal(await loc('.point-row').count(),3)
  await loc('.point-meta button').click()
  await loc('.question').waitFor()
  assert.equal((await state()).session.ids.length,3)
  await go('bank','.q-title')
  await page.getByLabel('搜索题库').fill('0048')
  assert.equal(await loc('.q-row').count(),1)
  await go('home','.dashboard')
  await load(empty())
  await click('修改每日目标')
  await click('6 题')
  await click('保存目标')
  assert.equal((await state()).goal,6)
  await click('收起侧栏')
  await click('展开侧栏')
  await go('lesson/41','.article')
  await click('切换深色模式')
  await capture('dark-lesson')
  await go('knowledge','.knowledge')
  await capture('dark-knowledge')
  writeFileSync('build/models-results.json',JSON.stringify({rects,violations},null,2))
  console.log('Supplemental checks: 45 dialog sizes, 31 WCAG scans, '+rects.length+' overflows, '+violations.length+' scans with issues')
  assert.deepEqual(rects,[])
  assert.deepEqual(violations,[])
}finally{await close()}
