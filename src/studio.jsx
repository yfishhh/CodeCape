import React,{useState,useRef,useEffect,useLayoutEffect,useMemo} from 'react'
import {basicSetup} from 'codemirror'
import {EditorState} from '@codemirror/state'
import {cpp} from '@codemirror/lang-cpp'
import {Shelf} from './experiments'
import {review} from '../data/review.mjs'
import {EditorView,keymap,drawSelection} from '@codemirror/view'
import {indentWithTab} from '@codemirror/commands'
import {indentUnit,syntaxHighlighting,HighlightStyle} from '@codemirror/language'
import {highlightTree,tags as t,tagHighlighter} from '@lezer/highlight'
import {Play,Square,Send,RotateCcw,CodeXml,ClipboardCheck,Copy,Terminal,LoaderCircle,ChevronDown,ChevronRight,Check,CheckCircle2,CircleX,ArrowRight,ArrowLeft,FlaskConical,ShieldAlert,BookOpen,Lightbulb,X,Maximize2,Minimize2,Eye,EyeOff,FileCode2,Download} from 'lucide-react'
import {bank,lessons,byId,labs,native,bridge,stages,pad,downloadText,standards,tracks} from './data'
import {useApp,Chip,StarButton,Status,Note,LessonLink,Tool,Button,Back,Dialog,Level} from './ui'
import {norm,addResults} from './engine.mjs'

const cppSupport=cpp()
const paint=[
  {tag:[t.keyword,t.modifier,t.controlKeyword],color:'#c7a6ff'},
  {tag:[t.string,t.character,t.regexp],color:'#a8e4ad'},
  {tag:[t.className,t.typeName,t.namespace],color:'#82d9ed'},
  {tag:[t.function(t.variableName),t.function(t.propertyName),t.definition(t.function(t.variableName))],color:'#ffd598'},
  {tag:[t.bool,t.number,t.null,t.atom],color:'#ffb584'},
  {tag:[t.comment,t.lineComment],color:'#93a6c2',fontStyle:'italic'},
  {tag:[t.operator,t.compareOperator],color:'#9ec6ff'}
]
const color=HighlightStyle.define(paint)
const codePaint=tagHighlighter(paint.map(({tag,color})=>({tag,class:color})))
const theme=EditorView.theme({
  '&':{color:'#e4ebfa',backgroundColor:'transparent',fontSize:'var(--code-size)',height:'100%'},
  '.cm-content':{caretColor:'#fff',padding:'14px 0',minHeight:'100%'},
  '.cm-line':{padding:'0 12px 0 8px'},
  '.cm-scroller':{fontFamily:'var(--mono)',lineHeight:'1.74',overflow:'auto'},
  '.cm-gutters':{backgroundColor:'transparent',color:'#91a1ba',border:'none',paddingLeft:'6px'},
  '.cm-activeLine,.cm-activeLineGutter':{backgroundColor:'#91bcff0b'},
  '.cm-selectionBackground,&.cm-focused .cm-selectionBackground, ::selection':{backgroundColor:'#37609a !important'},
  '.cm-cursor,.cm-dropCursor':{borderLeftColor:'#fff'},
  '&.cm-focused':{outline:'none'},
  '.cm-tooltip':{background:'#1a2d4d',color:'#eef4ff',border:'1px solid #415477',borderRadius:'6px'},
  '.cm-tooltip-autocomplete ul li[aria-selected]':{background:'#3461e9',color:'white'}
},{dark:true})

