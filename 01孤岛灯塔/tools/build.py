#!/usr/bin/env python3
# 把 three.min.js、style.css、src/main.js 内联成可直接双击打开的单文件。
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
    three = three.replace('</script', '<\\/script')
    html = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>孤岛灯塔 · 极简等距微型立体模型</title>
<meta name="description" content="深蓝海面方形底座上的岩石小岛、白色灯塔、小守屋与折线石阶。">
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
    html = html.replace('%THREE%', three).replace('%CSS%', read('src', 'style.css')).replace('%SCENE%', read('src', 'main.js'))
    out = os.path.join(ROOT, 'index.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    print('index.html  %.1f KB' % (len(html.encode('utf-8')) / 1024))


if __name__ == '__main__':
    main()