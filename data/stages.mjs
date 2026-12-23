export const stages = [
  ['从第一行 C 开始','在控制台收发数据，读懂类型、表达式和编译信息。','Terminal','teal'],
  ['控制流程与函数','做出选择，控制循环，把问题分解为可验证的小函数。','Workflow','amber'],
  ['数组与文本','用下标组织一维和二维数据，可靠地读取并解析字符串。','Boxes','blue'],
  ['指针与动态内存','画出地址和对象的关系，管理动态数组的申请、扩容与释放。','GitFork','purple'],
  ['数据建模与模块','用结构体、枚举和位标志表达状态，把接口从实现中分离。','Layers3','cyan'],
  ['文件与数据结构','读写文件，传递比较函数，自己实现链表和环形队列。','Files','teal'],
  ['走进现代 C++','从输入流开始，理解引用、类型推导、重载和字符串。','Sailboat','teal'],
  ['对象与资源管理','让构造、析构和智能指针管理资源，区分复制与移动。','Boxes','blue'],
  ['多态与泛型','用接口和模板复用代码，清晰地表达操作与失败路径。','Network','purple'],
  ['标准库容器与算法','按访问方式选容器，用迭代器、算法和 Lambda 处理数据。','Layers3','amber'],
  ['算法与复杂度','从二分到树、动态规划和图，推导边界并验证思路。','Workflow','cyan'],
  ['工程实践与综合项目','组合文件、范围、并发和测试，交付一个带校验的命令行应用。','Anchor','teal']
].map(([name,description,icon,color],i)=>({id:i+1,order:i%6+1,lang:i<6?'c':'cpp',name,description,icon,color}))
export const types={m:'单选题',b:'填空题',o:'读程序',c:'编程题'}
export const grades=['','基础','进阶','挑战']
export const tracks={c:'C',cpp:'C++'}
export const standards={c:'C17',cpp:'C++20'}
