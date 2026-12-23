using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
namespace CodeCape {
    public class Fixture{
        public string id,lang,source;
        public string[] inputs,outputs;
    }
    public class Response{
        public Result build;
        public List<Result> runs;
    }
    class Check {
        static string Clean(string s){return s.Replace("\r\n","\n").TrimEnd();}
        static Response Run(string lang,string source,string[] inputs,CancellationToken token) {
            var json=new JavaScriptSerializer { MaxJsonLength=10000000 };
            var req=new RunRequest{lang=lang,source=source,inputs=inputs};
            return json.Deserialize<Response>(json.Serialize(Runner.Execute(req,token)));
        }
        static void Test(string lang,string source,Func<Response,bool> pass,string message){
            Response r=Run(lang,source,new[]{""},CancellationToken.None);
            if(!pass(r))throw new Exception("Runner test failure: "+message+" / "+r.build.stderr);
        }
        static void Limits(){
            Test("c","#include <stdio.h>\nint main(void){ puts(\"海岸\");return 0;}",r=>r.build.exit==0&&Clean(r.runs[0].stdout)=="海岸","UTF8");
            Test("cpp","int main(){ missing; }",r=>r.build.exit!=0&&r.build.stderr.Contains("main.cpp")&&r.runs.Count==0,"compile failure");
            Test("c","int main(void){return 12;}",r=>r.runs[0].exit==12,"error exit");
            Test("c","#include <stdio.h>\nint main(void){for(int i=0;i<50000;++i)putchar('z');return 0;}",r=>r.runs[0].issue.Contains("32,768"),"output cap");
            Test("c","int main(void){for(;;){} }",r=>r.runs[0].issue.Contains("4 "),"timeout");
            bool aborted=false;
            using(var c=new CancellationTokenSource(500)){
                try{Run("c","int main(void){for(;;){} }",new[]{""},c.Token);}catch(OperationCanceledException){aborted=true;}
            }
            if(!aborted)throw new Exception("cancel failure");
            bool refused=false;
            try{Run("other","hello",new[]{""},CancellationToken.None);}catch(Exception ex){refused=ex.Message.Contains("C17");}
            if(!refused)throw new Exception("language validation failure");
            Console.WriteLine("Runner: UTF8, diagnostics, exit code, output ceiling, timeout, cancellation, language validation passed.");
        }
        static int Main(string[] args) {
            Console.OutputEncoding=Runner.Utf8;
            var json=new JavaScriptSerializer { MaxJsonLength=10000000 };
            var fixtures=json.Deserialize<List<Fixture>>(File.ReadAllText(args[0],Runner.Utf8));
            Console.WriteLine("GCC "+Runner.Version+" / "+Runner.Bin);
            int tests=0,errors=0;
            Parallel.ForEach(fixtures,new ParallelOptions{MaxDegreeOfParallelism=2},f=>{
                try{
                    var result=Run(f.lang,f.source,f.inputs,CancellationToken.None);
                    var b=result.build;
                    if(b.exit!=0||b.issue!=""||b.stderr!="")throw new Exception("build "+b.exit+" "+b.issue+" "+b.stderr);
                    for(int j=0;j<f.inputs.Length;j++){
                        if(result.runs.Count<=j)throw new Exception("missing run "+j);
                        var r=result.runs[j];
                        if(r.issue!=""||r.exit!=0||Clean(r.stdout)!=Clean(f.outputs[j])||r.stderr!="")
                            throw new Exception("input "+f.inputs[j]+" / expected ["+f.outputs[j]+"] got ["+r.stdout+"] / exit "+r.exit+" "+r.issue+" "+r.stderr);
                        Interlocked.Increment(ref tests);
                    }
                } catch(Exception ex){Interlocked.Increment(ref errors);Console.Error.WriteLine(f.id+": "+ex.Message);}
            });
            Console.WriteLine("Programs "+fixtures.Count+" / outputs passed "+tests+" / failures "+errors);
            if(args.Contains("--limits")) Limits();
            return errors>0?1:0;
        }
    }
}
