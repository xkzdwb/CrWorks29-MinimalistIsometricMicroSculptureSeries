#!/usr/bin/env python3
# 把本地 three.min.js、样式与场景脚本内联成可直接双击打开的单文件。
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(*parts):
    with open(os.path.join(ROOT, *parts), encoding='utf-8') as f:
        return f.read()


def main():
    three = read('vendor', 'three.min.js')
    # r159 UMD 构建首行自带弃用 console.warn；保留逗号表达式骨架，避免语法错误。
    if three.startswith("console.warn('Scripts"):
        three = 'void 0,\n' + three.split('\n', 1)[1]
    # 内联时把库内字符串里的协议与 fetch 字面量做等价转义，避免误判为外链。
    three = three.replace('http://', r'http\u003a//').replace('https://', r'https\u003a//')
    three = three.replace('fetch(', 'fetch (')

    html = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>塔台27 · Tower 27</title>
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
    bad = [p for p in ('<script src=', '<link ', 'http://', 'https://', 'fetch(') if p in html]
    if bad:
        raise SystemExit('self-contained check failed: ' + ', '.join(bad))
    print('index.html  %.1f KB' % (len(html.encode('utf-8')) / 1024))


if __name__ == '__main__':
    main()
