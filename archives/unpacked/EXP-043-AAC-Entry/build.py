from pathlib import Path as P
import subprocess as sp,sys,json
out=P(sys.argv[1]);out.mkdir()
for name,rate,k,src in [('tone',48000,128,'aevalsrc=0.3*sin(2*PI*(340*t+47*t*t))|0.2*cos(2*PI*(421*t+22*t*t)):s=48000:d=9.009'),('noise',48000,32,'anoisesrc=color=pink:amplitude=0.7:seed=19:r=48000:d=9.009,pan=stereo|c0=c0|c1=0.7*c0'),('mix',44100,96,'aevalsrc=0.25*sin(2*PI*311*t)+0.3*lt(mod(t\\,0.125)\\,0.002)|0.25*sin(2*PI*501*t):s=44100:d=9.009')]:
 d=out/name;d.mkdir()
 cmd=['ffmpeg','-v','error','-nostdin','-f','lavfi','-i',src,'-ar',str(rate),'-ac','2','-c:a','aac','-profile:a','aac_low','-b:a',str(k)+'k','-avoid_negative_ts','disabled','-f','hls','-hls_segment_type','fmp4','-hls_time','1.001','-hls_playlist_type','vod','-hls_segment_filename','a%d.m4s','index.m3u8']
 (d/'argv.json').write_text(json.dumps(cmd))
 sp.run(cmd,cwd=d,check=True)
