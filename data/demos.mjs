// One runnable follow-up for every choice and fill question.
// Each record holds [target output, observation, snippet, optional stdin].
// The tilde-like marker ◇ inserts the actual fill-in snippet with its accepted answer.
const R=String.raw
const blanks={
  1:['OK','头文件里的声明让 printf 的调用能够被正确检查。',R`◇`],
  2:['1','比较 sizeof v 和 sizeof(double)，结果 1 表示相等。',R`◇
printf("%d", bytes == sizeof(double));`],
  3:['2.75','可以把输入改成其他带小数点的数，观察两位小数的格式。',R`double x;
if (scanf("%lf", &x) == 1) printf("%.2f", x);`,'2.75'],
  4:['9','把 x 改成非零值，对照条件运算符选择的另一侧。',R`int x = 0;
◇
printf("%d", y);`],
  5:['A','试着去掉 break，观察 case 1 会不会继续进入 default。',R`int n = 1;
◇`],
  6:['7','程序从标准输入读到末尾，负数不计入总和。',R`int sum = 0, x;
◇
printf("%d", sum);`,'4 -2 3'],
  7:['1','无参原型与定义相符，调用时不传实参。',R`◇
int next(void) { return 1; }¦printf("%d", next());`],
  8:['5','把第二个参数改为 0，确认第一层就会返回。',R`◇¦printf("%d", gcd(15, 10));`],
  9:['3','增加数组初始值，再看看元素数会不会自动更新。',R`◇
printf("%zu", n);`],
  10:['7','声明的列数与真实数组匹配。试试只改原型里的列数，查看编译错误。',R`◇
void visit(int grid[][5], int rows) {
    if (rows > 0) printf("%d", grid[0][4]);
}¦int table[8][5] = {{1, 2, 3, 4, 7}};
visit(table, 8);`],
  11:['North Bay','用含有空格的地点名测试整行读取。puts 还会自行添加一次换行。',R`◇`,'North Bay'],
  12:['1','字符分类函数的真值只要求非零，显式与 0 比较可得到 0 或 1。',R`char ch = '4';
◇
printf("%d", digit != 0);`],
  13:['2','调用前 n 是 1。传入地址后函数能改写外部的 n。',R`◆¦◈
printf("%d", n);`],
  14:['2','可以移动指针读取下一项。试试写入 *p，观察只读限定的诊断。',R`◇
++p;
printf("%d", *p);`],
  15:['1','这里的 p 最初指向栈上整数。reset 通过二级指针将它改为空。',R`◆¦int value = 3;
int *p = &value;
reset(&p);
printf("%d", p == NULL);`],
  16:['FULL','只在已用长度等于容量时打印 FULL。',R`size_t cap = 2, len = 2;
if (len == cap) puts("FULL");
else puts("SPACE");`],
  17:['2 0','只指定 x 时，y 按整数零值初始化。',R`◇
printf("%d %d", p.x, p.y);`],
  18:['B','在读取载荷前先确认标签，写入和读取使用同一个成员。',R`enum Kind { COUNT, ALERT };
enum Kind kind = ALERT;
union { int count; char code; } data;
data.code = 'B';
if (kind == ALERT) putchar(data.code);`],
  19:['5','从二进制 111 中清除中间位，得到 101。',R`◇
printf("%u", flags);`],
  20:['6','模拟头文件内容被重复包含。第二次宏已经存在，错误指令不会被处理。',R`◇
#ifndef CAPE_TICKET_H
#error guard_missing
#endif
int price(int count) { return count * 3; }¦printf("%d", price(2));`],
  21:['A','写完之后把文件位置移回开头，再读取第一个字节。',R`FILE *f = fopen("reset.txt", "w+");
if (!f) return 1;
if (fputc('A', f) == EOF || fseek(f, 0, SEEK_SET) != 0) {
    fclose(f);
    return 1;
}
int c = fgetc(f);
if (c != EOF) putchar(c);
fclose(f);`],
  22:['7','通过 op 调用函数，与调用 add(3, 4) 的结果相同。',R`◆¦◈
printf("%d", op(3, 4));`],
  23:['8','两个节点共用同一类型。沿着 b.next 可以到达 a。',R`◇¦struct Node a = {8, NULL}, b = {2, &a};
printf("%d", b.next->value);`],
  24:['0','最后一个有效下标为 2，再前进一步就回绕到 0。',R`int head = 2, cap = 3;
◇
printf("%d", head);`],
  25:['Hi','代码里没有 using 指令，因此要显式写出 std::cout。',R`◇`],
  26:['9','通过 r 修改，打印原对象 x，观察它是否同步变化。',R`◇
std::cout << x;`],
  27:['21 35','第一处没有传 rate，第二处明确指定 5。',R`◇¦std::cout << fee(7) << ' ' << fee(7, 5);`],
  28:['4','找不到分隔符时返回 npos。此处输入的斜杠在下标 4。',R`std::string s = "Cape/07";
◇
std::cout << pos;`],
  29:['0','通过只读对象调用查询。删掉 value 参数列表后的 const，比较编译结果。',R`◇¦const Counter obj{};
std::cout << obj.value();`],
  30:['0','在编译期检查 File 是否可复制构造。0 说明该操作已被禁止。',R`@type_traits
◇¦std::cout << std::is_copy_constructible_v<File>;`],
  31:['LR','传入左值和临时整数。把 std::forward<T>(x) 单独改为 x 后再试。',R`void use(int&) { std::cout << 'L'; }
void use(int&&) { std::cout << 'R'; }
◇¦int n = 7;
relay(n);
relay(8);`],
  32:['12','临时指针 p 保证 if 内的整数有效。也可以在 lock 前重置 owner 看看。',R`auto owner = std::make_shared<int>(12);
◇`],
  33:['1','检查接口是否仍是抽象类型。可以定义一个派生类并实现 next 作为延伸。',R`@type_traits
◇¦std::cout << std::is_abstract_v<Reader>;`],
  34:['0','输出运算符能通过友元授权访问私有字段。它返回流的引用，后续还能继续接入输出。',R`◇
std::ostream& operator<<(std::ostream& out, const Point& p) {
    return out << p.x;
}¦std::cout << Point{} << '\n';`],
  35:['8','把 next(7) 改成 next(7.5)，观察约束检查。',R`◇¦std::cout << next(7);`],
  36:['negative','抛出的负值错误会被匹配的处理器接住。',R`int n = -1;
try {
    ◇
} catch (const std::invalid_argument& e) {
    std::cout << e.what();
}`],
  37:['4 0','array 把长度放在类型中。空花括号会让 int 元素初值为 0。',R`◇
std::cout << values.size() << ' ' << values.back();`],
  38:['4','去掉结构化绑定中的 &，比较映射值是否还会改变。',R`std::map<int, int> counts{{1, 3}};
◇
std::cout << counts.at(1);`],
  39:['2','greater 把最小值放在堆顶。换成 less 会怎样？',R`◇
for (int x : {4, 2, 7}) heap.push(x);
std::cout << heap.top();`],
  40:['5','只有查找成功才解引用。可以删去容器中的 5，观察输出是否变空。',R`std::vector<int> v{2, 4, 5};
◇`],
  41:['1','查找 2 的左边界。对照 upper_bound 返回的下标。',R`std::vector<int> v{1, 2, 2, 5};
int k = 2;
◇
std::cout << it - v.begin();`],
  42:['5','高度按节点数计算，先取较大的子树高度，再加上根节点。',R`int height(int leftHeight, int rightHeight) {
    ◇
}¦std::cout << height(2, 4);`],
  43:['8','原序列为 2、3、5。区间 [1, 3) 只包含最后两项。',R`long long pre[] = {0, 2, 5, 10};
int l = 1, r = 3;
◇
std::cout << sum;`],
  44:['1 0','从 0 能走到 1，从 1 也能走回 0。',R`std::vector<std::vector<int>> g(2);
int u = 0, v = 1;
◇
std::cout << g[u][0] << ' ' << g[v][0];`],
  45:['31','先在本次运行的临时目录创建文本，再用输入文件流读取。',R`{ std::ofstream out("readings.txt"); out << 31; }
◇
int value{};
if (in >> value) std::cout << value;`],
  46:['1 4','投影取出 score 作为排序依据，原有行对象随之重新排列。',R`◇
std::cout << rows[0].score << ' ' << rows[1].score;`],
  47:['42','main 在 join 后才读取工作线程写入的结果。',R`int value{};
auto run = [&] { value = 42; };
◇
std::cout << value;`],
  48:['5','断言通过后继续执行。不要把必需的赋值写进 assert。',R`◇
std::cout << result;`]
}

