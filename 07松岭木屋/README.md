# 松岭木屋 · 极简等距微型立体模型

![预览](preview/hero.png)

纸面上的微型 diorama：一座原木小屋立在苔藓坡地上，深蓝灰坡屋顶、折线石阶、低多边形针叶树与岩石围出安静的松岭一隅。

## 直接运行

双击 `index.html` 即可（单文件、离线、无外部资源）。

## 操作

| 操作 | 效果 |
| --- | --- |
| 拖拽 | 旋转视角（带阻尼） |
| 滚轮 | 缩放 |
| 双击 | 复位到默认等距视角 |

## 场景重点

- 厚实土层切面底座，侧面有土壤分层与碎石纹理，顶面是苔藓草地。
- 原木小屋：层叠原木墙、深蓝灰坡屋顶、石烟囱、门廊、小窗与木门。
- 折线石阶从坡脚蜿蜒而上，通向木屋前的门廊。
- 5 棵低多边形针叶树、5 块岩石与少量草簇，全部程序化生成。
- 暖白纸纹背景、细线轮廓与低对比柔和阴影；灯光有极轻的呼吸感，默认不自动旋转。

## 文件结构

```text
index.html          交付物（单文件、离线）
src/main.js         场景源码
src/style.css       页面样式
vendor/three.min.js 本地 three.js r159（MIT）
tools/build.py      内联构建脚本
tools/capture.py    Playwright 截图与控制台检查
preview/hero.png    预览图
```

## 构建 / 开发

```bash
python tools/build.py
python tools/capture.py preview/hero.png 1440 900 3000
```