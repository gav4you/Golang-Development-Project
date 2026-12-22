"""Local browser oracle. No remote pages or services."""
import asyncio, os, sys, json, time, threading, gzip, hashlib, platform
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.async_api import async_playwright
from importlib.metadata import version
base=Path(sys.argv[1])
out=Path(sys.argv[2])
out.mkdir()
async def trial(browser,case,mode,prefix):
    directory=base/case/mode
    report=json.loads((directory/'report.json').read_text())
    native=(directory.parent/'native.txt').read_text().splitlines()
    label=case+'-'+mode+('-repo' if prefix else '-root')
    phase='open'
    start=time.monotonic()
    def now(): return round(time.monotonic()-start,4)
    net=[];events=[];errors=[];values=[];taps=[]
    assets=report['assets']
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args): pass
        def do_GET(self):
            rel=self.path.removeprefix(prefix+'/')
            if rel.endswith('/'):rel+='index.html'
            row=dict(t=now(),phase=phase,path=self.path,file=rel)
            net.append(row)
            if rel not in assets:
                self.send_error(404);return
            body=(directory/(rel+'.gz')).read_bytes()
            decoded=gzip.decompress(body)
            row.update(gzip=len(body),decoded=len(decoded),sha256=hashlib.sha256(decoded).hexdigest())
            self.send_response(200)
            self.send_header('Content-Type','text/javascript' if rel.endswith('.js') else 'text/html')
            self.send_header('Cache-Control','no-store')
            self.send_header('Content-Encoding','gzip')
            self.send_header('Content-Length',str(len(body)))
            self.end_headers();self.wfile.write(body)
    srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=srv.serve_forever,kwargs={'poll_interval':.05},daemon=True).start()
    url='http://127.0.0.1:'+str(srv.server_port)+prefix+'/course/1/'
    ctx=await browser.new_context()
    page=await ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    cdp=await ctx.new_cdp_session(page)
    await cdp.send('Network.enable')
    def handler(name):
        def capture(e):
            row=dict(t=now(),phase=phase,event=name,id=e.get('requestId'))
            if 'request' in e:row.update(url=e['request']['url'],initiator=e.get('initiator'))
            for k in ['encodedDataLength','errorText','timestamp']:
                if k in e:row[k]=e[k]
            events.append(row)
        return capture
    for name in ['requestWillBeSent','loadingFinished','loadingFailed']:
        cdp.on('Network.'+name,handler(name))
    await page.add_init_script("""Object.defineProperty(globalThis,'WebAssembly',{value:undefined,configurable:false});window.times=[];document.addEventListener('click',e=>{
    const start=performance.now(), btn=e.target, o=document.querySelector('output');
    const m=new MutationObserver(()=>{if(!btn.disabled){ times.push(performance.now()-start);m.disconnect() }});
    m.observe(o,{childList:true})},true)""")
    assert (await page.goto(url)).status==200
    assert await page.evaluate("typeof WebAssembly==='undefined'")
    values.append(await page.locator('output').text_content())
    enabled=await page.locator('button').is_enabled()
    phase='idle';idle_start=now()
    await asyncio.sleep(30.1)
    idle=now()-idle_start
    if enabled:
        for i in (1,2):
            phase='tap'+str(i)
            await page.locator('button').click(timeout=10000)
            await page.wait_for_function('n=>times.length===n',arg=i,timeout=10000)
            values.append(await page.locator('output').text_content())
        taps=await page.evaluate('times')
    resources=await page.evaluate("performance.getEntries().filter(x=>['navigation','resource'].includes(x.entryType)).map(x=>x.toJSON())")
    await ctx.close();srv.shutdown();srv.server_close()
    ok=enabled and native==values and not errors
    expected=mode!='dfs' and (case=='order' or mode!='unsafe')
    wanted=[('open','course/1/index.html'),('open','course.js')]
    wanted.extend(('open',k) for k in assets if k.startswith('pkg-'))
    if report['split'] and enabled:wanted.append(('tap1','action.js'))
    checks=dict(parityAsExpected=ok==expected,partition=report['split']==(mode=='unsafe' or (mode=='auto' and case=='order')),
        idle=idle>=30,requests=sorted((r['phase'],r['file']) for r in net)==sorted(wanted),
        integrity=all(r['file'] in assets and all(r.get(k)==assets[r['file']][k] for k in ['gzip','decoded','sha256']) for r in net),
        browserRequests=sorted(e['url'] for e in events if e['event']=='requestWillBeSent')==sorted(url.split('/course/1/')[0]+'/'+file.removesuffix('index.html') for _,file in wanted), clean=enabled and len(values)==3 and not errors, dispatch=all(('|play|'+('M' if mode=='dfs' and case=='order' else 'P' if not expected else 'Z'))*i+' [000:' in values[i] for i in (1,2)),
        opening=expected or values[0]!=native[0])
    summary=dict(label=label,parity=ok,checks=checks,errors=errors,tapMs=taps,body={p:sum(r.get('gzip',0) for r in net if r['phase']==p) for p in ['open','idle','tap1','tap2']})
    record=dict(**summary,native=native,values=values,idleSeconds=idle,network=net,cdp=events,timing=resources)
    (out/(label+'.json')).write_text(json.dumps(record,indent=2))
    print(label,ok,summary['body'],errors,[k for k,v in checks.items() if not v],flush=True)
    return summary
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ['CHROME'],args=['--disable-gpu','--js-flags=--no-expose-wasm'])
        env=dict(browser=b.version,playwright=version('playwright'),python=platform.python_version(),os=platform.platform())
        print(env,flush=True)
        rows=await asyncio.gather(*(trial(b,c,m,r) for c in ['order','override'] for m in ['auto','bundle','packages','dfs','unsafe'] for r in ['','/repo']))
        await b.close()
        (out/'summary.json').write_text(json.dumps(dict(env=env,rows=rows),indent=2))
        assert all(all(r['checks'].values()) for r in rows)
asyncio.run(main())
