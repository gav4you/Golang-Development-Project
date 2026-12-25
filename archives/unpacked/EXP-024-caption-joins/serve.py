from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
class Local(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.ts':'video/mp2t','.m3u8':'application/vnd.apple.mpegurl','.vtt':'text/vtt'}
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
ThreadingHTTPServer(('127.0.0.1',8080),Local).serve_forever()
