# CodeCape · C / C++ 学习港

用 **48 节中文短课、144 个核心知识点和 192 道练习** 学习 C17 与 C++20。每课先读一个可运行的程序，再做 3 道自测，最后独立写一个程序。两条路线都能单独开始，进度保存在本机，无需注册。

**[下载 Windows x64 桌面版](https://github.com/yfishhh/CodeCape/releases/latest/download/CodeCape-Windows-x64.zip)**　·　[下载离线浏览器版](https://github.com/yfishhh/CodeCape/releases/latest/download/CodeCape-Web.zip)　·　[版本与校验值](https://github.com/yfishhh/CodeCape/releases/latest)　·　[课程与知识点对照表](课程与知识点.md)

![学习概览](预览/学习概览.png)

## 开始使用

| 选择版本 | 如何打开 | 功能 |
| --- | --- | --- |
| Windows x64 | 将压缩包完整解压，保留 DLL，双击 `CodeCape.exe` | 完整课程、交互实验、编辑器、本地编译和提交判题 |
| 离线浏览器版 | 将压缩包解压，在现代浏览器里打开 `index.html` | 看课、自测、复习、做交互实验和编辑程序。浏览器无法调用本机编译器 |

桌面版适用于 Windows 10 / 11 x64，需要 [WebView2 运行时](https://developer.microsoft.com/microsoft-edge/webview2/) 与 .NET Framework 4.8。运行示例和提交编程题需要本机提供 **MinGW-w64 GCC 与 G++**。已实测小熊猫 C++ 自带的 GCC / G++ 11.5.0 x64 POSIX 线程版本。发布包不含编译器，请在「学习设置」里检查识别结果，未找到时可参考[编译环境说明](#编译环境与运行边界)。

> **本地运行提醒**　编译器和练习程序以当前 Windows 账户权限运行，能读写文件并使用网络。只运行自己编写或确认可信的代码。桌面程序未做商业代码签名。

## 如何学习

第一次接触程序设计，建议先选 C 语言，点「开始学习」，运行第一节的五行示例。每天完成 1 节课、3 道自测和 1 道编程题。用时因编程经验而异。已学过基础语法可以直接进入 C++，首课有变量、分支、循环和函数的补课入口。

1. 先读本课目标。在编辑器运行示例，点击「分步讲解」，用左右方向键观察执行顺序和变量变化。点击课首知识点可定位到具体解释。
2. 修改「动手试试」里指定的条件，先预测结果再运行。部分课程带有交互实验。代码实验室中也有完整的实验列表。
3. 完成单选题、填空题、读程序题各一道。提交后查看解析，点「去实验室验证」会打开该知识点专用的完整程序。修改会保存在本题草稿中。
4. 打开本课实战，用给出的代码框架补全 TODO。「运行」使用自己的输入，「提交测试」逐组判题。可以载入某个失败用例单独复现，也可以从编译诊断跳到源代码行。
5. 对照「提交前自检」核对实现，再标记已学。记录的是课次和答题表现两类信息，读完课本身不会把知识点计为已巩固。

### 学习路线

| 路线 | 第 1 至 3 阶段 | 第 4 至 6 阶段 | 练习 |
|---|---|---|---|
| C17 | 程序、类型、控制流、函数、递归、数组和文本 | 指针、动态内存、结构体、位运算、文件和数据结构 | 24 节课，96 道题 |
| C++20 | 流、引用、类、对象所有权、多态、模板和异常 | 标准库、算法、范围、并发和工程测试 | 24 节课，96 道题 |

每条路线各有 6 道阶段项目，已包含在编程题中。C 以环形队列调度台结课，C++ 以可校验输入的库存账本结课。[课程与知识点对照表](课程与知识点.md) 列出 144 个教学目标及题号。重点覆盖基础到进阶的常用主题，完整语言标准、平台开发与大型构建系统还需要另外学习。

<details>
<summary>展开查看知识清单、指针分步讲解和编程实战</summary>

![按知识点检查自测与实战进度](预览/知识清单.png)
![分步查看指针如何改变数据](预览/指针分步讲解.png)
![编辑器与样例输入](预览/编程实战.png)

</details>

### 怎样复习

- 知识清单会显示未练习、待复习、待实战、已巩固。答错后需连续答对两次才能移出待复习。本课编程题尚未通过，或编程题还需纠错时，已经通过的自测对应项会显示待实战。
- 今日练习按所选路线安排。从已学课、当前课和此前做过的题中选取，优先复习往日错题和到期项目。自测的复习间隔依连续正确次数为 1、3、7、14、30 天，之后保持 30 天。到期是提醒，不会自动扣除已有记录。
- 学习目标按当天提交过的不同题号计算。限时测试交卷前可以改答案，未答题计入失分，不增加练习量或错题。本地记录保存最近 50 次限时测试。
- 顶部 Ctrl + K 可搜索课程、知识点和题号。编辑器内 Ctrl + Enter 运行，Esc 退出全屏。编辑器右上角可导出 main.c 或 main.cpp。

### 交互实验

| C 语言 | C++ |
|---|---|
| 短路与整数除法、递归调用栈、零字节、指针改写、扩容失败、位掩码、环形队列 | 引用与副本、共享所有权、虚函数、容器顺序、二分边界、动态规划、图搜索、原子计数 |

交互实验是可操纵的教学模型，分步讲解基于原始示例。自行修改的程序用「运行」查看实际编译与输出。两种教学方式可互相对照。

![图的广度优先搜索](预览/图搜索实验.png)

## 编译环境与运行边界

打开「学习设置」可查看编译器版本和目录。按优先级检查用户环境变量 `CODECAPE_BIN`、`MINGW_HOME` 下的 bin、程序旁的 `toolchain\bin`、系统 PATH，以及小熊猫 C++ 和 MSYS2 的常见目录。两种编译器要在同一个 bin 中。未找到时，可将用户环境变量 `CODECAPE_BIN` 设为包含 gcc.exe 和 g++.exe 的目录，然后重启软件。建议使用 GCC 11 以上的 x64 POSIX 线程版。并发课需要 C++ 标准库支持 std::thread。

- 桌面版用 `-std=c17` 和 `-std=c++20` 编译 UTF-8 单文件程序。诊断启用常见警告，缺少必要返回值视为错误。可用的 C++20 特性取决于工具链，课程选用本机能编译的部分。
- 编译上限 25 秒，每个输入运行上限 4 秒，输出和错误流各限制 32,768 个字符。Windows Job Object 负责进程与资源限制。源码上限 50,000 个字符，单次标准输入上限 16,000 个字符。
- 编译器和用户程序会以当前 Windows 账户权限在本机执行，可以访问该账户有权访问的文件和网络。没有提供安全沙箱。只运行自己编写或已经确认可信的代码。首次运行有本机执行提示，可中途停止。
- 编译在临时目录中进行。一次提交只编译一次，每个用例独立启动进程，同次提交共用工作目录，结束后尝试清理。请用相对路径做实验，不要打开重要文件写入。
- 判题要求正常退出，按标准输出比较，统一换行符并忽略结尾空白。输出正确不能证明资源管理、处理复杂度、全部边界或指定语法均正确。每题还附有针对实现方式的自检提醒。

## 保存和迁移

Windows 桌面端使用 `%LOCALAPPDATA%\CodeCape\WebView2` 内的本地站点存储。C 和 C++ 的学习位置、代码草稿分别保存。进度与 JavaTrail 完全分开。浏览器版的数据取决于文件路径和当前浏览器配置。

清除浏览器数据、更新系统或更换电脑前，在「学习设置」里导出 JSON。恢复会替换现有记录。导入文件包括代码草稿，只导入可信文件。「我的笔记」支持另存 Markdown。若本地存档损坏，软件将暂停自动覆盖并提供原文件导出。记录过大时先备份，再精简多余草稿。

## 开发与测试

使用 Node.js 24 和 npm 构建浏览器版。完成后打开项目根目录的 `index.html` 即可使用。以下命令也会验证进度逻辑、题库结构和知识点映射。

```sh
git clone https://github.com/yfishhh/CodeCape.git
cd CodeCape
npm ci
npm run build
node --test tests/engine.test.mjs
node tools/verify.mjs --structure
```

Windows 桌面构建还需要 Windows PowerShell 和 .NET Framework 64 位编译器。首次构建从 NuGet 获取 Microsoft.Web.WebView2 1.0.4402.50，并核对固定 SHA-256。构建结果在 `app\CodeCape.exe`。原生测试与完整打包需要 GCC 和 G++。

```powershell
npm run build:desktop
npm run test:ui
npm run test:native
npm run pack:windows
```

- `data/*.cape` 为 12 个阶段的课程源文件，`data/demos.mjs` 为单选和填空题的验证程序，`data/review.mjs` 为编程题的自检提示。
- `tools/content.mjs` 解析数据并检查题目映射、步骤行号和重复内容。`node tools/syllabus.mjs` 重新生成课程对照表。
- `src/engine.mjs` 管理评分、进度和复习间隔。`src/models.mjs` 承载交互实验计算。`desktop/App.cs` 和 `desktop/Runner.cs` 管理桌面壳、导出和本地编译。
- `node tools/verify.mjs --structure` 只做数据检查。完整验证调用桌面程序使用的同一份 C# 运行器。`--stage=1,2` 可按阶段缩小范围。
- 界面测试默认使用 Edge 的独立无头配置，可通过 `EDGE_PATH` 指定浏览器路径。桌面集成测试使用 `& '.\tools\desktop.ps1' -Smoke` 构建，从 build 目录运行 `testapp\CodeCape.exe`。测试配置与正常学习档案隔离。
- `npm run test:native` 会编译并运行所有课程示例、自测验证程序和编程题参考解，还会测试超时、取消和错误诊断。请先审阅从外部取得的改动。
- 打包脚本在 `build\release-app` 单独构建，保留正在使用的 `app`。脚本输出 Windows 包、浏览器包、源码包及 `SHA256SUMS.txt`，逐文件校验包内外内容。源码包不含 node_modules、WebView2 SDK、用户进度或本机工具链。

## 参与改进

若发现讲解有歧义、样例与实际输出不一致或界面异常，欢迎[提交问题](https://github.com/yfishhh/CodeCape/issues/new)。请附上路线、题号和复现步骤，避免上传个人学习备份。修改题库、示例与讲解的方法见[贡献指南](CONTRIBUTING.md)。

## 题目来源与许可

首版课程、题目、解析、参考程序、用例和交互实验由 OpenAI Codex 为 CodeCape 编写。常见的算法和基础练习可能与其他教材相似。

项目内按题型检查重复内容。单选、填空和编程题比较题面，读程序题比较给出的代码。另对 48 个课程示例、144 个验证程序和 48 份参考解统一去除空白后比较文本。这样的检查不能判断解题思路是否相同，也没有做全网逐题查重。

代码、课程、题库和自有文档按 [MIT 许可证](LICENSE) 开源。部分界面与学习记录逻辑沿用同系列的 [JavaTrail](https://github.com/yfishhh/JavaTrail)，保留原许可声明。第三方组件和字体保留各自许可，分发包附带 `THIRD-PARTY-NOTICES.txt`。`package.json` 的 `private` 字段用于防止误发布到 npm。

## 参考

课程为本项目编写。语言主题可对照 [C 语言参考](https://en.cppreference.com/w/c/language.html) 和 [C++ 语言参考](https://en.cppreference.com/w/cpp/language.html) 查阅。编译器选项见 [GCC 11.5 方言选项](https://gcc.gnu.org/onlinedocs/gcc-11.5.0/gcc/C-Dialect-Options.html) 与 [GCC 的 C++ 标准支持](https://gcc.gnu.org/projects/cxx-status.html)。界面参考在线 [Frontend Design 技能](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md)，设计和插画说明见 [DESIGN.md](DESIGN.md)。