const choices={
  1:['3','原型只给出调用形式，最后一行才提供定义。可以暂时注释掉定义，看看链接器的提示。',R`#include <stdio.h>
int count(void);
int main(void) {
    printf("%d", count());
    return 0;
}
int count(void) { return 3; }`],
  2:['0 5','先初始化为零，再赋一个新值。试试在类型前加上 const。',R`int n = 0;
printf("%d ", n);
n = 5;
printf("%d", n);`],
  3:['1','让第二项先是字母再改成数字，观察返回值。失败分支不会读取未初始化的变量。',R`int a, b;
int n = scanf("%d%d", &a, &b);
printf("%d", n);`,'12 x'],
  4:['0 1','第一次除数为 0 会短路。第二次计算 12 / 3，结果超过 2。',R`int pass(int a, int d) {
    return d != 0 && a / d > 2;
}¦printf("%d %d", pass(12, 0), pass(12, 3));`],
  5:['no','花括号显式写出原来的配对关系。将 a 改成 0 看看。',R`int a = 1, b = 0;
if (a) {
    if (b) puts("yes");
    else puts("no");
}`],
  6:['0 1','两个条件初始都为假。比较先检查条件与先执行一轮的区别。',R`int n = 0, a = 0, b = 0;
while (n > 0) ++a;
do { ++b; } while (n > 0);
printf("%d %d", a, b);`],
  7:['1 2','分成两句调用，明确计数器的更新顺序。移除 static 后记得同时提供初值。',R`int counter(void) {
    static int calls;
    return ++calls;
}¦int first = counter();
int second = counter();
printf("%d %d", first, second);`],
  8:['24 6','只执行递归中的第一次参数变换。',R`int a = 54, b = 24;
if (b != 0) printf("%d %d", b, a % b);`],
  9:['6','函数只能看到首地址和传入的长度。改变传入长度可只求前三项中的一部分。',R`int sum(const int a[], size_t n) {
    int total = 0;
    for (size_t i = 0; i < n; ++i) total += a[i];
    return total;
}¦int a[] = {1, 2, 3};
printf("%d", sum(a, sizeof a / sizeof a[0]));`],
  10:['6','按照从零开始的两层下标访问第二行的最后一列。',R`int a[2][3] = {{1, 2, 3}, {4, 5, 6}};
printf("%d", a[1][2]);`],
  11:['1 0','两个字符数组地址不同，逐字节比较仍然相等。',R`char a[] = "bay";
char b[] = "bay";
printf("%d %d", strcmp(a, b) == 0, &a[0] == &b[0]);`],
  12:['ERANGE','用超长数字测试溢出。替换为 42 后应能看到成功解析的值。',R`const char *s = "9999999999999999999999999999";
errno = 0;
long n = strtol(s, NULL, 10);
if (errno == ERANGE) puts("ERANGE");
else printf("%ld", n);`],
  13:['7','在对象存活期间读取并复制值，离开块后只使用独立副本。',R`int copy;
{
    int x = 7;
    int *p = &x;
    copy = *p;
}
printf("%d", copy);`],
  14:['10','尾后位置只作为终点，所有解引用都发生在到达终点之前。',R`int a[4] = {1, 2, 3, 4};
const int *end = a + 4;
int sum = 0;
for (const int *p = a; p != end; ++p) sum += *p;
printf("%d", sum);`],
  15:['8','别名只在释放前使用。同一分配的释放操作只发生一次。',R`int *p = malloc(sizeof *p);
if (!p) return 1;
int *q = p;
*q = 8;
printf("%d", *p);
free(p);
p = q = NULL;`],
  16:['7','这段程序专门模拟非零大小的重分配失败。原地址保持不变，仍能读取和释放。',R`static int *resize_sim(int *p) {
    (void)p;
    return NULL; /* 模拟失败 */
}¦int *p = malloc(sizeof *p);
if (!p) return 1;
*p = 7;
int *tmp = resize_sim(p);
if (tmp) p = tmp;
printf("%d", *p);
free(p);`],
  17:['5 5','两种访问表达式都读取同一个 sold 成员。',R`struct Trip { int sold; };
struct Trip t = {5};
struct Trip *p = &t;
printf("%d %d", p->sold, (*p).sold);`],
  18:['1 1','分别验证联合体能容纳两个成员。避免假设具体机器的字节数。',R`union U { int n; double d; };
printf("%d %d", sizeof(union U) >= sizeof(int),
       sizeof(union U) >= sizeof(double));`],
  19:['1 0','数字 5 的低三位为 101，掩码 3 为 011。一个位置命中，但未同时命中。',R`unsigned flags = 5u, mask = 3u;
printf("%d %d", (flags & mask) != 0, (flags & mask) == mask);`],
  20:['12','用单个源文件展示接口声明、调用和实现。拆成多文件时把原型放入公共头文件。',R`int price(int count);
int total(void) { return price(4); }
int price(int count) { return count * 3; }¦printf("%d", total());`],
  21:['AB','先写入 A，关闭后以追加模式再写 B，最后重读全部内容。',R`FILE *f = fopen("letters.txt", "w");
if (!f) return 1;
fputs("A", f);
if (fclose(f) != 0) return 1;
f = fopen("letters.txt", "a");
if (!f) return 1;
fputs("B", f);
if (fclose(f) != 0) return 1;
f = fopen("letters.txt", "r");
if (!f) return 1;
int c;
while ((c = fgetc(f)) != EOF) putchar(c);
fclose(f);`],
  22:['-1 0 1','比较整数的两个极值时也只让布尔结果相减。',R`@limits.h
int cmp_int(int x, int y) {
    return (x > y) - (x < y);
}¦printf("%d %d %d", cmp_int(INT_MIN, INT_MAX),
       cmp_int(0, 0), cmp_int(INT_MAX, INT_MIN));`],
  23:['9','动态首节点被摘除并释放，剩下的是仍存活的局部尾节点。',R`typedef struct N { int v; struct N *next; } N;
N tail = {9, NULL};
N *head = malloc(sizeof *head);
if (!head) return 1;
*head = (N){4, &tail};
N **link = &head;
N *p = *link;
*link = p->next;
free(p);
printf("%d", head->v);`],
  24:['EMPTY','队首下标可以保留在数组中任意位置。计数为零时不能继续取值。',R`int head = 2, size = 0;
int a[3] = {3, 5, 7};
if (size == 0) puts("EMPTY");
else printf("%d", a[head]);`],
  25:['2 9','读到 x 时流提取失败，所以后面的 11 不参与计算。',R`int x{}, count{}, sum{};
while (std::cin >> x) {
    ++count;
    sum += x;
}
std::cout << count << ' ' << sum;`,'4 5 x 11'],
  26:['3','程序显式截断小数。去掉 static_cast 并直接用 3.5 初始化，观察窄化诊断。',R`int n{static_cast<int>(3.5)};
std::cout << n;`],
  27:['21','同一个 constexpr 函数既在编译期接受检查，也在运行时处理输入。',R`constexpr int triple(int n) { return 3 * n; }
static_assert(triple(4) == 12);¦int value{};
if (!(std::cin >> value) || value < -100 || value > 100) return 1;
std::cout << triple(value);`,'7'],
  28:['Ca','先从存活的字符串构造视图，再对视图取片段。',R`std::string s = "Cape";
std::string_view prefix = std::string_view{s}.substr(0, 2);
std::cout << prefix;`],
  29:['4','value_ 位于 public 之前。通过公开的查询接口合法读取。',R`class Counter {
    int value_{4};
public:
    int read() const { return value_; }
};¦Counter c;
std::cout << c.read();`],
  30:['copy assign','分别在初始化和赋值两种场景输出操作名称。',R`struct Item {
    Item() = default;
    Item(const Item&) { std::cout << "copy "; }
    Item& operator=(const Item&) {
        std::cout << "assign";
        return *this;
    }
};¦Item a;
Item b = a;
b = a;`],
  31:['new old','这里仅观察完成移动后的目标，以及重新赋值后的源对象。',R`std::string a = "old";
std::string b = std::move(a);
a = "new";
std::cout << a << ' ' << b;`],
  32:['0 1','用弱观察者确认最后一个共享指针释放前后，对象是否已经销毁。',R`auto a = std::make_shared<int>(3);
auto b = a;
std::weak_ptr<int> w = a;
a.reset();
std::cout << w.expired() << ' ';
b.reset();
std::cout << w.expired();`],
  33:['2 1','同一对象分别按引用和按值传入。后者发生了基类切片。',R`struct Base {
    virtual int id() const { return 1; }
    virtual ~Base() = default;
};
struct Derived : Base {
    int id() const override { return 2; }
};
int by_ref(const Base& x) { return x.id(); }
int by_value(Base x) { return x.id(); }¦Derived d;
std::cout << by_ref(d) << ' ' << by_value(d);`],
  34:['3','直接初始化可以使用显式构造函数。改成 Meter m = 3 后查看诊断。',R`struct Meter {
    int value;
    explicit Meter(int n) : value(n) {}
};¦Meter m{3};
std::cout << m.value;`],
  35:['2','显式指定 double 解除推导冲突。去掉 <double> 再编译比较。',R`template<class T>
T choose(T x, T y) { return x < y ? y : x; }¦std::cout << choose<double>(1, 2.0);`],
  36:['specific','先捕获派生类型。把抛出的异常改为 std::runtime_error 后再对照。',R`try {
    throw std::invalid_argument("input");
} catch (const std::invalid_argument&) {
    std::cout << "specific";
} catch (const std::exception&) {
    std::cout << "general";
}`],
  37:['6','发生扩容后只使用先前保存的下标，重新从容器取得有效地址。',R`std::vector<int> v{6};
std::size_t index = 0;
v.reserve(v.capacity() + 1);
const int* p = &v.at(index);
std::cout << *p;`],
  38:['0 0 1','先用 contains 查询，再用方括号访问，比较两次观察到的大小。',R`std::unordered_map<int, int> m;
std::cout << m.contains(5) << ' ' << m.size() << ' ';
m[5] = 0;
std::cout << m.size();`],
  39:['3 7','先复制首值，再移除它，下一项会成为新的队首。',R`std::queue<int> q;
q.push(3);
q.push(7);
int x = q.front();
q.pop();
std::cout << x << ' ' << q.front();`],
  40:['4 2','先读取 remove_if 后的大小，再实际删除尾部。',R`std::vector<int> v{1, 2, 3, 4};
auto last = std::remove_if(v.begin(), v.end(),
    [](int x) { return x % 2 == 0; });
std::cout << v.size() << ' ';
v.erase(last, v.end());
std::cout << v.size();`],
  41:['5','对 6 个元素的极端情况，每次只能移除一个端点。增减元素数量，比较步数。',R`std::vector<int> a{1, 2, 3, 4, 5, 6};
int l = 0, r = static_cast<int>(a.size()) - 1;
int steps = 0;
while (l < r) {
    ++steps;
    if (a[l] + a[r] < 99) ++l;
    else --r;
}
std::cout << steps;`],
  42:['0 1','访问空孩子时在数组读取之前就返回，根节点本身则计为 1。',R`int nodes(const std::vector<int>& next, int u) {
    if (u == -1) return 0;
    return 1 + nodes(next, next.at(u));
}¦std::vector<int> next{-1};
std::cout << nodes(next, -1) << ' ' << nodes(next, 0);`],
  43:['8','按“前 i 项”存储结果。处理最后一个 4 时，选择它可以接上最前面的 4。',R`std::vector<int> a{4, 7, 4};
std::vector<int> dp(a.size() + 1);
dp[1] = std::max(0, a[0]);
for (std::size_t i = 2; i <= a.size(); ++i)
    dp[i] = std::max(dp[i-1], dp[i-2] + a[i-1]);
std::cout << dp.back();`],
  44:['1 10\n2 2','两行分别输出边数和总时间。最少边数的直达航线反而更慢。',R`int direct = 10;
int first = 1, second = 1;
std::cout << 1 << ' ' << direct << '\n';
std::cout << 2 << ' ' << first + second;`],
  45:['bad ok','两个字符串都能读出整数 12，只有第一行还残留了非空白字符。',R`for (const auto* s : {"B 12x", "B 12"}) {
    std::istringstream row(s);
    std::string key;
    int n{};
    char extra{};
    if ((row >> key >> n) && !(row >> extra))
        std::cout << "ok";
    else std::cout << "bad ";
}`],
  46:['14','先用左值容器创建惰性视图，再修改仍有效的首项。读取时才做乘法。',R`std::vector<int> v{2, 4};
auto twice = v | std::views::transform([](int x) { return x * 2; });
v[0] = 7;
std::cout << *twice.begin();`],
  47:['200','两个线程通过同一把互斥锁更新普通整数。主线程在两次 join 后才读取。',R`std::mutex gate;
int total = 0;
auto add = [&] {
    for (int i = 0; i < 100; ++i) {
        std::lock_guard<std::mutex> lock(gate);
        ++total;
    }
};
std::thread a(add), b(add);
a.join();
b.join();
std::cout << total;`],
  48:['1 0 0','同一规则独立验证边界、超额和零请求，无须构造外部库存系统。',R`bool enough(int stock, int n) {
    return n > 0 && n <= stock;
}¦std::cout << enough(3, 3) << ' '
          << enough(3, 4) << ' '
          << enough(3, 0);`]
}
export function followUp(q){
  const [expected,note,template,stdin='']=(q.t==='b'?blanks:choices)[q.lesson]
  const filled=(q.code||'').replace('___',q.answer.split('∥')[0])
  const lines=filled.split('\n')
  const snippet=template.replaceAll('◇',()=>filled).replaceAll('◆',()=>lines[0]).replaceAll('◈',()=>lines.slice(1).join('\n'))
  return {snippet,expected,note,stdin}
}
