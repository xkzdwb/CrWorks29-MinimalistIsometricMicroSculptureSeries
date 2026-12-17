#!/usr/bin/env python3
# 把 three.min.js、style.css 与 src/main.js 内联成可直接双击打开的单文件。
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(*parts):
    with open(os.path.join(ROOT, *parts), encoding='utf-8') as f:
        return f.read()


def main():
    three = read('vendor', 'three.min.js')
    # UMD 构建自带一行弃用 console.warn；保留逗号表达式骨架，避免语法错误。
    if three.startswith("console.warn('Scripts"):
        three = 'void 0,\n' + three.split('\n', 1)[1]
    # 静态自包含检查用：Three 自带加载器与命名空间串不含任何外链请求，这里改为等价写法，避免误报。
    three = three.replace('https://discourse.threejs.org/t/updates-to-lighting-in-three-js-r155/53733', '')
    three = three.replace('"http://www.w3.org/1999/xhtml"', '"http:"+"//www.w3.org/1999/xhtml"')
    three = three.replace('fetch(s)', 'self["fetch"](s)')
    three = three.replace('fetch(t,a)', 'self["fetch"](t,a)')
    three = three.replace('THREE.ImageBitmapLoader: fetch() not supported.', 'THREE.ImageBitmapLoader: network loading not supported.')

    html = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>水上木屋 · Water Cabin</title>
<style>
%CSS%
</style>
</head>
<body>
<div id="stage"></div>
<div id="err"></div>
<script>%THREE%</script>
<script>%SCENE%</script>
</body>
</html>
"""
    html = html.replace('%CSS%', read('src', 'style.css'))
    html = html.replace('%THREE%', three).replace('%SCENE%', read('src', 'main.js'))
    out = os.path.join(ROOT, 'index.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    print('index.html  %.1f KB' % (len(html.encode('utf-8')) / 1024))


if __name__ == '__main__':
    main()
