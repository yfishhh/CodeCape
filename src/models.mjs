// Small deterministic models for the illustrated lessons. These never execute arbitrary code.
export const gcdFrames=(a,b)=>{
  const frames=[]
  while(b!==0){
    frames.push({a,b,remainder:a%b})
    ;[a,b]=[b,a%b]
  }
  frames.push({a,b})
  return frames
}
export function ringCommand(r,kind,value){
  const {slots,head,size}=r,cap=slots.length,next=slots.slice()
  if(kind==='pop'){
    if(!size)return {...r,message:'队列为空，本次出队被拒绝。',code:'size == 0'}
    const item=next[head]
    next[head]=null
    return {slots:next,head:(head+1)%cap,size:size-1,code:'head = ('+head+' + 1) % '+cap,
      message:'取出 '+item+'，队首向前移动一格。图里的空位表示逻辑上已不属于队列。'}
  }
  if(size===cap)return {...r,code:'size == '+cap,message:'队列已满。拒绝写入，未覆盖队首。'}
  const pos=(head+size)%cap
  next[pos]=value
  return {slots:next,head,size:size+1,code:'a[('+head+' + '+size+') % '+cap+'] = '+value,
    message:'新值写入下标 '+pos+'，入队后位于逻辑队尾。'}
}
export const ringValues=({head,size,slots})=>Array.from({length:size},(_,i)=>slots[(head+i)%slots.length])
export function grow(p,fail=false){
  const {cap,items}=p
  if(items.length>=8)return {...p,message:'图示最多容纳 8 个元素。'}
  const full=items.length===cap
  if(full&&fail)return {...p,message:'模拟申请失败。临时指针为空，保留原来的首地址、长度和数据。',code:'tmp == NULL'}
  const next=full?cap?cap*2:2:cap
  return {cap:next,items:[...items,items.length+1],code:full?'tmp = realloc(p, '+next+' * sizeof *p)':'p['+items.length+'] = '+(items.length+1),
    message:full?'申请成功，改用新指针，容量变为 '+next+'。旧的内部指针不能再用。':'空间足够，直接写入下一项，容量不变。'}
}
export function changeFlag(flags,index,op){
  const mask=1<<index
  return op==='set'?flags|mask:op==='clear'?flags&~mask:flags^mask
}
export const sorted=[1,2,2,2,5,8,12]
export function binaryFrames(key,upper=false,a=sorted){
  let l=0,r=a.length
  const frames=[]
  while(l<r){
    const mid=l+Math.floor((r-l)/2)
    const right=upper?a[mid]<=key:a[mid]<key
    frames.push({l,r,mid,right})
    if(right)l=mid+1
    else r=mid
  }
  return [...frames,{l,r}]
}
export function dpFrames(a){
  let older=0,best=0
  return a.map((x,i)=>{
    const take=older+x,skip=best
    const next=Math.max(take,best)
    const record={i,x,take,skip,best:next,older}
    older=best
    best=next
    return record
  })
}
export const ports=[[12,50],[36,18],[36,82],[64,18],[64,82],[88,50]]
export const edges=[[0,1],[0,2],[1,3],[1,4],[2,4],[3,5],[4,5]]
export function breadthFrames(source,blocked=false){
  const dist=ports.map(()=>-1),q=[source],done=[],frames=[]
  const links=edges.filter(([a,b])=>!blocked||b!==5)
  dist[source]=0
  const copy=(u,added)=>({u,added,dist:dist.slice(),queue:q.slice(),done:done.slice(),links})
  frames.push(copy(null,[source]))
  while(q.length){
    const u=q.shift()
    const added=[]
    done.push(u)
    for(const [a,b] of links){
      const v=a===u?b:b===u?a:-1
      if(v<0||dist[v]!==-1)continue
      dist[v]=dist[u]+1
      q.push(v)
      added.push(v)
    }
    frames.push(copy(u,added))
  }
  return frames
}
