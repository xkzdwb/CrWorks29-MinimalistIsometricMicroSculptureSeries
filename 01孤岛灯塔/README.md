# 孤岛灯塔 · 极简等距微型立体模型

![预览](preview/hero.png)

一句话简介：深蓝海面的方形模型底座上，一座岩石小岛与白色灯塔安静地立在暖白纸面中。

## 直接运行

双击 `index.html` 即可（单文件、离线、无外部资源）。

## 操作

| 操作 | 效果 |
| --- | --- |
| 拖拽 | 旋转视角 |
| 滚轮 / 双指捏合 | 缩放 |
| 双击 | 复位默认等距视角 |

## 场景重点

- 7×0.9×7 的厚实方形底座，顶面为深蓝色海面，边缘保留轻微材质层次。
- 低多边形双层岩石小岛：stone gray 岩壁与 pale sand 台地，点缀 6 块稀疏礁石。
- 白色灯塔：细长塔身、两道极淡石灰色环带、暖色微光灯室与锥形顶盖；灯塔旁有小守屋。
- 折线石阶从岸边通向灯塔底部，细护栏与墨线轮廓呼应。
- 纸纹与海面纹理均由 CanvasTexture 程序化生成；画面只保留极克制的灯光呼吸与水面漂移。

## 文件结构

```text
index.html           交付物（单文件、离线）
src/main.js          场景源码
src/style.css        页面样式
vendor/three.min.js  本地 three.js r159 UMD
tools/build.py       构建脚本
tools/capture.py     截图与控制台检查
preview/hero.png     预览图
```

## 构建 / 开发

```bash
python tools/build.py
python tools/capture.py preview/hero.png 1440 900 3000
```
