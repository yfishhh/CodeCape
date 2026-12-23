using System;
using System.IO;
using System.Text;
using System.Linq;
using System.Collections.Generic;
using System.Diagnostics;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Runtime.InteropServices;

namespace CodeCape {
    public sealed class RunRequest {
        public string id { get; set; }
        public string type { get; set; }
        public string name { get; set; }
        public string lang { get; set; }
        public string source { get; set; }
        public string[] inputs { get; set; }
    }
    public sealed class Result {
        public string stdout = "";
        public string stderr = "";
        public int exit;
        public long ms;
        public string issue = "";
    }
    // These are resource limits for the user's own code, not an isolation boundary.
    sealed class NativeJob : IDisposable {
        [DllImport("kernel32.dll", CharSet=CharSet.Unicode)] static extern IntPtr CreateJobObject(IntPtr a, string n);
        [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr j,int k,ref Limits i,int cb);
        [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr j,IntPtr p);
        [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
        [StructLayout(LayoutKind.Sequential)]
        struct Limits {
            public long processTime,jobTime;
            public uint flags;
            public UIntPtr minWs,maxWs;
            public uint maxProcesses;
            public UIntPtr affinity;
            public uint priority,schedule;
            public ulong ro,wo,oo,rt,wt,ot;
            public UIntPtr procMem,jobMem,peakProc,peakJob;
        }
        IntPtr handle;
        public NativeJob() {
            handle = CreateJobObject(IntPtr.Zero,null);
            if (handle!=IntPtr.Zero) {
                Limits i = new Limits();
                i.flags = 0x2000 | 8 | 0x200; // Close terminates the job, with process and memory caps.
                i.maxProcesses = 8; i.jobMem = (UIntPtr)(768*1024*1024);
                if(!SetInformationJobObject(handle,9,ref i,Marshal.SizeOf(i))) Dispose();
            }
        }
        public bool Attach(Process p) { return handle!=IntPtr.Zero && AssignProcessToJobObject(handle,p.Handle); }
        public void Dispose() {
            IntPtr h = Interlocked.Exchange(ref handle,IntPtr.Zero);
            if (h!=IntPtr.Zero) CloseHandle(h);
        }
    }
    public static class Runner {
        public static readonly UTF8Encoding Utf8 = new UTF8Encoding(false);
        [DllImport("kernel32.dll")] static extern uint SetErrorMode(uint mode);
        public static readonly string Bin = FindCompiler();
        public static readonly string Version = Bin==null ? "" : VersionAt(Bin);
        static Runner(){SetErrorMode(0x1 | 0x2 | 0x8000);}
        static string VersionAt(string bin) {
            try {
                var root=Path.GetFullPath(Path.Combine(bin,"..","lib","gcc"));
                var versions=Directory.GetDirectories(root,"*mingw*").SelectMany(p=>Directory.GetDirectories(p))
                    .Select(path=>Path.GetFileName(path)).Where(n=>Regex.IsMatch(n,@"^\d+(\.\d+){0,3}$"))
                    .OrderByDescending(n=>int.Parse(n.Split('.')[0]));
                return versions.FirstOrDefault()??"MinGW";
            } catch {return "MinGW";}
        }
        static string Clean(string p) {
            return Regex.Replace(p??"",@"[\u200e\u200f\u202a-\u202e\u2066-\u2069""]","").Trim();
        }
        static string FindCompiler(){
            var dirs=new List<string> {Clean(Environment.GetEnvironmentVariable("CODECAPE_BIN"))};
            var home=Clean(Environment.GetEnvironmentVariable("MINGW_HOME"));
            if(home.Length>0) dirs.Add(Path.Combine(home,"bin"));
            dirs.Add(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"toolchain","bin"));
            dirs.AddRange((Environment.GetEnvironmentVariable("PATH")??"").Split(';'));
            foreach (string drive in new[]{@"D:\",@"C:\", @"E:\"}) {
                foreach (var tail in new[]{@"Program Files\RedPanda-Cpp\mingw64\bin",@"RedPanda-Cpp\mingw64\bin",
                    @"msys64\ucrt64\bin",@"msys64\mingw64\bin",@"mingw64\bin",@"MinGW\bin"})
                    dirs.Add(Path.Combine(drive,tail));
            }
            foreach (string dir in dirs) try {
                string bin=Clean(dir);
                if (!Regex.IsMatch(bin,@"^[a-zA-Z]:[\\/]")) continue;
                bin=Path.GetFullPath(bin);
                if (!File.Exists(Path.Combine(bin,"gcc.exe")) || !File.Exists(Path.Combine(bin,"g++.exe"))) continue;
                string version=VersionAt(bin);
                int major;
                if(int.TryParse(version.Split('.')[0],out major) && major<11)continue;
                return bin;
            } catch {}
            return null;
        }
        static string Read(StreamReader reader,Action overflow) {
            char[] buf=new char[2048]; var text=new StringBuilder();
            try {
                int n;
                while ((n=reader.Read(buf,0,buf.Length))>0) {
                    text.Append(buf,0,Math.Min(n,32768-text.Length));
                    if(text.Length>=32768){ overflow(); break; }
                }
            } catch(IOException) {} catch(ObjectDisposedException) {}
            return text.ToString();
        }
        static Result Invoke(string root, bool compile, bool cpp, string input,CancellationToken cancel) {
            var result=new Result();
            var start = new ProcessStartInfo();
            start.FileName=compile?Path.Combine(Bin,cpp?"g++.exe":"gcc.exe"):Path.Combine(root,"main.exe");
            if(compile)start.Arguments=(cpp?"-std=c++20":"-std=c17")+
                " -O0 -Wall -Wextra -Wpedantic -Werror=return-type -pedantic-errors -pipe -finput-charset=UTF-8 -fexec-charset=UTF-8"+
                " -fdiagnostics-color=never -fmax-errors=5 "+(cpp?"main.cpp -o main.exe -pthread":"main.c -o main.exe -lm");
            start.WorkingDirectory=root;
            start.UseShellExecute=false; start.CreateNoWindow=true;
            start.RedirectStandardInput=start.RedirectStandardOutput=start.RedirectStandardError=true;
            start.StandardOutputEncoding=start.StandardErrorEncoding=Utf8;
            foreach(string name in new[]{"CPATH","C_INCLUDE_PATH","CPLUS_INCLUDE_PATH","GCC_EXEC_PREFIX","COMPILER_PATH","LIBRARY_PATH","DEPENDENCIES_OUTPUT"})
                start.EnvironmentVariables.Remove(name);
            start.EnvironmentVariables["PATH"]=Bin+";"+start.EnvironmentVariables["PATH"];
            start.EnvironmentVariables["LC_ALL"]="C";
            start.EnvironmentVariables["TMP"]=start.EnvironmentVariables["TEMP"]=start.EnvironmentVariables["TMPDIR"]=root;
            var timer=Stopwatch.StartNew();
            using(var job=new NativeJob())
            using(var p=Process.Start(start)) {
                bool attached=job.Attach(p);
                Action stop=delegate { try{if(!p.HasExited)p.Kill();}catch{} };
                if(!attached&&!p.HasExited){
                    stop();
                    throw new Exception("无法启用进程限制。请从资源管理器直接启动 CodeCape。");
                }
                int overflow=0;
                Action tooLong=delegate{Interlocked.Exchange(ref overflow,1);stop();};
                using(cancel.Register(stop)) {
                    var output=Task.Run(()=>Read(p.StandardOutput,tooLong));
                    var errors=Task.Run(()=>Read(p.StandardError,tooLong));
                    var writer=Task.Run(delegate{
                        try{
                            var bytes=Utf8.GetBytes(String.IsNullOrEmpty(input)?"":input.EndsWith("\n")?input:input+"\n");
                            var stdin=p.StandardInput.BaseStream;
                            stdin.Write(bytes,0,bytes.Length);
                            stdin.Close();
                        }catch(IOException){}catch(ObjectDisposedException){}catch(InvalidOperationException){}
                    });
                    if(!p.WaitForExit(compile?25000:4000)){
                        stop(); result.issue=compile?"编译超时，请稍后重试。":"运行超过 4 秒。检查循环是否会结束，或尝试缩小输入。";
                    }
                    job.Dispose();
                    p.WaitForExit(2000);
                    cancel.ThrowIfCancellationRequested();
                    if(!Task.WaitAll(new Task[]{output,errors,writer},3000))throw new Exception("读取输出超时，请检查程序。");
                    result.exit=p.HasExited?p.ExitCode:-1;
                    result.ms=timer.ElapsedMilliseconds;
                    result.stdout=output.Result; result.stderr=errors.Result;
                    if(overflow!=0)result.issue="输出超过 32,768 个字符，已停止执行。";
                    return result;
                }
            }
        }
        public static object Execute(RunRequest req,CancellationToken cancel) {
            if(Bin==null)throw new Exception("未找到 GCC 和 G++。请安装 MinGW-w64 GCC 11 或更高版本，将 CODECAPE_BIN 设为含 gcc.exe 和 g++.exe 的 bin 目录后重启。");
            if(req.lang!="c" && req.lang!="cpp")throw new Exception("只能运行 C17 或 C++20 单文件程序。");
            bool cpp=req.lang=="cpp";
            if(String.IsNullOrWhiteSpace(req.source)||req.source.Length>50000||req.inputs==null||req.inputs.Length<1||req.inputs.Length>12||req.inputs.Any(x=>x==null||x.Length>16000))
                throw new Exception("请检查源码和输入。源码最多 50,000 个字符，单次输入最多 16,000 个字符。");
            string parent=Path.GetFullPath(Path.Combine(Path.GetTempPath(),"CodeCapeRuns"));
            string dir=Path.Combine(parent,Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(dir);
            try {
                cancel.ThrowIfCancellationRequested();
                File.WriteAllText(Path.Combine(dir,cpp?"main.cpp":"main.c"),req.source,Utf8);
                Result build=Invoke(dir,true,cpp,"",cancel);
                var runs=new List<Result>();
                if(build.exit==0 && build.issue==""){
                    foreach(string input in req.inputs) {
                        cancel.ThrowIfCancellationRequested();
                        var res=Invoke(dir,false,cpp,input,cancel);
                        runs.Add(res);
                        if(res.issue!="")break;
                    }
                }
                return new { build=build, runs=runs };
            }finally{
                try {
                    var full=Path.GetFullPath(dir);
                    if(Path.GetDirectoryName(full)==parent && Regex.IsMatch(Path.GetFileName(full),"^[0-9a-f]{32}$") &&
                        (File.GetAttributes(full)&FileAttributes.ReparsePoint)==0)
                        Directory.Delete(full,true);
                } catch {}
            }
        }
    }
}
