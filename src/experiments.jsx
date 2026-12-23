import React,{useState} from 'react'
import {ArrowRight,ArrowLeft,ChevronRight,FlaskConical,MoveRight,Plus,Minus,RotateCcw,ChevronsRight,Lightbulb,MousePointer2,Play,CircleCheck} from 'lucide-react'
import {labFor,byId,standards} from './data'
import {Button,Tool,Chip,Select,useApp,Dialog} from './ui'
import {gcdFrames,ringCommand,ringValues,grow,changeFlag,sorted,binaryFrames,dpFrames,ports,breadthFrames} from './models.mjs'

function Tiles({values,labels=[],highlight=[],quiet=[],title='数据',onPick,suffix,small}){
  const Tag=onPick?'button':'div'
  return <div className={'sim-tiles '+(small?'narrow':'')} role="group" aria-label={title}>
    {values.map((v,i)=><Tag key={i} className={'sim-tile '+(highlight.includes(i)?'lit ':'')+(quiet.includes(i)?'faint':'')} {...(onPick?{onClick:()=>onPick(i),'aria-pressed':highlight.includes(i)}:{})}>
      <small>{labels[i]??i}</small><b className="mono">{v??'·'}</b>{suffix&&<small>{suffix[i]||' '}</small>}
    </Tag>)}
  </div>
}
function Slider({name,min=0,max,value,set}){
  return <label className="sim-slider"><span>{name}</span><input type="range" min={min} max={max} value={value} onChange={e=>set(+e.target.value)}/><b className="mono">{value}</b></label>
}
function State({code,children}){
  return <div className="sim-state" aria-live="polite">{code&&<pre>{code}</pre>}<div>{children}</div></div>
}
function Steps({at,total,set}){
  return <div className="sim-steps between wrap"><span className="muted">第 {at+1} / {total} 步</span><div className="inline">
    <Button kind="outline" icon={ArrowLeft} disabled={!at} onClick={()=>set(at-1)}>上一步</Button>
    <Button icon={at+1===total?RotateCcw:ArrowRight} onClick={()=>set((at+1)%total)}>{at+1===total?'再看一次':'下一步'}</Button>
  </div></div>
}
function Choices({items,at,set}){
  return <div className="sim-choices inline wrap">{items.map((v,i)=><button key={i} aria-pressed={at===i} onClick={()=>set(i)}>{v}</button>)}</div>
}
function Division(){
  const [n,count]=useState(12),[k,size]=useState(5)
  const valid=k>0
  return <>
    <Slider name="人数" value={n} set={count} max={20}/><Slider name="每船座位" value={k} set={size} max={8}/>
    <div className="seat-list">{valid&&n>0?Array.from({length:Math.ceil(n/k)},(_,i)=><div className="boat" key={i} title={'第 '+(i+1)+' 艘'}>{Array.from({length:k},(_,j)=><i key={j} className={i*k+j<n?'filled':''}/>)}</div>):<span>{k?'没有乘客，商和余数都为 0。':'容量为 0，跳过计算。'}</span>}</div>
    <State code={'seats > 0 && people % seats == 0  →  '+Number(valid&&n%k===0)}>
      {valid?<>满船数 <b>{Math.floor(n/k)}</b>，还剩 <b>{n%k}</b> 人。图中实心圆表示乘客，空心圆表示空座位。</>:'左边为假，右边的取余表达式不会被执行。这样可以在除数为零时避免无效计算。'}
    </State>
  </>
}
function Recursion(){
  const [a,first]=useState(48),[b,second]=useState(18),[at,set]=useState(0)
  const frames=gcdFrames(a,b),f=frames[at]
  return <>
    <Slider name="a" value={a} min={1} max={80} set={v=>{first(v);set(0)}}/>
    <Slider name="b" value={b} max={80} set={v=>{second(v);set(0)}}/>
    <div className="stack-model">{frames.slice(0,at+1).map((v,i)=><div className={'mono '+(i===at?'lit':'')} key={i} style={{marginLeft:i*9}}>
      <span>gcd({v.a}, {v.b})</span><small>{i===at?(f.b?'正在计算':'到达出口'):'等待返回'}</small>
    </div>)}</div>
    <State code={f.b?f.a+' % '+f.b+' = '+f.remainder:'return '+f.a}>{f.b?'下一次调用会把余数作为新的第二个参数。它严格小于 '+f.b+'。':'到达基线。最大公约数是 '+f.a+'，各层把同一个结果交回上层。'}</State>
    <Steps at={at} set={set} total={frames.length}/>
  </>
}
function CString(){
  const [end,set]=useState(4)
  const letters='CapeBay'.split('')
  const data=[...letters,'\\0'].map((v,i)=>i===end?'\\0':v)
  return <>
    <p>点击格子，选择把哪一个字节写成 '\0'。每次选择都从原数组重新计算。</p>
    <Tiles values={data} highlight={[end]} quiet={data.map((_,i)=>i).filter(i=>i>end)} onPick={set} title="选择终止字节"/>
    <State code={'sizeof buf = 8     strlen(buf) = '+end+'\nprintf("%s", buf)  →  "'+letters.slice(0,end).join('')+'"'}>
      原始缓冲区仍占 8 字节。字符串运算到下标 {end} 就停下，后面的字节即使还在，也不再参与输出。
    </State>
  </>
}
function Alias({reference=false}){
  const [box,setBox]=useState({a:4,b:9,value:4})
  const [p,pick]=useState('a')
  const [last,show]=useState(reference?'int copy = a;  int& r = a;':'int *p = &a;')
  const name=reference?'r':'*p'
  function target(i){
    const key=['a','b',null][i]
    pick(key);show(key?'p = &'+key+';':'p = NULL;')
  }
  function update(){
    setBox({...box,[p]:box[p]+1})
    show(name+' += 1;')
  }
  return <>
    {reference?<p>引用 r 绑定 a，copy 保留了最初的副本。试着写入 r，或把 b 的值赋给 r。</p>:<Choices items={['p = &a','p = &b','p = NULL']} at={['a','b',null].indexOf(p)} set={target}/>}
    <div className="alias-board">
      <div className="alias-source mono">{reference?'r':'p'} <b>{p?(reference?'a':'&'+p):'NULL'}</b></div>
      <MoveRight size={28} style={{opacity:p?1:.25}}/>
      <Tiles title="变量中的值" values={reference?[box.a,box.b,box.value]:[box.a,box.b]} labels={['a','b','copy']} highlight={p?[p==='a'?0:1]:[]}/>
    </div>
    <div className="inline wrap"><Button icon={Plus} disabled={!p||box[p]>=99} onClick={update}>{name} 加一</Button>{reference?
      <Button kind="soft" onClick={()=>{setBox({...box,a:box.b});show('r = b;')}}>执行 r = b</Button>:
      <Button kind="soft" onClick={()=>{setBox({...box,a:box.b,b:box.a});show('swap(&a, &b);')}}>交换 a 和 b</Button>}</div>
    <State code={last}>{reference?'r 始终是 a 的别名。通过它赋值只会改变 a，copy 仍为 4。':p?'通过 *p 读到的是 '+box[p]+'。改变 p 的指向不会移动 a 和 b 两个变量。':'此时没有有效目标，不能解引用。为避免无效访问，已禁用写入操作。'}</State>
  </>
}
function Allocation(){
  const [v,set]=useState({items:[1,2],cap:2,message:'数组刚好装满。先模拟一次扩容失败，看看哪一项会发生变化。',code:'len = 2, cap = 2'})
  return <>
    <div className="between"><b>可用存储</b><span className="mono">len = {v.items.length}　cap = {v.cap}</span></div>
    <Tiles values={Array.from({length:v.cap},(_,i)=>v.items[i]??'—')} highlight={[v.items.length-1]} quiet={Array.from({length:v.cap-v.items.length},(_,i)=>v.items.length+i)} title="动态数组"/>
    <div className="inline wrap"><Button icon={Plus} disabled={v.items.length===8} onClick={()=>set(grow(v))}>追加一项</Button>
      <Button kind="outline" disabled={v.items.length!==v.cap||v.cap===8} onClick={()=>set(grow(v,true))}>模拟扩容失败</Button></div>
    <State code={v.code}>{v.message}{v.items.length===8&&' 图示已满，可以重置后再试。'}</State>
  </>
}
function Bitmask(){
  const [flags,set]=useState(5),[k,pick]=useState(2),[last,record]=useState('flags = 5u;')
  const indices=[7,6,5,4,3,2,1,0]
  function update(op,sign){
    const after=changeFlag(flags,k,op)
    record('flags '+sign+' (1u << '+k+');   // '+flags+' → '+after)
    set(after)
  }
  return <>
    <p>点选一个位号，再决定打开、关闭或翻转它。最低位是最右边的第 0 位。</p>
    <Tiles labels={indices.map(i=>'位 '+i)} values={indices.map(i=>(flags>>i)&1)} onPick={i=>pick(7-i)} highlight={[7-k]} title="选择标志位" small/>
    <div className="inline wrap"><Button onClick={()=>update('set','|=')}>置 1</Button><Button kind="outline" onClick={()=>update('clear','&= ~')}>清 0</Button><Button kind="soft" onClick={()=>update('toggle','^=')}>翻转</Button></div>
    <State code={last}>选中的掩码是 <b className="mono">{(1<<k).toString(2).padStart(8,'0')}</b>，当前整数为 <b>{flags}</b>。掩码以外的位保持不变。</State>
  </>
}
function Ring(){
  const [r,set]=useState({slots:[null,4,9],head:1,size:2,code:'head = 1, size = 2',message:'先试一次入队。头部空位能够继续使用。'})
  const [next,advance]=useState(5)
  const tail=(r.head+r.size)%3
  function command(cmd){if(cmd==='push'&&r.size<3)advance(n=>n+1);set(ringCommand(r,cmd,next))}
  return <>
    <div className="between"><b>物理数组</b><span className="mono">head = {r.head}　size = {r.size}</span></div>
    <Tiles title="队列缓冲区" values={r.slots} labels={['a[0]','a[1]','a[2]']} highlight={r.size?[r.head]:[]} suffix={[0,1,2].map(i=>r.size&&i===r.head?'队首':r.size<3&&tail===i?'下次写入':'')}/>
    <div className="between wrap"><span>逻辑顺序　<b className="mono">{ringValues(r).join(' → ')||'空'}</b></span>
      <div className="inline"><Button onClick={()=>command('push')}>入队 {next}</Button><Button kind="outline" onClick={()=>command('pop')}>出队</Button></div>
    </div>
    <State code={r.code}>{r.message}</State>
  </>
}
function Owners(){
  const [owners,set]=useState(['a','b']),[notice,message]=useState('观察者 watch 不计入强引用。依次放弃 a 和 b，再尝试 lock。')
  function drop(id){const next=owners.filter(v=>v!==id);set(next);message(next.length?'还有 '+next.length+' 个强引用，对象继续存活。':'最后一个强引用释放，对象被销毁。弱观察者仍可判断对象已失效。')}
  function lock(){
    if(!owners.length){message('lock() 返回空指针，不能让已销毁的对象复活。');return}
    set([...owners,'p']);message('lock() 成功，临时指针 p 也拥有一份强引用。释放 p 前，对象不会销毁。')
  }
  return <>
    <div className="sim-owners">{['a','b','p'].map(id=><div className={owners.includes(id)?'lit':''} key={id}><b className="mono">{id}</b><small>{owners.includes(id)?'持有':'空'}</small><button className="text" disabled={!owners.includes(id)} onClick={()=>drop(id)}>reset()</button></div>)}</div>
    <div className="between wrap"><span>强引用 <b>{owners.length}</b>　{owners.length?'对象存活':'对象已销毁'}</span>
    <Button onClick={lock} disabled={owners.includes('p')}>p = watch.lock()</Button></div>
    <State code={'watch.expired()  →  '+String(!owners.length)}>{notice}</State>
  </>
}

