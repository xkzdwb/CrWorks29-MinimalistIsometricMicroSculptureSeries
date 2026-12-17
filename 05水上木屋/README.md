# 水上木屋 · Water Cabin

![预览](preview/hero.png)

一句话简介：暖白纸面上的一块深蓝静水，水上架着一座极小的木屋——木平台、细柱门廊、歪烟囱、救生圈与下水的细梯，四周只有几圈极轻的涟漪。

## 直接运行

双击 `index.html` 即可（单文件、离线、无外部资源）。

## 操作

| 操作 | 效果 |
| --- | --- |
| 拖拽 | 旋转视角 |
| 滚轮 | 缩放 |
| 双击 | 回到默认等距视角 |

## 场景重点

- 厚实方形底座，顶面为整片深蓝静水，四周留白。
- 竖向木板墙、瓦楞感坡屋顶、略歪的细烟囱、窄门廊与木甲板。
- 墙边救生圈、平台边的下水细梯、四周细木桩与极细同心涟漪。
- 动效只有极慢的水纹呼吸与灯光微亮；`prefers-reduced-motion` 下自动停用。

## 文件结构

```text
index.html        交付物（单文件、离线）
src/main.js       场景源码
src/style.css     页面样式
vendor/           本地 three.js r159（MIT）
tools/build.py    构建脚本
tools/capture.py  截图与控制台验收脚本
preview/hero.png  README 预览图
```

## 构建 / 开发

```bash
python tools/build.py
python tools/capture.py preview/hero.png 1440 900 3000
```
