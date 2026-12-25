import subprocess, os,json,pathlib,select,time,sys
ROOT=pathlib.Path(os.environ["QUIET_LETTER_FIXTURES"]).resolve()
ROOT.mkdir(parents=True,exist_ok=True)
BINARY=pathlib.Path(os.environ["GRIDEA_MCP"]).resolve()
class MCP:
 def __init__(self, site="mock-site"):
  home=ROOT/(site+"-home");home.mkdir(exist_ok=True)
  env={"PATH":os.environ["PATH"],"SOURCE_DIR":str(ROOT/site),"HOME":str(home),"XDG_CONFIG_HOME":str(home/'config'),"XDG_DATA_HOME":str(home/'data'),"DEPLOY_ENABLED":"false","TZ":"Asia/Singapore","LANG":"C.UTF-8"}
  self.p=subprocess.Popen([str(BINARY)],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=open(ROOT/(site+'-mcp.log'),'w'),env=env)
  self.n=0;self.req('initialize',{'protocolVersion':'2025-03-26','capabilities':{},'clientInfo':{'name':'quiet-letter-local-qa','version':'0.1'}});self.send({'jsonrpc':'2.0','method':'notifications/initialized'})
 def send(self,m):self.p.stdin.write((json.dumps(m,ensure_ascii=False)+'\n').encode());self.p.stdin.flush()
 def req(self,method,params):
  self.n+=1;i=self.n;self.send({'jsonrpc':'2.0','id':i,'method':method,'params':params});start=time.monotonic()
  while time.monotonic()-start<60:
   if not select.select([self.p.stdout],[],[],1)[0]:continue
   raw=self.p.stdout.readline()
   if not raw:raise RuntimeError('MCP exited')
   try:r=json.loads(raw)
   except ValueError:continue
   if r.get('id')==i:
    if r.get('error') or r.get('result',{}).get('isError'):raise RuntimeError(str(r)[:1800])
    return r['result']
  raise TimeoutError(method)
 def call(self,name,args={}):return self.req('tools/call',{'name':name,'arguments':args})
 def close(self):self.p.terminate();self.p.wait(timeout=5)
if __name__=='__main__':
 m=MCP()
 try:
  data=m.req('tools/list',{}); (ROOT/'tools-schema.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
  print([t['name'] for t in data['tools']])
 finally:m.close()
