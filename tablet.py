"""QinYe: serve just the bundled score reader on the local IPv4 subnet."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import ipaddress, secrets, subprocess, sys, threading, webbrowser, urllib.request
import qrcode
import time, http.cookiejar
from http.cookies import SimpleCookie

PORT=18761
CONTROL='http://127.0.0.1:18761/'
IP=ipaddress.IPv4Address
NET=ipaddress.IPv4Network
PRIVATE=tuple(map(NET,('192.168.0.0/16','172.16.0.0/12','10.0.0.0/8')))

def lan(rows=None):
    # Match the default gateway to its actual connected route, ignoring
    # virtual switches, host-only routes and unrelated VPN addresses.
    if rows is None:
        rows=subprocess.check_output(['route.exe','print','-4'],creationflags=subprocess.CREATE_NO_WINDOW).decode('ascii','replace')
    routes=[line.split() for line in rows.splitlines() if len(line.split())==5]
    choices=[]
    for dest,mask,gateway,ip,metric in routes:
        if dest!='0.0.0.0' or mask!='0.0.0.0' or not metric.isdigit():continue
        for prefix,netmask,_,interface,_ in routes:
            if interface!=ip or prefix=='0.0.0.0':continue
            try:
                network=NET((prefix,netmask))
                if (any(network.subnet_of(block) for block in PRIVATE) and
                    IP(ip) in network and IP(gateway) in network and network.prefixlen<=30):
                    choices.append((int(metric),-network.prefixlen,ip,network))
            except ValueError:continue
    if not choices:raise RuntimeError('没有找到可用的局域网，请检查电脑是否连上了路由器。')
    return min(choices)[2:]

def qr(url):
    code=qrcode.QRCode(border=4)
    code.add_data(url)
    code.make(fit=True)
    m=code.get_matrix()
    path=''.join(f'M{x} {y}h1v1h-1Z' for y,r in enumerate(m) for x,v in enumerate(r) if v)
    return f'<svg width="280" viewBox="0 0 {len(m)} {len(m)}" shape-rendering="crispEdges"><path d="{path}"/></svg>'

def control_page(url,nonce,pin):
    return f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>琴页 · 局域网共享</title>
    <style>body{{font:17px/1.8 "Microsoft YaHei",sans-serif;background:#f2f3ee;text-align:center;color:#1d493f;margin:5vh auto;padding:0 4%}}
    section{{display:inline-block;padding:18px 32px;background:white;border-radius:12px;margin:10px}}
    h1{{margin:0}}p{{max-width:620px;margin:12px auto}}a{{color:#1c6455;font-weight:600;font-size:24px}}button{{color:#823324;background:#fff;border:1px solid #dbc7bb;font:inherit;padding:6px 18px;border-radius:8px;cursor:pointer}}</style>
    <h1>琴页已在局域网共享</h1><p>平板连接同一个路由器，在浏览器输入下方地址，或用相机扫码。</p>
    <section><a href="{url}" target="_blank" rel="noopener">{url}</a><br>{qr(url)}<br>配对码　<strong style="font-size:24px;letter-spacing:3px">{pin}</strong></section>
    <p>平板首次打开时输入配对码。重启共享后请重新配对。请仅在可信网络使用。局域网版不含原 PDF，笔记、收藏和私人导入文件保存在各自浏览器中。</p>
    <p>关闭本页不会停止共享。电脑重启后，请双击“启动局域网.cmd”。</p>
    <form method="post" action="/stop/{nonce}"><button>停止局域网共享</button></form></html>""".encode()

