"""Run in the lab directory after bootstrap. No posting endpoints are contacted."""
import json, csv, subprocess as sp, pathlib, os, sys, collections, hashlib
from playwright.sync_api import sync_playwright
P=pathlib.Path
out=P("results")
out.mkdir(exist_ok=True)
cases=[]
def add(project,group,p,label,s,limit=None,expected=None):
    cases.append(dict(project=project,group=group,platform=p,label=label,text=s,limit=limit,expected=expected))
fixture=json.loads(P("refts/fixtures.json").read_text())
for i,c in enumerate(fixture["counts"]):
    add("openpost","upstream",c["platform"],f"counts[{i}]",c["text"],fixture["limits"].get(c["platform"]),c["expected"])
samples={"empty":"","ascii":"Go!","hebrew":"שלום","niqqud":"שָׁלוֹם","mixed":"Post 12 — שלום!","CJK":"東京","accent":"é","nfd":"e\u0301","flag":"🇮🇱","wave":"👋","skin":"👍🏽","family":"👨‍👩‍👧‍👦","keycap":"1️⃣","heart":"❤️","indic":"क्ष","crlf":"a\r\nb","remote":"@name@example.social","plain-domain":"example.com","reserved":"demo.invalid","link":"https://example.com/a?b=1","balanced":"(https://example.com/a_(b))!","email":"mail@example.com","multilink":"https://example.com/שלום and www.example.com","url-space":"https://example.com/a\u00a0z","trailing":"https://example.com/foo…","short-host":"https://localhost/x","BOM":"\ufeffHello","NEL":"Hi\u0085","NBSP":"\u00a0 abc ","zero-width":"\u200bhi","inside":"a\ufeffb","eol":"\n abc\r\n"}
for project in ['openpost','postiz']:
    for p in ['x','threads','tiktok','youtube','bluesky','mastodon','linkedin']:
        for k,s in samples.items():add(project,"common",p,k,s)
for p in ["youtube","tiktok"]:
    n=fixture['limits'][p]
    for key,ch in {"BOM":"\ufeff","NEL":"\u0085","space":" ","tab":"\t","NBSP":"\u00a0","line":"\u2028","ZWSP":"\u200b","ideographic":"\u3000"}.items():
        for i in [-1,0,1]:
            for side in ['start','end']:
                s='a'*(n+i)
                add("openpost","trim",p,f"{key}-{side}-{i:+}",(ch+s if side=="start" else s+ch),n)
for p,unit,n in [('bluesky','👍🏽',300),('threads','😀',125),('x','界',140),('linkedin','😀',3000),('youtube','ש',2500),('tiktok','😀',1100)]:
    for delta in [-1,0,1]:
        add("openpost","edge",p,f"repeat-{n+delta}",unit*(n+delta),fixture['limits'][p])
# Follow-up cases selected after seeing divergences on short inputs.
for p,k,target in [('x','email',16),('x','remote',20),('x','trailing',23),('mastodon','trailing',23),('bluesky','indic',1)]:
    n=fixture['limits'][p]
    add('openpost','challenge',p,k+'-at-limit','a'*(n-target-1)+' '+samples[k],n)
assert len({(c["project"],c["platform"],c["text"]) for c in cases if c["group"]!='upstream'})==len(cases)-len(fixture['counts'])
data=json.dumps(cases,ensure_ascii=False).encode()
go=json.loads(sp.check_output(['./measure'],input=data))
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=["--disable-gpu"]) as browser:
        version=browser.version
        page=browser.new_page(offline=True)
        js_space=set(page.evaluate("""() => {const out=[];for(let i=0;i<0x110000;i++){if(i>=0xd800&&i<=0xdfff)continue;if(String.fromCodePoint(i).trim()==='')out.push(i)}return out}"""))
        page.close()
        go_space=set(map(int,sp.check_output(["go","run","-buildvcs=false","./cmd/trim"],text=True).split()))
        scan={"scalars":0x110000-2048,"browser_only":sorted(js_space-go_space),"go_only":sorted(go_space-js_space),"shared":sorted(js_space & go_space)}
        (out/'whitespace.json').write_text(json.dumps(scan,indent=2)+'\n')
        if (go_space-{0x85})|{0xfeff}!=js_space:sys.exit("White space tables changed")
        def browser_run(fallback=False):
            page=browser.new_page(offline=True)
            if fallback:page.evaluate("() => { Intl.Segmenter=undefined }")
            page.add_script_tag(path="oracle.js")
            vals=page.evaluate("cases => cases.map(c=>oracle.measure(c.project,c.platform,c.text))",cases)
            page.close()
            return vals
        js=browser_run()
        fallback=browser_run(True)
assert len(js)==len(go)==len(fallback)==len(cases)
rows=[]
for i,(c,g,v,f) in enumerate(zip(cases,go,js,fallback)):
    n=c['limit']
    rows.append({**{k:a for k,a in c.items() if k!='text'},'input_sha256':hashlib.sha256(c['text'].encode()).hexdigest(),'Chromium':v,'Fallback':f,**g,'before_flip':int(n is not None and ((v>n)!=(g['Baseline']>n))),'after_flip':int(n is not None and ((v>n)!=(g['Candidate']>n)))})
def save(name,items):
    with (out/name).open('w',newline='') as fd:
        wr=csv.DictWriter(fd,fieldnames=rows[0]);wr.writeheader();wr.writerows(items)
save("observations.csv",rows)
save("exceptions.csv",[r for r in rows if len({r[k] for k in ('Chromium','Baseline','Candidate','Fallback')})>1])
def summarize(rs):
    return dict(n=len(rs),**{k+"_mismatch":sum(r[k]!=r['Chromium'] for r in rs) for k in ('Bytes','Runes','Baseline','Candidate','Fallback')},**{k:sum(r[k] for r in rs) for k in ('before_flip','after_flip')})
groups={}
for r in rows:
    key=r['project']+'/'+(r['group'] if r['project']=='openpost' else ('x-reuse' if r['platform']=='x' else 'non-x'))
    groups.setdefault(key,[]).append(r)
summary={'chromium':version,'go':sp.check_output(['go','version'],text=True).strip(),'node':sp.check_output(['node','-v'],text=True).strip(),'corpus_sha256':hashlib.sha256(data).hexdigest(),'groups':{k:summarize(rs) for k,rs in groups.items()},'upstream_expectation_failures':sum(any(r[k]!=r['expected'] for k in ('Chromium','Baseline','Fallback','Candidate')) for r in rows if r['expected']!=None)}
print(json.dumps(summary,indent=2))
(out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
if summary['upstream_expectation_failures'] or any(summary['groups'][k]['Candidate_mismatch'] for k in ('openpost/trim','postiz/non-x','openpost/edge')):sys.exit("Required regression failed")
if P("baseline/observations.csv").exists():
    if (out/'observations.csv').read_text()!=P('baseline/observations.csv').read_text():sys.exit("Result drift. Inspect diff against baseline.")
if "--strict" in sys.argv and any(r['Chromium']!=r['Candidate'] for r in rows):sys.exit("Strict candidate parity failed")
