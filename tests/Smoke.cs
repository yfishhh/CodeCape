using System;
using System.Text;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
namespace CodeCape {
    public sealed partial class Window {
        readonly string smokeRun=Guid.NewGuid().ToString("N");
        async Task Downloaded(string extension,string token){
            string file=Path.Combine(profile,"export-"+smokeRun+extension);
            for(int i=0;i<60;i++){
                try{
                    if(File.Exists(file)&&File.ReadAllText(file,Encoding.UTF8).Contains(token))return;
                }catch(IOException){}
                await Task.Delay(100);
            }
            throw new Exception("Could not verify "+extension+" export.");
        }
        async Task WaitFor(string js){
            for(int i=0;i<180;i++){
                if (await web.ExecuteScriptAsync("Boolean("+js+")")=="true")return;
                await Task.Delay(100);
            }
            string body=await web.ExecuteScriptAsync("document.body.innerText.slice(0,2000)");
            throw new Exception(js+"\n"+body);
        }
        async Task Snap(string name) {
            await Task.Delay(350);
            using(var stream=File.Create(name+".png"))await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
        }
        const string button="(t)=>Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()===t)";
        async Task ClickText(string text) {
            string query="("+button+")('"+text+"')";
            await WaitFor(query);
            await web.ExecuteScriptAsync(query+".click()");
            await Task.Delay(140);
        }
        async Task Route(string route,string selector){
            await web.ExecuteScriptAsync("location.hash="+json.Serialize(route));
            await Task.Delay(180);
            await WaitFor("location.hash==='#"+route+"' && document.querySelector('"+selector+"')");
        }
        async Task Smoke() {
            await WaitFor("document.querySelector('.hero')");
            await web.ExecuteScriptAsync("localStorage.removeItem('codecape.learning.v1');location.hash='home';");
            web.Reload();
            await Task.Delay(600);
            await WaitFor("document.querySelector('.hero')");
            await Snap("native-home");
            await ClickText("开始学习");
            await ClickText("运行");
            await ClickText("确认运行");
            await WaitFor("document.querySelector('.console')?.innerText.includes('运行成功')");
            await WaitFor("document.querySelector('.console')?.innerText.includes('Hello, Cape!')");
            await Snap("native-lesson");
            await web.ExecuteScriptAsync("document.querySelector('.walk-head>.btn').click()");
            await WaitFor("document.querySelector('.walk-dialog[open] .lit')");
            await ClickText("下一步");
            await WaitFor("document.querySelector('.walk-detail')?.innerText.includes('第 2 / 4 步')");
            await web.ExecuteScriptAsync("document.querySelector('.walk-dialog .tool').click()");
            await web.ExecuteScriptAsync("document.querySelector('button[title=\"导出 main.c\"]').click()");
            await Downloaded(".c","Hello, Cape!");
            await Route("settings",".preferences");
            await ClickText("导出进度");
            await Downloaded(".json","\"app\": \"CodeCape\"");
            await Route("lesson/47",".cm-content");
            await WaitFor("document.querySelector('.cm-content')?.innerText.includes('thread')");
            await ClickText("运行");
            await WaitFor("document.querySelector('.console')?.innerText.includes('运行成功')");
            await WaitFor("document.querySelector('.console')?.innerText.includes('5 10')");
            await web.ExecuteScriptAsync("document.querySelector('button[title=\"导出 main.cpp\"]').click()");
            await Downloaded(".cpp","std::thread");
            await Route("code/01-04",".statement");
            await ClickText("提交测试");
            await WaitFor("document.querySelector('.toast')?.innerText.includes('TODO')");
            string a="#include <stdio.h>\nint main(void) { int x=getchar(); printf(\"Gate\\n%c\\nREADY!\\n\", x); return 0; }";
            string b="#include <iostream>\nint main(){int s,n; std::cin>>s>>n;bool ok=n>0&&n<=s;std::cout<<(ok?\"YES\":\"NO\")<<' '<<s<<' '<<(ok?s-n:s);}";
            await web.ExecuteScriptAsync("(()=>{const k='codecape.learning.v1',d=JSON.parse(localStorage.getItem(k));d.notes['1']='第一课笔记';d.drafts['01-04']="+json.Serialize(a)+";d.drafts['26-04']="+json.Serialize(b)+";d.drafts.freeCpp='int main() { missing; }';localStorage.setItem(k,JSON.stringify(d))})()");
            web.Reload();
            await Task.Delay(650);
            await WaitFor("document.querySelector('.cm-content')?.innerText.includes('x=getchar()')");
            await ClickText("提交测试");
            await ClickText("确认运行");
            await WaitFor("document.querySelector('.console')?.innerText.includes('全部通过')");
            await WaitFor("document.querySelectorAll('.case-list button.good').length===4");
            await Snap("native-judge");
            await web.ExecuteScriptAsync("document.querySelectorAll('.case-list button')[2].click()");
            await WaitFor("document.querySelector('.case-replay')?.innerText.includes('用例 3')");
            await web.ExecuteScriptAsync("document.querySelector('.case-replay').click()");
            await WaitFor("document.querySelector('.stdin')?.value==='Z'");
            await ClickText("运行");
            await WaitFor("document.querySelector('.console')?.innerText.includes('READY!')");
            await Route("play/03-01",".sandbox");
            await WaitFor("document.querySelector('.stdin')?.value==='12 x'");
            await ClickText("运行");
            await WaitFor("document.querySelector('.console')?.innerText.includes('运行成功')");
            await Route("code/26-04",".statement");
            await WaitFor("document.querySelector('.cm-content')?.innerText.includes('bool ok')");
            await ClickText("提交测试");
            await WaitFor("document.querySelector('.console')?.innerText.includes('全部通过')");
            await WaitFor("document.querySelectorAll('.case-list button.good').length===5");
            await Snap("native-cpp");
            await Route("play/cpp",".sandbox");
            await ClickText("运行");
            await WaitFor("document.querySelector('.console')?.innerText.includes('编译未通过')");
            await WaitFor("document.querySelector('.console')?.innerText.includes('main.cpp')");
            await WaitFor("document.querySelector('.error-location')");
            await web.ExecuteScriptAsync("document.querySelector('.error-location').click()");
            await WaitFor("document.activeElement.classList.contains('cm-content')");
            await Route("notes",".journal");
            await ClickText("导出全部笔记");
            await Downloaded(".md","第一课笔记");
            await Route("home",".goal-info");
            await WaitFor("document.querySelector('.goal-info b')?.innerText==='2'");
            await ClickText("C 语言");
            await WaitFor("document.querySelector('.hero')?.innerText.includes('C17')");
            File.WriteAllText("smoke-ok.txt","GCC/G++ "+Runner.Version+" OK. Desktop WebView2 startup, C example, walkthrough, C++ thread example, C/C++ source, Markdown and JSON exports, draft reload, C/C++ judging, case replay, concept demo, diagnostics and jump to source, statistics and tracks verified.",Encoding.UTF8);
            Close();
        }
    }
}
