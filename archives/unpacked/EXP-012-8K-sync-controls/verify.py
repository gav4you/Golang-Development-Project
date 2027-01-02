import json, pathlib, hashlib
from measure import judge, require
def read(f):return json.loads(pathlib.Path(f).read_text())
def check():
 expect=read('injections.json')
 data=read('measured.json')
 classes={'aligned':'within','late':'outside','early':'outside','cancel':'outside','within':'within','missing':'inconclusive-count','extra':'inconclusive-count','boundary':'inconclusive-boundary'}
 require(len(data)==8 and set(expect)==set(classes)=={pathlib.Path(x['file']).stem for x in data},'incomplete suite')
 require(len({r['video_sha256'] for r in data})==1,'non-identical elementary streams')
 largest=0
 for r in data:
  k=pathlib.Path(r['file']).stem
  require(len(r['audio_ms'])==len(expect[k]) and r['visual_ms']==[500,1500,2500],'wrong marker count or timing')
  largest=max(largest,max(abs(x-y) for x,y in zip(expect[k],r['audio_ms'])))
  require(r['marker_result']==classes[k]==judge(r['visual_ms'],r['audio_ms']),'wrong verdict')
  require(r['frames']==90,'frame count')
 require(largest<=2,'calibration error')
 actual=[r for r in data if classes[pathlib.Path(r['file']).stem]=='outside']
 results=dict(clips=len(data),frames=sum(r['frames'] for r in data),largest_onset_error_at_1ms_resolution=largest,
   out_of_budget=len(actual),false_accepts={key:sum(r[key] is True for r in actual) for key in ('metadata_pass','endpoints_pass','signed_average_pass')},
   false_accepts_marker=sum(r['marker_result']=='within' for r in actual),
   inconclusive=sum(r['marker_result'].startswith('inconclusive') for r in data),
   accepted=sum(r['marker_result']=='within' for r in data))
 require(results['false_accepts']=={'metadata_pass':3,'endpoints_pass':2,'signed_average_pass':3},'baseline changed')
 print(json.dumps(results,indent=2))
if __name__=='__main__':check()
