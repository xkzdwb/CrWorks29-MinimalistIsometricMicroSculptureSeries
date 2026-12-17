# 塔台27 · 极简等距微型立体模型

![预览](preview/hero.png)

一句话简介：暖白纸面上放着一座空旷的混凝土停机坪，高矩形塔身托起悬挑的玻璃控制室，深蓝步道通向带“27”编号的小入口房，安静得像一件建筑模型。

## 直接运行

双击 `index.html` 即可（单文件、离线、无外部资源）。

## 操作

| 操作 | 效果 |
| --- | --- |
| 拖拽 | 旋转视角 |
| 滚轮 | 缩放 |
| 双击 | 复位默认等距视角 |

## 场景重点

- 7×0.9×7 的厚实底座上铺一块大而薄的浅灰混凝土停机坪，表面有极细的分缝线。
- 高矩形塔身、正面细长的深蓝色玻璃竖槽；塔顶悬挑控制室带整排淡蓝灰玻璃与极细环形栏杆。
- 屋顶 3 根天线与一个小卫星锅；塔底入口房有深蓝门、墙面细小“27”字样，深蓝步道旁点缀护柱与一株小植物。
- 默认镜头为 45° 方位、35° 俯角的等距视角；只保留天线指示灯的极缓慢呼吸，`autoRotate` 默认关闭。

## 文件结构

```text
index.html         交付物：单文件、离线、可直接双击
src/main.js        场景源码（几何、材质、相机、交互、动效）
src/style.css      页面样式
tools/build.py     将 three.min.js + CSS + 场景脚本内联成 index.html
tools/capture.py   Playwright 截图与控制台验收
vendor/three.min.js  本地 Three.js r159（MIT）
preview/hero.png   预览图
提示词.md          原始创作提示词
```

## 构建 / 开发

```bash
python tools/build.py
python tools/capture.py preview/hero.png 1440 900 3000
```

Three.js 使用本地 r159 UMD 构建并内联，保留 MIT license 头；所有几何体与纹理均由代码程序化生成。
