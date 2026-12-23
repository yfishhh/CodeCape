using System;
using System.IO;
using System.Drawing;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("CodeCape")]
[assembly: AssemblyProduct("CodeCape")]
[assembly: AssemblyDescription("CodeCape · C / C++ 学习港")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

namespace CodeCape {
    public sealed partial class Window : Form {
        const string Home="https://codecape.example/";
        readonly WebView2 browser = new WebView2();
        readonly JavaScriptSerializer json = new JavaScriptSerializer{MaxJsonLength=32000000};
        CoreWebView2 web;
        CancellationTokenSource active;
        string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"CodeCape","WebView2");
        [STAThread]
        public static void Main(){
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            bool first;
#if SMOKE
            string singleton=@"Local\CodeCape.UI.RunTest";
#else
            string singleton=@"Local\CodeCape.UI.Desktop.1";
#endif
            using(var mutex=new Mutex(true,singleton,out first)){
                if(!first) {MessageBox.Show("CodeCape 已在运行，请切换到已打开的窗口。","CodeCape");return;}
                Application.Run(new Window());
            }
        }
        public Window(){
            Text = "CodeCape  ·  C / C++ 学习港";
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            BackColor=Color.FromArgb(244,248,248);
            StartPosition=FormStartPosition.CenterScreen;
            Rectangle area=Screen.PrimaryScreen.WorkingArea;
            float scale;
            using(var g=CreateGraphics())scale=g.DpiX/96f;
            Size=new Size(Math.Min((int)(1460*scale),area.Width-24),Math.Min((int)(960*scale),area.Height-24));
            MinimumSize=new Size(Math.Min(800,area.Width),Math.Min(600,area.Height));
            if(area.Width/scale<=1510||area.Height/scale<820)WindowState=FormWindowState.Maximized;
            browser.Dock=DockStyle.Fill;
            browser.DefaultBackgroundColor=BackColor;
            Controls.Add(browser);
            Shown+=async delegate{await Start();};
            FormClosing+=delegate{if(active!=null)active.Cancel();};
        }
        static bool Local(string uri) {return uri==Home || (uri!=null && uri.StartsWith(Home+"#",StringComparison.Ordinal));}
        async Task Start(){
            try{
#if SMOKE
                profile=Path.GetFullPath("smoke-profile");
                WindowState=FormWindowState.Normal;
                Size=new Size(Math.Min(2500,Screen.PrimaryScreen.WorkingArea.Width),Math.Min(1580,Screen.PrimaryScreen.WorkingArea.Height));
#endif
                var env=await CoreWebView2Environment.CreateAsync(null,profile);
                await browser.EnsureCoreWebView2Async(env);
                web=browser.CoreWebView2;
                web.Settings.AreDevToolsEnabled=false;
                web.Settings.IsStatusBarEnabled=false;
                web.Settings.AreHostObjectsAllowed=false;
                web.Settings.IsWebMessageEnabled=true;
                web.Settings.IsZoomControlEnabled=true;
                web.Settings.IsPasswordAutosaveEnabled=false;
                web.Settings.IsGeneralAutofillEnabled=false;
                web.Settings.IsBuiltInErrorPageEnabled=false;
                web.NavigationStarting+=(o,e)=>{e.Cancel=!Local(e.Uri);};
                web.NewWindowRequested+=(o,e)=>{e.Handled=true;};
                web.PermissionRequested+=(o,e)=>{e.State=CoreWebView2PermissionState.Deny;};
                web.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
                web.WebResourceRequested+=(o,e)=>{
                    if (Local(e.Request.Uri)&&e.Request.Method=="GET") {
                        var data=Assembly.GetExecutingAssembly().GetManifestResourceStream("index.html");
                        e.Response=env.CreateWebResourceResponse(data,200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff");
                    }else if(e.Request.Uri.StartsWith("https:")||e.Request.Uri.StartsWith("http:")){
                        e.Response=env.CreateWebResourceResponse(null,404,"Not Found","");
                    }
                };
                web.WebMessageReceived+=OnMessage;
                web.DownloadStarting+=(o,e)=>{e.Cancel=true;};
                web.Navigate(Home);
                browser.Focus();
#if SMOKE
                await Smoke();
#endif
            }catch(Exception ex){
#if SMOKE
                File.WriteAllText("smoke-error.txt",ex.ToString());Environment.ExitCode=1;
#else
                MessageBox.Show("启动失败。请确认已安装 Microsoft Edge WebView2 运行时，并将软件完整解压到可读目录。\n\n"+ex.Message,"CodeCape",MessageBoxButtons.OK,MessageBoxIcon.Error);
#endif
                Close();
            }
        }
        void Export(RunRequest r){
            if(IsDisposed||Disposing||!Local(web.Source))return;
            try {
                if(!Regex.IsMatch(r.name??"",@"\A(?:main\.(?:cpp|c)|CodeCape-(?:(?:original|notes)-)?[0-9]{4}-[0-9]{2}-[0-9]{2}\.(?:md|json))\z")||
                        r.source==null||r.source.Length>12000000)
                    throw new InvalidDataException("导出的文件名或内容不符合要求。");
                string ext=Path.GetExtension(r.name);
                string destination;
#if SMOKE
                destination=Path.Combine(profile,"export-"+smokeRun+ext);
#else
                using(var dialog=new SaveFileDialog()){
                    dialog.FileName=r.name;
                    dialog.RestoreDirectory=true;
                    dialog.AddExtension=true;
                    dialog.DefaultExt=ext.Substring(1);
                    dialog.Filter=ext==".md"?"Markdown 笔记|*.md":ext==".cpp"?"C++ 源文件|*.cpp":ext==".c"?"C 源文件|*.c":"JSON 进度文件|*.json";
                    if(dialog.ShowDialog(this)!=DialogResult.OK){Reply(r.id,false,null);return;}
                    destination=dialog.FileName;
                    if(!ext.Equals(Path.GetExtension(destination),StringComparison.OrdinalIgnoreCase))
                        throw new InvalidDataException("请保留文件扩展名 "+ext+"。");
                }
#endif
                File.WriteAllText(destination,r.source,Runner.Utf8);
                Reply(r.id,true,null);
            }catch(Exception ex){Reply(r.id,null,"无法导出文件。"+ex.Message);}
        }
        void Reply(string id, object data, string error){
            if(!IsDisposed&&!Disposing&&Local(web.Source))
                web.PostWebMessageAsJson(json.Serialize(new {id=id,data=data,error=error}));
        }
        async void OnMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e){
            if(!Local(e.Source)||!Local(web.Source))return;
            RunRequest r;
            try{
                string msg=e.WebMessageAsJson;
                if(msg.Length>json.MaxJsonLength)return;
                r=json.Deserialize<RunRequest>(msg);
                if(r==null||!Regex.IsMatch(r.id??"","^[a-zA-Z0-9-]{1,64}$"))return;
                if(r.type!="export"&&msg.Length>1500000){Reply(r.id,null,"数据量过大，请缩小输入。");return;}
            }catch{return;}
            if(r.type=="export"){BeginInvoke((Action)(()=>Export(r)));return;}
            if(r.type=="info"){Reply(r.id,new {version=Runner.Version,bin=Runner.Bin},null);return;}
            if(r.type=="stop"){if(active!=null)active.Cancel(); Reply(r.id,true,null);return;}
            if(r.type!="run")return;
            if(active!=null){Reply(r.id,null,"已有程序正在运行，请稍后再试。");return;}
            active=new CancellationTokenSource();
            var token=active.Token;
            try{
                var result=await Task.Run(()=>Runner.Execute(r,token));
                Reply(r.id,result,null);
            }catch(OperationCanceledException){Reply(r.id,null,"运行已停止。");}
            catch(Exception ex){Reply(r.id,null,"无法运行。"+ex.Message);}
            finally {active.Dispose(); active=null;}
        }
    }
}
