import type { AllParameters, WeatherParameters } from '../types'

/**
 * 默认参数配置
 * 集中管理所有可调整的参数
 */
export const defaultParameters: AllParameters = {
  clouds: {
    count: 5000,
    dispersion: 200,
    color: 0xffffff,
    opacity: 0.8,
    seed: Math.floor(Math.random() * 10000),
    density: 0.5,
    size: 1.0,
    windSpeed: 0.5,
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
    ambientLight: 0.4,
    shadowMapSize: 2048,
    enableShadows: true
  }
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

