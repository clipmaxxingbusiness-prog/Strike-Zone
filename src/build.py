# puts style.css and all scripts into one HTML file:  python3 build.py out.html
import sys,re
h=open('index.html',encoding='utf-8').read()
h=h.replace('<link rel="stylesheet" href="style.css">','<style>\n/* ===== style.css ===== */\n'+open('style.css',encoding='utf-8').read()+'</style>')
for f in re.findall(r'<script src="(\w+)\.js"></script>',h):
    js=open(f+'.js',encoding='utf-8').read(); assert '</script' not in js
    h=h.replace(f'<script src="{f}.js"></script>',f'<script>\n// ===== {f}.js =====\n{js}</script>')
assert '<script src' not in h and '<link' not in h
open(sys.argv[1],'w',encoding='utf-8').write(h)