function Dispatch(){
  const [choice,set]=useState(1),[amount,price]=useState(9)
  const types=['Full','Half']
  return <>
    <Slider name="原价" value={amount} set={price} max={30}/>
    <Choices items={['Full 全票','Half 半票']} at={choice} set={set}/>
    <div className="alias-board">
      <div className="alias-source mono">const Fare&amp; f<b>f.cost(n)</b></div><MoveRight size={26}/>
      <div className="dispatch-target"><small>实际对象</small><b className="mono">{types[choice]}</b><span className="mono">{choice?'n / 2':'n'}</span></div>
    </div>
    <State code={types[choice]+'::cost('+amount+')  →  '+(choice?Math.floor(amount/2):amount)}>
      调用者始终使用 Fare 引用。切换实际对象后，相同的虚函数调用会进入不同实现。示例半票的整数除法向下取整。
    </State>
  </>
}
function Containers(){
  const [items,set]=useState([4,2,9]),[way,choose]=useState(0),[n,value]=useState(5)
  const [last,show]=useState('可以先切换取值规则。切换不会改变已经加入的元素。')
  const pos=!items.length?-1:way===0?0:way===1?items.length-1:items.indexOf(Math.min(...items))
  function pop(){
    show('本次取走 '+items[pos]+'。剩余元素按原加入顺序展示。')
    set(items.filter((x,i)=>i!==pos))
  }
  return <>
    <Choices items={['队列 · 先到先出','栈 · 后到先出','小顶堆 · 最小优先']} at={way} set={choose}/>
    <p>按加入时间从左向右排列。高亮的是下一项要取出的数值。</p>
    {items.length?<Tiles title="加入顺序" values={items} labels={items.map((x,i)=>'#'+(i+1))} highlight={[pos]}/>:<span className="muted">暂时没有元素</span>}
    <Slider name="待加入" value={n} set={value} max={12}/>
    <div className="inline wrap"><Button icon={Plus} disabled={items.length>=7} onClick={()=>{show('已加入 '+n+'，图示最多放 7 项。');set([...items,n])}}>加入 {n}</Button><Button kind="outline" disabled={pos<0} onClick={pop}>取出下一项</Button></div>
    <State code={pos<0?'empty() → true':(way?'top()':'front()')+' → '+items[pos]}>{last} {way===2?'堆的内部排列与图示的时间顺序不同，重复的最小值不保证稳定次序。':''}</State>
  </>
}
function LowerBound(){
  const [k,key]=useState(2),[upper,mode]=useState(0),[at,set]=useState(0)
  const steps=binaryFrames(k,upper),{l,r,mid,right}=steps[at]
  return <>
    <Choices items={['lower_bound · 首个 ≥','upper_bound · 首个 >']} at={upper} set={i=>{mode(i);set(0)}}/>
    <Slider name="目标值" value={k} set={v=>{key(v);set(0)}} max={13}/>
    <Tiles title="二分搜索" values={[...sorted,'尾后']} highlight={[mid??l]} quiet={sorted.map((_,i)=>i).filter(i=>i<l||i>=r)} small/>
    {mid!=null?<State code={'['+l+', '+r+')     mid = '+mid+'     a[mid] = '+sorted[mid]}>
      {right?'中点尚未达到目标条件，可以把左边界移到 '+(mid+1)+'。':'中点已满足条件，仍可能有更早的解。把右边界收缩到 '+mid+'，保留它作为候选位置。'}
    </State>:<State code={'left = right = '+l}>{l===sorted.length?'没有元素满足条件，得到尾后迭代器。不能解引用。':'搜索结束。第一个满足条件的下标为 '+l+'，对应值为 '+sorted[l]+'。'}</State>}
    <Steps at={at} total={steps.length} set={set}/>
  </>
}
function DynamicPlan(){
  const inputs=[[2,7,9,3,1],[4,7,4],[-5,-1,-2],[8,2,9,7,3,8]]
  const [ix,choose]=useState(0),[at,set]=useState(0)
  const a=inputs[ix],steps=dpFrames(a),f=steps[at]
  return <>
    <Choices items={['示例序列','中间最大','全为负数','六个站点']} at={ix} set={i=>{choose(i);set(0)}}/>
    <Tiles title="收益和已算出的最优值" values={a} labels={a.map((_,i)=>'站 '+(i+1))} highlight={[at]} suffix={steps.map((v,i)=>i>at?'待算':'最优 '+v.best)}/>
    <div className="dp-choices">{[['跳过本站',f.skip],['选择本站',f.take]].map(([name,n])=><div className={n===f.best?'lit':''} key={name}><small>{name}</small><b>{n}</b></div>)}</div>
    <State code={'max('+f.skip+', '+f.older+' + ('+f.x+')) = '+f.best}>
      跳过时沿用前一段最优值。选择时跳过紧邻的一站，用更早的最优值 {f.older} 加上本站收益 {f.x}。{at===a.length-1&&'这一步的结果就是最终答案。'}
    </State>
    <Steps at={at} total={steps.length} set={set}/>
  </>
}
function Breadth(){
  const [source,start]=useState(0),[blocked,block]=useState(false),[at,set]=useState(0)
  const frames=breadthFrames(source,blocked),f=frames[at]
  return <>
    <div className="between wrap"><Select label="起点" value={source} options={ports.map((_,i)=>[i,'起点 '+i])} onChange={v=>{start(+v);set(0)}}/>
      <label className="inline"><input type="checkbox" checked={blocked} onChange={e=>{block(e.target.checked);set(0)}}/>断开 5 号港</label></div>
    <svg className="sim-graph" viewBox="0 0 420 200" role="img" aria-label={'各点最短距离 '+f.dist.join(', ')}>
      {f.links.map(([i,j])=><line key={i+'-'+j} x1={ports[i][0]*4.2} y1={ports[i][1]*2} x2={ports[j][0]*4.2} y2={ports[j][1]*2}/>)}
      {ports.map(([x,y],i)=><g key={i} transform={'translate('+x*4.2+','+y*2+')'} className={f.u===i?'now':f.done.includes(i)?'done':f.queue.includes(i)?'queue':''}>
        <circle r="19"/><text y="5">{i}</text><text y="34" className="graph-dist">{f.dist[i]===-1?'未到达':f.dist[i]+' 步'}</text>
      </g>)}
    </svg>
    <State code={'queue = ['+f.queue.join(', ')+']     dist[5] = '+f.dist[5]}>
      {at===0?'起点距离为 0，先把它加入队列。':'深色圆点 '+f.u+' 刚刚出队。'+(f.added.length?'新发现 '+f.added.join('、')+' 号港，记好距离再入队。':'没有新的邻居要入队。')}
      {at===frames.length-1&&(f.dist[5]===-1?' 5 号港不可达。':' 到 5 号港最少需要 '+f.dist[5]+' 步。')}
    </State>
    <Steps at={at} total={frames.length} set={set}/>
  </>
}
function Concurrency(){
  const [safe,mode]=useState(0),[at,set]=useState(0)
  const normal=[
    ['初始值 0','A 和 B 都需要把计数加一。',0,'—','—'],
    ['A 读取 0','把读取值保存在自己的临时变量中。',0,0,'—'],
    ['B 读取 0','A 尚未写回，B 得到的也为 0。',0,0,0],
    ['A 写入 0 + 1','第一次增加之后，共享计数变成 1。',1,0,0],
    ['B 写入 0 + 1','B 用先前读到的旧值计算，覆盖了第一次更新。最终只有 1。',1,0,0]
  ]
  const atomic=[
    ['初始值 0','两次 fetch_add 分别是不可分割的读改写。',0,'—','—'],
    ['A 执行 fetch_add(1)','共享值由 0 增加到 1，A 收到旧值 0。',1,0,'—'],
    ['B 执行 fetch_add(1)','共享值由 1 增加到 2，B 收到旧值 1。无论谁先执行，最终结果都为 2。',2,0,1]
  ]
  const seq=safe?atomic:normal
  const [code,note,shared,a,b]=seq[at]
  return <>
    <Choices items={['分开的 load / store','原子 fetch_add']} at={safe} set={i=>{mode(i);set(0)}}/>
    <p>这里共用一个 std::atomic&lt;int&gt;。图中演示一种合法的执行顺序，切换操作比较两次递增的结果。</p>
    <Tiles labels={['A 读取值','共享计数','B 读取值']} values={[a,shared,b]} highlight={[1]} title="并发计数"/>
    <State code={code}>{note}</State>
    <Steps at={at} total={seq.length} set={set}/>
  </>
}