export function Syntax({code}){
  const parts=useMemo(()=>{
    const spans=[];let pos=0
    highlightTree(cppSupport.language.parser.parse(code),codePaint,(a,b,cls)=>{
      if(a>pos)spans.push(code.slice(pos,a))
      spans.push(<span key={a} style={{color:cls.split(' ')[0]}}>{code.slice(a,b)}</span>)
      pos=b
    })
    spans.push(code.slice(pos))
    return spans
  },[code])
  return <code>{parts}</code>
}
export function CodeBlock({code}){
  return <pre className="code-block" tabIndex={0}><Syntax code={code}/></pre>
}
const initial={
  c:`#include <stdio.h>

int main(void) {
    puts("你好，C 语言！");
    return 0;
}`,
  cpp:`#include <iostream>

int main() {
    std::cout << "你好，C++！" << '\\n';
    return 0;
}`
}
let trusted=false
function exitMessage(res){
  if(res.issue)return res.issue
  if(!res.exit)return ''
  if(res.stderr)return res.stderr
  const message={
    '-1073741819':'访问了无效的内存地址，请检查数组边界、空指针和已释放的对象。',
    '-1073741571':'调用栈空间耗尽，请检查递归终点和过大的局部数组。',
    '-1073741676':'出现了整数除零。请检查除数或取余运算的右侧。',
    '-1073741515':'运行时缺少依赖库，请检查 MinGW 的 bin 目录。'
  }[res.exit]
  return (message||'程序没有正常结束。')+'退出码 '+res.exit
}
function runningError(s) {
  if(/no return statement|control reaches end/i.test(s))return '需要返回值的函数要在每条可达路径上返回一个值。看看 TODO 是否还有未完成的分支。'
  if(/expected.*;|;.*expected/.test(s))return '检查标记行或上一行末尾的半角分号。'
  if(/not declared|undeclared|does not name a type|not a member/i.test(s))return '核对名字、声明顺序和必要的头文件。C++ 标准库名称常需要 std:: 前缀。'
  if(/undefined reference.*(?:WinMain|main)/i.test(s))return '检查是否提供了返回 int 的 main 函数，注意大小写。'
  if(/undefined reference/i.test(s))return '已通过语法检查，链接阶段找不到实现。核对函数的定义和参数类型。'
  if(/end of input|expected.*[}]/i.test(s))return '检查大括号是否成对，也看看有没有提前结束的代码块。'
  if(/missing terminating/.test(s))return '有字符串或字符引号没有正确闭合。请使用英文引号。'
  if(/invalid conversion|cannot convert|no matching function/.test(s))return '查看参数的类型和个数，留意指针、引用和 const。'
  if(/narrowing conversion/.test(s))return '花括号初始化拒绝了窄化转换。请核对范围和目标类型。'
  if(/out_of_range|out of range|array bounds/i.test(s))return '检查下标。容器长度为 n 时，元素下标范围从 0 到 n − 1。'
  if(/退出码 1$/.test(s))return '确认是否提供了所有标准输入，再检查提前 return 1 的条件。'
  return ''
}
export function Editor({sample,q,demo,language}){
  const {p,save,say,ask,compiler}=useApp()
  const lang=q?.lang||sample?.lang||demo?.lang||language||p.track
  const file=lang==='cpp'?'main.cpp':'main.c'
  const id=q?.id||(sample?'L'+sample.id:demo?'E'+demo.id:lang==='cpp'?'freeCpp':'freeC')
  const template=q?.starter||sample?.source||demo?.demo||initial[lang]
  const running=useRef(false)
  const box=useRef(null),view=useRef(), latest=useRef(), alive=useRef(true), tail=useRef()
  const [busy,setBusy]=useState(false),[inputs,setInputs]=useState(sample?.stdin||demo?.stdin||q?.cases[0].input||'')
  const [result,setResult]=useState(null),[full,expand]=useState(false)
  const [modified,modify]=useState(p.drafts[id]!=null&&p.drafts[id]!==template)
  const [askRun,consent]=useState(''),[openInput,showInput]=useState(!sample||!!sample.stdin)
  const [selected,setSelected]=useState(0)
  useLayoutEffect(()=>{
    alive.current=true
    const v=new EditorView({parent:box.current,doc:p.drafts[id]??template,extensions:[
      keymap.of([{key:'Mod-Enter',run:()=>{latest.current('run');return true}},indentWithTab]),
      basicSetup,cppSupport,indentUnit.of('    '),theme,syntaxHighlighting(color),
      EditorState.changeFilter.of(tr=>{
        if(!tr.docChanged||tr.newDoc.length<=50000)return true
        queueMicrotask(()=>say('代码最多 50,000 个字符，未应用这次改动'))
        return false
      }),
      EditorView.contentAttributes.of({'aria-label':standards[lang]+' 代码编辑器',spellcheck:'false',tabindex:'0'}),
      EditorView.updateListener.of(update=>{
        if(!update.docChanged)return
        const code=update.state.doc.toString()
        modify(code!==template)
        save(prev=>{
          const drafts={...prev.drafts}
          if(code===template)delete drafts[id];else drafts[id]=code
          return {...prev,drafts}
        })
      })
    ]})
    view.current=v
    return ()=>{alive.current=false;if(running.current)bridge('stop').catch(()=>{});v.destroy()}
  },[id])
  useEffect(()=>{
    if(!full)return
    const f=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))expand(false)}
    document.addEventListener('keydown',f)
    const before=document.body.style.overflow
    document.body.style.overflow='hidden'
    return ()=>{document.body.style.overflow=before;document.removeEventListener('keydown',f)}
  },[full])
  function setCode(code){
    const v=view.current
    v.dispatch({changes:{from:0,to:v.state.doc.length,insert:code},selection:{anchor:0}})
    setResult(null)
  }
  async function run(type,confirm=false){
    if(busy||running.current)return
    if(!native){setResult({error:'请双击桌面版 CodeCape.exe 运行代码。浏览器版可以学习和刷题，不能调用本机编译器。'});return}
    const judge=type==='judge'
    const source=view.current.state.doc.toString()
    if(q&&source===template){
      const index=source.indexOf('/* TODO 在此补全 */')
      if(index>=0){view.current.dispatch({selection:{anchor:index,head:index+'/* TODO 在此补全 */'.length},scrollIntoView:true});view.current.focus()}
      say('请先补全 TODO，我已选中第一处待写的代码。')
      return
    }
    if(!trusted&&!confirm){consent(type);return}
    if(!source.trim()){say('先写入要运行的代码');return}
    if(source.length>50000){say('源码最多 50,000 个字符');return}
    running.current=true
    setBusy(true);setResult(null);setSelected(0)
    try{
      const {build,runs}=await bridge('run',{source,lang,inputs:judge?q.cases.map(c=>c.input):[inputs]})
      if(!alive.current)return
      if(build.exit||build.issue){
        setResult({error:build.issue||build.stderr||build.stdout||'请检查 '+file+' 的语法。',compile:true,source})
      }else if(judge){
        const rows=q.cases.map((c,i)=>{
          const res=runs[i]
          return {...c,actual:res?.stdout||'',issue:res?(exitMessage(res)||res.stderr):'前一个用例已终止，本例未执行。',ok:!!res&&!res.exit&&!res.issue&&norm(c.output)===norm(res.stdout)}
        })
        const passed=rows.filter(r=>r.ok).length
        const ok=passed===rows.length
        setSelected(Math.max(rows.findIndex(r=>!r.ok),0))
        save(prev=>addResults(prev,[[q.id,ok]]))
        setResult({rows,ok,passed,source,warning:build.stderr,ms:runs.reduce((a,b)=>a+b.ms,0)})
        if(ok)say('全部测试通过，已记入学习进度')
      }else{
        const r=runs[0]
        setResult({source,warning:build.stderr,error:exitMessage(r),out:r.stdout,err:r.stderr,ms:r.ms})
      }
    }catch(e){if(alive.current)setResult({error:e.message})}
    finally{running.current=false;if(alive.current){setBusy(false);requestAnimationFrame(()=>tail.current?.scrollIntoView({block:'nearest',behavior:'instant'}))}}
  }
  latest.current=run
  const row=result?.rows?.[selected]
  const match=result?.compile?result.error?.match(/main\.(?:cpp|c):(\d+):(\d+)/):null
  function locate(){
    const v=view.current,doc=v.state.doc
    const target=doc.line(Math.max(1,Math.min(+match[1],doc.lines)))
    const anchor=target.from+Math.min(target.length,Math.max(0,+match[2]-1))
    v.dispatch({selection:{anchor},effects:EditorView.scrollIntoView(anchor,{y:'center'})})
    v.focus()
    box.current?.scrollIntoView({block:'center'})
  }
  function replay(){
    showInput(true)
    setInputs(row.input)
    setResult(null)
    say('已载入用例 '+(selected+1)+'，点击运行可单独检查')
    requestAnimationFrame(()=>box.current?.scrollIntoView({block:'center'}))
  }
  return <div className={'studio '+(sample?'sample ':'')+(full?'full':'')} style={{'--code-size':p.font+'px'}}>
    <div className="ide">
      <div className="ide-head between"><div className="inline"><FileCode2 size={17}/>{file}{modified&&<small>草稿</small>}</div>
        <div className="inline ide-tools"><span>{standards[lang]}{compiler?.version?' · GCC '+compiler.version:''}</span>
        <Tool label={'导出 '+file} icon={Download} size={16} onClick={()=>downloadText(view.current.state.doc.toString(),file)}/>
        <Tool label="复制代码" icon={Copy} size={16} onClick={async()=>{try{await navigator.clipboard.writeText(view.current.state.doc.toString());say('代码已复制')}catch{say('可在编辑器内全选并按 Ctrl+C 复制')}}}/>
        <Tool label="还原初始代码" icon={RotateCcw} size={16} disabled={!modified||busy} onClick={()=>ask('还原初始代码？','当前编辑器里的改动将被替换。可以先复制代码留存。',()=>setCode(template),'还原')}/>
        <Tool label={full?'退出全屏':'全屏编辑'} icon={full?Minimize2:Maximize2} size={16} onClick={()=>expand(v=>!v)}/></div>
      </div>
      <div className="edit-box" ref={box}/>
      <div className="ide-foot between wrap">
        <button className="input-toggle inline" onClick={()=>showInput(x=>!x)} aria-expanded={openInput}><Terminal size={16}/>标准输入<ChevronDown size={14}/></button>
        <div className="inline"><span className="shortcut">Ctrl + Enter</span>
        {busy?<Button icon={Square} kind="danger" onClick={()=>bridge('stop').catch(()=>{})}>停止</Button>:<>
        <Button icon={Play} className="run-btn" kind={q?'ink':'primary'} onClick={()=>run('run')}>运行</Button>
        {q&&<Button icon={Send} onClick={()=>run('judge')}>提交测试</Button>}</>}</div>
      </div>
      {q&&openInput&&<div className="case-use inline wrap"><span>载入输入</span>{q.cases.slice(0,2).map((a,i)=><button className={inputs===a.input?'current':''} key={i} onClick={()=>setInputs(a.input)}>样例 {i+1}</button>)}</div>}
      {openInput&&<textarea className="stdin" value={inputs} aria-label="标准输入" placeholder="在这里填入程序需要读取的数据，无输入时留空" maxLength={16000} onChange={e=>setInputs(e.target.value)}/>}
    </div>
    <div className="console" aria-live="polite" ref={tail}>
      {busy?<div className="inline muted"><LoaderCircle className="spin" size={16}/>正在编译并运行…</div>:
      !result?<><div className="between"><strong>{sample||demo?'示例输出':'运行结果'}</strong><small>{sample||demo?'修改后可再次运行':'仅运行你信任的代码'}</small></div>{sample||demo?<pre>{sample?.expected||demo?.expected}</pre>:<p className="muted">点击「运行」查看控制台输出{q?'，提交后会检查全部 '+q.cases.length+' 组用例。':'。'}</p>}</>:
      result.rows?<><div className="between"><strong className={'inline '+(result.ok?'good':'bad')}>{result.ok?<CheckCircle2 size={18}/>:<CircleX size={18}/>}{result.ok?'全部通过':'未通过'}　{result.passed} / {result.rows.length}</strong><small>运行 {result.ms} ms</small></div>
        <div className="case-list">{result.rows.map((a,i)=><button key={i} onClick={()=>setSelected(i)} className={(i===selected?'chosen ':'')+(a.ok?'good':'bad')}>{a.ok?<Check size={14}/>:<X size={14}/>}用例 {i+1}</button>)}</div>
        <div className="compare">{[['输入',row.input||'无'],['期望输出',row.output||'（空）'],['实际输出',row.actual||'（空）']].map(([k,v])=><div key={k}><small>{k}</small><pre>{v}</pre></div>)}</div>{row.issue&&<pre className="bad">{row.issue}</pre>}
        <button className="text inline case-replay" onClick={replay}><Terminal size={15}/>载入用例 {selected+1} 到标准输入</button></>:
      <><div className="between"><strong className={result.error?'bad':'good'}>{result.compile?'编译未通过':result.error?'未能运行':'运行成功'}</strong>{result.ms!=null&&<small>运行 {result.ms} ms</small>}</div>
      {result.out!=null&&<pre>{result.out||(result.error?'':'（没有输出）')}</pre>}
      {result.error?<>{match&&<button onClick={locate} className="text inline error-location"><FileCode2 size={15}/>定位到第 {match[1]} 行，第 {match[2]} 列<ChevronRight size={14}/></button>}<pre className="bad">{result.error}</pre>{runningError(result.error)&&<p className="hint">{runningError(result.error)}</p>}</>:result.err?<pre>{result.err}</pre>:null}</>}
      {result?.warning&&<details className="compile-notes"><summary>编译警告</summary><pre>{result.warning}</pre></details>}
      {result?.rows&&result.ok&&<p className="hint">自检　{review[q.lesson-1]}</p>}
      {result?.source&&result.source!==view.current?.state.doc.toString()&&<small className="warn">代码已修改，以上为上次运行结果。</small>}
    </div>
    {askRun&&<Dialog label="在本机运行 C / C++" onClose={()=>consent('')}><p>代码将使用你当前 Windows 账户的权限执行，可以访问文件和网络。请只运行你自己编写或已检查过的代码。</p><p className="muted">程序有运行时长和输出限制，没有安全沙箱。每次打开软件时，首次运行会提醒你。</p>
    <footer><Button kind="outline" onClick={()=>consent('')}>取消</Button><Button icon={Play} onClick={()=>{trusted=true;consent('');run(askRun,true)}}>确认运行</Button></footer></Dialog>}
  </div>
}

