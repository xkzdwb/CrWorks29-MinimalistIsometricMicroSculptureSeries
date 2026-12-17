# 荒漠补给站 · 极简等距微型立体模型 03

![预览](preview/hero.png)

一座放在暖白纸面上的荒漠补给站微缩模型：沙层切面底座上，白色小屋带着细柱门廊，四腿水塔立在左后方，灰蓝色复古越野车停在右侧，干枯灌木与碎石点缀其间。

## 直接运行

双击 `index.html` 即可（单文件、离线、无外部资源）。

## 操作

| 操作 | 效果 |
| --- | --- |
| 拖拽 | 旋转视角 |
| 滚轮 | 缩放 |
| 双击 | 复位默认等距视角 |

## 场景重点

- 暖白纸面与 CanvasTexture 纸纹，主体约占画面三成，四周留出大面积负空间。
- 沙层切面底座：表层细沙、浅沙层与石层水平叠压。
- 白色板房、瓦楞坡屋顶、门廊、木椅、水桶与手写风“补给站”小招牌。
- 四腿水塔：圆柱塔身、交叉支撑、细梯与出水管。
- 灰蓝色方盒子越野车：圆灯、车窗、备胎与车顶行李架。
- 干枯灌木、木箱、路牌、碎石与淡淡车辙。

## 文件结构

```text
index.html          交付物（单文件，已内联 Three.js r159 与全部样式/脚本）
src/main.js         场景源码
src/style.css       页面样式
tools/build.py      构建脚本（内联生成 index.html）
tools/capture.py    无头浏览器截图与控制台检查
vendor/three.min.js 本地 Three.js r159（MIT）
preview/hero.png    预览图
```

## 构建 / 开发

```bash
python tools/build.py
python tools/capture.py preview/hero.png 1440 900 3000
```