def login(message='输入电脑共享页面上的 8 位配对码。'):
    return f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>琴页 · 连接谱库</title><style>body{{margin:0;min-height:95vh;display:grid;place-items:center;background:#eff0eb;color:#263b37;font:16px/1.6 system-ui}}
    main{{max-width:340px;padding:36px;border-radius:14px;background:#fffefa;margin:14px}}h1{{font:700 30px SimSun,serif;color:#1c6455;margin:0}}
    p{{font-size:15px}}input,button{{font:inherit;width:100%;padding:12px;border:1px solid #97b1ab;border-radius:8px;box-sizing:border-box}}input{{font-size:22px;letter-spacing:5px;text-align:center}}button{{color:white;background:#1c6455;margin-top:16px;border:none;cursor:pointer}}
    </style><main><h1>琴页</h1><p>{message}</p><form action="/pair" method="post"><input name="pin" aria-label="配对码" inputmode="numeric" pattern="[0-9]{{8}}" maxlength="8" autocomplete="off" required autofocus><button>连接谱库</button></form></main><script>if(location.hash==="#in-love")document.forms[0].action+="#in-love"</script></html>""".encode()

class Server(ThreadingHTTPServer):
    allow_reuse_address=False
    def verify_request(self,request,client_address):
        request.settimeout(12)
        return IP(client_address[0]) in self.subnet

def handler(doc,host,stop=None,nonce=None,pin=None):
    session=secrets.token_urlsafe(32)
    failures={}
    lock=threading.Lock()
    class Page(BaseHTTPRequestHandler):
        def log_message(self,*args):pass
        def reply(self,content,status=200):
            self.send_response(status)
            for key,value in [('Content-Type','text/html; charset=utf-8'),('Content-Length',str(len(content))),
                              ('Cache-Control','no-store'),('Referrer-Policy','same-origin'),
                              ('X-Content-Type-Options','nosniff'),('X-Frame-Options','DENY')]:
                self.send_header(key,value)
            self.end_headers()
            if self.command!='HEAD':
                try:self.wfile.write(content)
                except (ConnectionError,TimeoutError):pass
        def do_GET(self):
            if self.headers.get('Host')!=host or self.path.split('?')[0] not in ('/','/index.html'):
                self.send_error(404)
                return
            if pin:
                cookies=SimpleCookie()
                cookies.load(self.headers.get('Cookie',''))
                if 'qin' not in cookies or not secrets.compare_digest(cookies['qin'].value.encode(),session.encode()):
                    self.reply(login())
                    return
            self.reply(doc)
        do_HEAD=do_GET
        def do_POST(self):
            if self.headers.get('Host')!=host or self.headers.get('Origin','http://'+host)!='http://'+host:
                self.send_error(403)
                return
            if pin and self.path=='/pair':
                size=self.headers.get('Content-Length','')
                if not size.isdigit() or len(size)>3 or int(size)>64:
                    self.send_error(400)
                    return
                data=self.rfile.read(int(size))
                ip=self.client_address[0]
                with lock:
                    now=time.monotonic()
                    failed=[t for t in failures.get(ip,[]) if now-t<60]
                    if len(failed)>=6:status=429
                    elif not secrets.compare_digest(data,('pin='+pin).encode()):
                        failures[ip]=failed+[now]
                        status=403
                    else:
                        failures.pop(ip,None)
                        status=303
                if status!=303:
                    self.reply(login('尝试次数过多，请稍等一分钟再试。' if status==429 else '配对码不正确，请在电脑上查看当前配对码。'),status)
                    return
                self.send_response(303)
                self.send_header('Set-Cookie','qin='+session+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000')
                self.send_header('Location','/')
                self.send_header('Cache-Control','no-store')
                self.end_headers()
                return
            if not stop or self.path!='/stop/'+nonce:
                self.send_error(404)
                return
            self.reply('<meta charset="utf-8"><p>琴页已停止局域网共享。</p>'.encode())
            stop.set()
    return Page

client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def existing():
    try:page=client.open(CONTROL,timeout=1).read(128000).decode()
    except (OSError,UnicodeError):return None
    if '<title>琴页 · 局域网共享</title>' in page and 'action="/stop/' in page:
        return page.split('action="/stop/')[1].split('"')[0]

def launch():
    test='--test' in sys.argv
    if '--address' in sys.argv:
        ip,network=lan()
        print(f'http://{ip}:{PORT}/',network)
        return
    if not test:
        active=existing()
        if '--stop' in sys.argv:
            if active:client.open(CONTROL+'stop/'+active,data=b'',timeout=3).read()
            print('共享已停止。' if active else '当前没有启动共享。')
            return
        if active:
            if '--background' not in sys.argv:webbrowser.open(CONTROL)
            return
    ip,subnet=('127.0.0.1',NET('127.0.0.0/8')) if test else lan()
    index=Path(sys.argv[0]).resolve().with_name('reader.html').read_bytes()
    if b"const original='';" not in index or b'JVBERi0' in index:
        raise RuntimeError('请使用不包含原始 PDF 的 reader.html。')
    pin=f'{secrets.randbelow(100000000):08d}'
    nonce=secrets.token_urlsafe(24)
    end=threading.Event()
    port=0 if test else PORT
    with Server((ip,port),handler(index,'')) as reader, Server(('127.0.0.1',port),handler(b'', '')) as admin:
        reader.subnet=subnet
        admin.subnet=NET('127.0.0.1/32')
        address=f'{ip}:{reader.server_port}'
        local=f'127.0.0.1:{admin.server_port}'
        url=f'http://{address}/'
        control=f'http://{local}/'
        doc=control_page(url,nonce,pin)
        reader.RequestHandlerClass=handler(index,address,pin=pin)
        admin.RequestHandlerClass=handler(doc,local,end,nonce)
        for s in (reader,admin):threading.Thread(target=s.serve_forever,daemon=True).start()
        try:
            if test:
                assert client.open(control).read()==doc
                assert client.open(url).read()==client.open(url+'index.html').read()==login()
                paired=urllib.request.build_opener(urllib.request.ProxyHandler({}),urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
                try:paired.open(url+'pair',data=b'pin=invalid')
                except urllib.request.HTTPError as e:assert e.code==403
                else:raise AssertionError('invalid PIN accepted')
                assert paired.open(url).read()==login()
                assert paired.open(url+'pair',data=('pin='+pin).encode()).read()==index
                assert paired.open(url).read()==index and client.open(url).read()==login()
                for path,data in [('sources/In_Love.pdf',None),('app.js',None),('stop/'+nonce,b''),('../tablet.pyz',None)]:
                    try:client.open(url+path,data=data)
                    except urllib.request.HTTPError as e:assert e.code==404
                    else:raise AssertionError('unexpected route')
                client.open(control+'stop/'+nonce,data=b'').read()
                assert end.wait(1)
                print('OK')
            else:
                print('平板访问',url,'本机管理',control,flush=True)
                if '--background' not in sys.argv:webbrowser.open(control)
                end.wait()
        except KeyboardInterrupt:pass
        finally:
            for s in (reader,admin):s.shutdown()
if __name__=='__main__':launch()

