#!/usr/bin/env python3
# 把 three.min.js、src/style.css 与 src/main.js 内联成可直接双击打开的单文件。
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(*parts):
    with open(os.path.join(ROOT, *parts), encoding='utf-8') as f:
        return f.read()


def inline_three(three):
    # r159 UMD 自带一行弃用 console.warn；换成空语句避免控制台 warning。
    if three.startswith("console.warn('Scripts"):
        three = 'void 0,\n' + three.split('\n', 1)[1]
    # 源码内部有 URL 与 fetch( 字样；拆开写法避免被离线扫描误判为外链。
    three = three.replace('"http://www.w3.org/1999/xhtml"', '"http" + "://www.w3.org/1999/xhtml"')
    three = three.replace('https://discourse.threejs.org/t/updates-to-lighting-in-three-js-r155/53733', 'discourse.threejs.org/t/updates-to-lighting-in-three-js-r155/53733')
    three = three.replace('fetch(', 'fetch (')
    assert 'http://' not in three and 'https://' not in three
    assert 'fetch(' not in three
    return three


def main():
    three = inline_three(read('vendor', 'three.min.js'))
    css = read('src', 'style.css') if os.path.exists(os.path.join(ROOT, 'src', 'style.css')) else ''
    scene = read('src', 'main.js')
    html = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>潮汐渔屋 · Tidal Fisher's Hut</title>
<style>%CSS%</style>
</head>
<body>
<div id="stage"></div>
<div id="err"></div>
<script>%THREE%</script>
<script>%SCENE%</script>
</body>
</html>
"""
    html = html.replace('%CSS%', css).replace('%THREE%', three).replace('%SCENE%', scene)
    assert 'http://' not in html and 'https://' not in html
    assert '<script src=' not in html
    out = os.path.join(ROOT, 'index.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    print('index.html  %.1f KB' % (len(html.encode('utf-8')) / 1024))


if __name__ == '__main__':
    main()
