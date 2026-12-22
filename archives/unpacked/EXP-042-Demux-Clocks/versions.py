import os,sys,platform,subprocess,ctypes as c
from gst import fn,p,version
print(platform.machine(),platform.system(),sys.version,version)
reg=fn('registry_get',p)()
for name in ['isomp4','coreelements','app']:
 plugin=fn('registry_find_plugin',p,p,c.c_char_p)(reg,name.encode())
 assert plugin
 print(name,fn('plugin_get_version',c.c_char_p,p)(plugin).decode())
for cmd in ['ffprobe','ffmpeg','node']:
 print(subprocess.check_output([cmd,'--version' if cmd=='node' else '-version']).decode().splitlines()[0])
