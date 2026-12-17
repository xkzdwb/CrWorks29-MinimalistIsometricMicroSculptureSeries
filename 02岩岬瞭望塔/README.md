# 岩岬瞭望塔 · 极简等距微型立体模型

![预览](preview/hero.png)

一句话简介：暖白纸面上一座灰白岩岬的微型 diorama——细高的瞭望塔立在岩顶，八角玻璃灯室、细天线、环形护栏与折线石阶安静地收在方形底座里。

## 直接运行

双击 `index.html` 即可（单文件、离线、无外部资源）。

## 操作

| 操作 | 效果 |
| --- | --- |
| 拖拽 | 旋转视角（限制俯仰角） |
| 滚轮 | 缩放（限制范围） |
| 双击 | 复位默认等距视角 |

## 场景重点

- 灰白低多边形岩岬与浅灰混凝土底座，顶面为程序化粗糙岩地。
- 细高方形塔身略收分，带两道极淡石灰色环带与深灰窗缝；顶部八角玻璃灯室、细护栏与三根细天线。
- 岩顶环形金属护栏、右下折线石阶、稀疏小岩石与枯草。
- CanvasTexture 纸纹背景；细墨线轮廓、柔和阴影、ACES 色调映射；灯光只做极轻微呼吸。

## 文件结构

```text
index.html   交付物（单文件、离线）
src/         开发源码（main.js / style.css）
tools/       build.py 构建、capture.py 验收
vendor/      three.min.js（本地 r159，MIT）
preview/     README 引用的预览图
```

## 构建 / 开发

```bash
python tools/build.py
```

构建脚本会把 `vendor/three.min.js`、`src/style.css` 与 `src/main.js` 内联到根目录 `index.html`。
