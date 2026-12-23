import {writeFileSync} from 'node:fs'
import {content} from './content.mjs'
import {standards,types} from '../data/stages.mjs'
import {review} from '../data/review.mjs'
const {stages,lessons,questions}=content()
const num=q=>String(q.no).padStart(4,'0')
const rows=['# CodeCape 课程与知识点对照表','',
  '两条路线各有 6 个阶段、24 节课。每节 3 个核心知识点，各有 1 道自测与可运行的验证程序。第 4 题是编程实战。最后一列给出本课程序通过后还需自己检查的写法。','',
  '在桌面版按 Ctrl + K 搜四位题号，可直接定位练习。知识清单支持按知识点名称筛选。','']
for(const s of stages){
  const section=lessons.filter(l=>l.stage===s.id)
  rows.push('## '+standards[s.lang]+' · 第 '+s.order+' 阶段　'+s.name,'',s.description,'',
    '| 课次 | 课程 | 知识点与自测题号 | 编程题 | 代码自检 |','|---|---|---|---|---|')
  for(const l of section){
    const qs=questions.filter(q=>q.lesson===l.id)
    const cells=l.items.map(([name],i)=>name+'（'+num(qs[i])+' '+types[qs[i].t]+'）')
    rows.push('| '+((l.id-1)%24+1)+' | '+l.name+' | '+cells.join('<br>')+' | '+num(qs[3])+' '+qs[3].title+' | '+review[l.id-1]+' |')
  }
  rows.push('')
}
rows.push('## 覆盖范围','',
  '这里的 144 项是这套入门到进阶课程的教学目标。C 和 C++ 各自的完整语言标准、操作系统 API、嵌入式开发、网络编程、GUI 框架、复杂构建系统及高级模板元编程等主题需要后续专题。','')
writeFileSync('课程与知识点.md',rows.join('\n'))
console.log('Syllabus: '+lessons.length+' lessons, '+questions.length+' question references.')
