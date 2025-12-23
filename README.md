# SkyGen - 动态云与天气生成系统

一个基于 Three.js 和 TypeScript 的纯前端 3D 环境仿真系统，实现高度参数化的程序化生成，实时渲染逼真的体积云和动态天气系统。

## ✨ 特性

- **真实云朵渲染**：使用 InstancedMesh 实现高性能的云朵渲染，支持数千云朵实例
- **物理光照系统**：基于瑞利散射的 Sky Shader，实现真实的大气效果
- **动态天气系统**：支持晴天、多云、雨天、雪天、暴风雨等多种天气类型
- **GPU 降水效果**：使用 Shader 实现高性能的雨雪粒子系统
- **实时参数调整**：通过 Lil-GUI 实时调整所有参数，即时预览效果
- **随机初始化**：页面加载时自动生成随机的天气场景

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

访问 `http://localhost:5173`

### 生产构建

```bash
npm run build
```

构建产物在 `dist/` 目录，可直接部署到任何静态托管服务。

## 📁 项目结构

```
src/
├── core/           # 核心引擎
│   ├── App.ts      # 主程序
│   ├── Renderer.ts # 渲染器
│   ├── Scene.ts    # 场景管理
│   └── Loop.ts     # 渲染循环
├── weather/        # 天气系统
│   ├── WeatherDirector.ts  # 天气控制器
│   ├── SkyDome.ts          # 天空盒与光照
│   └── Precipitation.ts    # 降水系统
├── clouds/         # 云系统
│   ├── CloudFactory.ts    # 云生成工厂
│   └── CloudMesh.ts        # 云网格管理
├── controls/       # 交互控制
│   ├── OrbitControls.ts   # 相机控制
│   └── GUIControls.ts     # GUI参数面板
├── config/         # 配置
│   └── Parameters.ts      # 默认参数
├── utils/          # 工具函数
│   ├── MathHelp.ts         # 数学工具
│   ├── AssetLoader.ts      # 资源加载
│   └── PerformanceUtils.ts # 性能监控
└── types/          # TypeScript类型定义
    └── index.ts
```

## 🎮 使用说明

### 交互控制

- **鼠标左键拖拽**：旋转视角
- **鼠标右键拖拽**：平移视角
- **滚轮**：缩放

### 参数调整

右侧 GUI 面板可以调整：

- **云朵设置**：数量、散布范围、颜色、不透明度、密度、大小、风速
- **天气设置**：类型、时间、强度、浑浊度、瑞利散射、太阳位置
- **场景设置**：雾浓度、雾颜色、环境光、阴影

## 🛠️ 技术栈

- **Three.js** - 3D 渲染引擎
- **TypeScript** - 类型安全
- **Vite** - 构建工具
- **Lil-GUI** - 参数控制面板
- **Simplex Noise** - 自然云分布生成

## 🎨 真实感优化

- **物理光照**：基于瑞利散射的大气渲染
- **柔和阴影**：PCF 软阴影映射
- **体积雾**：指数雾实现大气透视
- **色调映射**：ACES Filmic 色调映射
- **抗锯齿**：MSAA 多重采样抗锯齿

## 📝 开发计划

- [x] 核心引擎搭建
- [x] 天气系统实现
- [x] 云系统实现
- [x] 降水系统实现
- [x] 交互控制
- [x] 参数面板
- [ ] 后处理效果（可选）
- [ ] 性能优化（可选）

## 📄 许可证

MIT
