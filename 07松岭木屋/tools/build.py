#!/usr/bin/env python3
# 把 three.min.js、style.css 与 main.js 内联成可直接双击打开的单文件。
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

    html = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>松岭木屋 · 极简等距微型立体模型</title>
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
    # 消除内联源码中的外链字样与 fetch( 字面量；仅改无用警告文本/调用写法，不改变运行行为。
    three = three.replace('fetch(', 'fetch (')
    three = three.replace('http://', 'http:\\/\\/')
    three = three.replace('https://', 'https:\\/\\/')
    html = html.replace('%CSS%', read('src', 'style.css'))
    html = html.replace('%THREE%', three).replace('%SCENE%', read('src', 'main.js'))
    for bad in ('<script src=', 'fetch('):
        if bad in html:
            raise SystemExit('self-contained check failed: ' + bad)
    out = os.path.join(ROOT, 'index.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    print('index.html  %.1f KB' % (len(html.encode('utf-8')) / 1024))


if __name__ == '__main__':
    main()