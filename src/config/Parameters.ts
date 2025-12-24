import type { AllParameters, WeatherParameters, RenderQuality } from '../types'
import * as THREE from 'three'

/**
 * 默认参数配置
 * 集中管理所有可调整的参数
 */
export const defaultParameters: AllParameters = {
  clouds: {
    count: 200, // 大幅减少数量，避免CPU卡顿
    dispersion: 200,
    color: 0xfffff0, // 象牙白色（ivory）：比纯白稍微偏暖
    opacity: 0.95, // 几乎不透明，默认实心效果
    seed: Math.floor(Math.random() * 10000),
    density: 0.6, // 提高密度
    size: 1.0, // ✅ 与极端测试完全一致（baseSize = 15 * 1.0 = 15）
    windSpeed: 5.0, // 增加风速到 5.0，使移动更明显
    windDirection: [1, 0, 0]
  },
  weather: {
    type: 'sunny',
    intensity: 0.5,
    timeOfDay: 'day',
    turbidity: 10,
    rayleigh: 2,
    elevation: 0.5,
    azimuth: 0.25,
    humidity: 0.5,
    windDirection: [1, 0, 0]
  },
  scene: {
    fogDensity: 0.0001,
    fogColor: 0x87ceeb,
    ambientLight: 0.7, // 提高环境光，减少对阴影的依赖
    shadowMapSize: 256, // 低精度默认值
    enableShadows: false // 默认关闭阴影
  },
  render: {
    quality: 'low' // 默认低精度，适配更多电脑
  },
  debug: {
    showBoundingBoxes: false, // 默认关闭
    cloudBoxColor: 0xff0000,      // 红色 - 云朵（更清晰）
    groundBoxColor: 0x00ff00,     // 绿色 - 地面
    skyBoxColor: 0xffff00,        // 黄色 - 天空
    precipitationBoxColor: 0xff00ff, // 洋红 - 降水
    lightBoxColor: 0xff8800       // 橙色 - 灯光
  }
}

/**
 * 渲染质量配置
 * 根据不同档位返回对应的渲染设置
 */
export interface RenderQualityConfig {
  // 渲染器设置
  precision: 'lowp' | 'mediump' | 'highp'
  antialias: boolean
  logarithmicDepthBuffer: boolean
  pixelRatioMultiplier: number
  // 阴影设置
  shadowMapType: THREE.ShadowMapType
  shadowMapSize: number
  enableShadows: boolean
  // 色调映射
  toneMapping: THREE.ToneMapping
  toneMappingExposure: number
  // 云朵材质类型
  cloudMaterialType: 'basic' | 'lambert' | 'standard'
  // 环境光强度
  ambientLight: number
  // 推荐云朵数量范围
  recommendedCloudCount: { min: number; max: number }
}

export function getRenderQualityConfig(quality: RenderQuality): RenderQualityConfig {
  const configs: Record<RenderQuality, RenderQualityConfig> = {
    low: {
      precision: 'lowp',
      antialias: false,
      logarithmicDepthBuffer: false,
      pixelRatioMultiplier: 0.75, // 降低分辨率
      shadowMapType: THREE.BasicShadowMap,
      shadowMapSize: 256,
      enableShadows: false,
      toneMapping: THREE.NoToneMapping,
      toneMappingExposure: 1.0,
      cloudMaterialType: 'basic',
      ambientLight: 0.8, // 更高的环境光，补偿无阴影
      recommendedCloudCount: { min: 50, max: 300 }
    },
    medium: {
      precision: 'mediump',
      antialias: true,
      logarithmicDepthBuffer: false,
      pixelRatioMultiplier: 1.0,
      shadowMapType: THREE.BasicShadowMap,
      shadowMapSize: 512,
      enableShadows: true,
      toneMapping: THREE.LinearToneMapping,
      toneMappingExposure: 1.0,
      cloudMaterialType: 'lambert',
      ambientLight: 0.6,
      recommendedCloudCount: { min: 100, max: 500 }
    },
    high: {
      precision: 'highp',
      antialias: true,
      logarithmicDepthBuffer: true,
      pixelRatioMultiplier: 1.0,
      shadowMapType: THREE.PCFShadowMap,
      shadowMapSize: 1024,
      enableShadows: true,
      toneMapping: THREE.ACESFilmicToneMapping,
      toneMappingExposure: 1.0,
      cloudMaterialType: 'standard',
      ambientLight: 0.5,
      recommendedCloudCount: { min: 200, max: 800 }
    },
    ultra: {
      precision: 'highp',
      antialias: true,
      logarithmicDepthBuffer: true,
      pixelRatioMultiplier: 1.0,
      shadowMapType: THREE.PCFSoftShadowMap,
      shadowMapSize: 2048,
      enableShadows: true,
      toneMapping: THREE.ACESFilmicToneMapping,
      toneMappingExposure: 1.2,
      cloudMaterialType: 'standard',
      ambientLight: 0.4,
      recommendedCloudCount: { min: 300, max: 1000 }
    }
  }
  return configs[quality]
}

/**
 * 根据天气类型获取预设参数
 */
export function getWeatherPreset(type: WeatherParameters['type']): Partial<WeatherParameters> {
  const presets: Record<WeatherParameters['type'], Partial<WeatherParameters>> = {
    sunny: {
      turbidity: 2,
      rayleigh: 0.5,
      intensity: 0.2,
      humidity: 0.3
    },
    cloudy: {
      turbidity: 10,
      rayleigh: 2,
      intensity: 0.6,
      humidity: 0.7
    },
    rainy: {
      turbidity: 20,
      rayleigh: 3,
      intensity: 0.8,
      humidity: 0.9
    },
    snowy: {
      turbidity: 15,
      rayleigh: 2.5,
      intensity: 0.7,
      humidity: 0.8
    },
    stormy: {
      turbidity: 30,
      rayleigh: 4,
      intensity: 1.0,
      humidity: 0.95
    }
  }
  return presets[type]
}

