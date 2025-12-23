/**
 * 全局类型定义
 */

// 云参数类型
export interface CloudParameters {
  count: number
  dispersion: number
  color: number
  opacity: number
  seed: number
  density: number
  size: number
  windSpeed: number
  windDirection: [number, number, number]
}

// 天气参数类型
export interface WeatherParameters {
  type: 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'stormy'
  intensity: number
  timeOfDay: 'dawn' | 'day' | 'dusk' | 'night'
  turbidity: number
  rayleigh: number
  elevation: number
  azimuth: number
  humidity: number
  windDirection: [number, number, number]
}

// 场景参数类型
export interface SceneParameters {
  fogDensity: number
  fogColor: number
  ambientLight: number
  shadowMapSize: number
  enableShadows: boolean
}

// 完整参数类型
export interface AllParameters {
  clouds: CloudParameters
  weather: WeatherParameters
  scene: SceneParameters
}