export function Coding({q}){
  const {go,p}=useApp()
  const [solution,set]=useState(false)
  const ix=labs.indexOf(q),prev=ix%24?labs[ix-1]:null,next=(ix+1)%24?labs[ix+1]:null
  return <div className="coding-grid">
    <div className="panel statement">
      <div className="between"><Back to={'labs/'+q.stage}>编程实战</Back><div className="inline"><Status q={q} brief/><StarButton id={q.id}/></div></div>
      <h1>{q.title}</h1><div className="inline wrap"><Chip color="blue">{standards[q.lang]}</Chip><Level q={q}/><LessonLink id={q.lesson}/></div>
      <p className="problem-text">{q.prompt}</p>
      <div className="samples">{q.cases.slice(0,2).map((v,i)=><div key={i}><h3>样例 {i+1}</h3><div className="sample-io"><small>输入</small><pre>{v.input||'无'}</pre><small>输出</small><pre>{v.output||'（空）'}</pre></div></div>)}</div>
      <p className="muted mini">提交会运行 {q.cases.length} 组用例，按输出文本判定，忽略末尾空白。代码写法请自行核对。</p>
      <div className="between"><Button kind="outline" icon={ArrowLeft} disabled={!prev} onClick={()=>go('code/'+prev.id)}>上一题</Button><Button kind="soft" disabled={!next} onClick={()=>go('code/'+next.id)}>下一题<ArrowRight size={15}/></Button></div>
      <details className="idea"><summary>解题思路</summary><p>{q.why}</p><button className="text inline" onClick={()=>set(true)}><Eye size={16}/>查看参考解法</button></details>
      <details className="idea"><summary>提交前自检</summary><p>{review[q.lesson-1]}</p></details>
      <Note id={q.id} label="解题笔记"/>
    </div>
    <Editor q={q} key={q.id}/>
    {solution&&<Dialog label="参考解法" wide onClose={()=>set(false)}><p>{q.why}</p><CodeBlock code={q.solution}/><footer><Button onClick={()=>set(false)}>回到编辑器</Button></footer></Dialog>}
  </div>
}
export function Sandbox({demo}){
  const {compiler,p,go,path}=useApp()
  const lang=demo?.lang||(['c','cpp'].includes(path.split('/')[1])?path.split('/')[1]:p.track)
  return <div className="sandbox stack"><div className="between wrap">
    {demo?<div className="inline wrap"><Back to={p.session?.ids.includes(demo.id)?'quiz':'bank'}>返回练习</Back>
      <span className="muted">第 {pad(demo.no,4)} 题 · {byId[demo.lesson].name}　这里的改动会单独保存。</span>
      <button className="text" onClick={()=>go('play/'+lang)}>自由编程</button></div>:
      <div className="inline wrap"><div className="route-switch" role="group" aria-label="编辑器语言">
        {Object.keys(standards).map(k=><button key={k} aria-pressed={lang===k} onClick={()=>go('play/'+k)}>{standards[k]}</button>)}</div>
        <span className="muted">单文件程序，两种语言的草稿各自保存。</span></div>}
    <Chip color={compiler?.version?'green':'orange'}>{compiler?.version?'本机 GCC / G++ '+compiler.version:native?'未连接编译器':'浏览器版'}</Chip></div>
    {demo&&<div className="notice wrap"><strong>验证思路</strong>　{demo.note}</div>}
    <Editor demo={demo} key={demo?.id||lang} language={lang}/>
    {!demo&&<Shelf lang={lang}/>}</div>
}