export const experiments={
  4:['短路与整数除法','修改人数与容量，试试把除数设为零。',Division],
  8:['递归调用栈','拖动两个初始值，展开每一层调用。',Recursion],
  11:['零字节在哪里','移动终止符，比较数组大小和字符串长度。',CString],
  13:['用指针改写变量','让 p 改指另一个对象，或把它设为空。',Alias],
  16:['扩容成功与失败','亲手触发一次 realloc 失败。',Allocation],
  19:['八位开关','选中任意一位，观察掩码和整数值。',Bitmask],
  24:['环形队列','连续入队、出队，看下标如何回绕。',Ring],
  26:['引用与副本','通过别名赋值，观察哪一项发生改变。',()=> <Alias reference/>],
  32:['最后一个所有者','主动释放强引用，再尝试获取对象。',Owners],
  33:['虚函数分派','切换派生类型，看同一个调用如何改变。',Dispatch],
  39:['三种取值规则','比较队列、栈和小顶堆的下一项。',Containers],
  41:['二分边界','改变目标值，跟踪两个边界如何收拢。',LowerBound],
  43:['一步步填状态表','对比选和不选两种决策的收益。',DynamicPlan],
  44:['广度优先搜索','改变起点或断开航线，逐层展开节点。',Breadth],
  47:['丢失的计数','对比拆分读写与原子递增的结果。',Concurrency]
}
function LabDialog({id,close,fromLesson}){
  const {go}=useApp()
  const [revision,reset]=useState(0)
  const [title,,Board]=experiments[id]
  return <Dialog label={title} wide onClose={close} className="experiment-dialog">
    <div className="sim-head between"><small>{standards[byId[id].lang]} · {byId[id].name}</small><button className="inline text" onClick={()=>reset(r=>r+1)}><RotateCcw size={15}/>重置实验</button></div>
    <section className="sim-stage"><Board key={revision}/></section>
    <footer><Button kind="outline" onClick={close}>关闭</Button>
      {fromLesson?<Button onClick={()=>go('code/'+labFor[id].id)}>本课实战<ArrowRight size={15}/></Button>:
        <Button onClick={()=>go('lesson/'+id)}>回看课程<ArrowRight size={15}/></Button>}
    </footer>
  </Dialog>
}
export function ModelLink({id}){
  const [show,toggle]=useState(false)
  if(!experiments[id])return null
  const [name,desc]=experiments[id]
  return <>
    <button className="model-link" onClick={()=>toggle(true)}>
      <div className="badge teal"><MousePointer2 size={20}/></div>
      <span><strong>交互实验 · {name}</strong><small>{desc}</small></span><ChevronRight size={18}/>
    </button>
    {show&&<LabDialog id={id} fromLesson close={()=>toggle(false)}/>}
  </>
}
export function Shelf({lang}){
  const [id,set]=useState(0)
  const ids=Object.keys(experiments).filter(k=>byId[k].lang===lang)
  return <section className="panel lab-shelf"><div className="between wrap"><h2>交互实验</h2><small>无需编译，改变条件即可推演。</small></div>
    <div className="shelf-grid">{ids.map(k=><button key={k} onClick={()=>set(+k)}><FlaskConical size={17}/><span>{experiments[k][0]}</span><ChevronRight size={15}/></button>)}</div>
    {id>0&&<LabDialog id={id} close={()=>set(0)}/>}
  </section>
}
