# 潮汐渔屋 · Tidal Fisher's Hut

![预览](preview/hero.png)

一块半沙半水的方形底座上，木板渔屋、木栈桥、小木船与浮球杆安静地停在退潮后的岸边，像放在暖白纸面上的微型建筑模型。

## 直接运行

双击 `index.html` 即可（单文件、离线、无外部资源，不需要本地服务器）。

## 操作

| 操作 | 效果 |
| --- | --- |
| 拖拽 | 旋转视角（带阻尼） |
| 滚轮 | 缩放（限制范围） |
| 双击 | 复位到默认等距视角 |

## 场景重点

- 厚实方形底座：后半为沙岸、前半为深蓝海水，岸边由低矮石砌护岸收边，侧面有轻微材质层次。
- 木板渔屋：竖向板墙、深色坡屋顶、砖砌烟囱、门与小窗，屋檐下挂着一点渔具。
- 窄木栈桥由细木桩支撑，桥面有横向板缝；旁边泊着一艘带舷外机的小木船。
- 岸上散落木箱、木桶与挂浮球的木杆，岸边有稀疏干草和几块小石头。
- 水面只有极细的涟漪线；灯光轻微呼吸、小船缓慢起伏，整体安静克制。

## 文件结构

```text
index.html          最终交付物，单文件离线
src/main.js         全部场景逻辑
src/style.css       页面样式
tools/build.py      把 three.min.js / CSS / main.js 内联成 index.html
tools/capture.py    Playwright 截图与控制台验收
vendor/three.min.js 本地 Three.js r159（MIT）
preview/hero.png    README 预览图
提示词.md            原始创作提示词
```

## 构建 / 开发

```bash
python tools/build.py
python tools/capture.py preview/hero.png 1440 900 3000
```

## 响应式与无障碍

窗口缩放时同步更新正交相机 frustum 与渲染尺寸，`pixelRatio` 不超过 2；Canvas 带 `aria-label`，并遵循 `prefers-reduced-motion`。
