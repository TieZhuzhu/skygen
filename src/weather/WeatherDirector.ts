import * as THREE from 'three'
import type { Scene } from '../core/Scene'
import type { Loop } from '../core/Loop'
import type { WeatherParameters } from '../types'
import { SkyDome } from './SkyDome'
import { Precipitation } from './Precipitation'
import { getWeatherPreset } from '../config/Parameters'

/**
 * 天气控制器
 * 外观模式：统一管理天气系统的各个组件
 */
export class WeatherDirector {
  private scene: THREE.Scene
  private loop: Loop
  private skyDome: SkyDome
  private precipitation: Precipitation
  private currentParameters: WeatherParameters

  constructor(scene: Scene, loop: Loop) {
    this.scene = scene.getScene()
    this.loop = loop
    this.skyDome = new SkyDome(this.scene)
    this.precipitation = new Precipitation(this.scene)
    this.currentParameters = {
      type: 'sunny',
      intensity: 0.5,
      timeOfDay: 'day',
      turbidity: 10,
      rayleigh: 2,
      elevation: 0.5,
      azimuth: 0.25,
      humidity: 0.5,
      windDirection: [1, 0, 0]
    }

    // 注册更新回调
    this.loop.addUpdateCallback((delta, elapsed) => this.onUpdate(delta, elapsed))
  }

  async init(parameters: WeatherParameters): Promise<void> {
    this.currentParameters = { ...parameters }
    this.updateWeather()
  }

  /**
   * 更新天气
   */
  update(parameters: Partial<WeatherParameters>): void {
    this.currentParameters = { ...this.currentParameters, ...parameters }
    this.updateWeather()
  }

  /**
   * 应用天气预设
   */
  private updateWeather(): void {
    // 获取天气预设
    const preset = getWeatherPreset(this.currentParameters.type)
    const mergedParams = { ...this.currentParameters, ...preset }

    console.log(`🌤️ Updating weather to: ${this.currentParameters.type}`, mergedParams)

    // 更新天空
    this.skyDome.update(mergedParams)

    // 更新降水
    if (this.currentParameters.type === 'rainy' || this.currentParameters.type === 'snowy') {
      console.log(`Enabling precipitation: ${this.currentParameters.type}`)
      this.precipitation.updateParameters({
        type: this.currentParameters.type,
        intensity: this.currentParameters.intensity
      })
    } else {
      console.log('Disabling precipitation')
      this.precipitation.dispose()
    }
  }

  /**
   * 每帧更新
   */
  private onUpdate(delta: number, elapsed: number): void {
    this.precipitation.update(delta, elapsed)
  }

  /**
   * 获取当前参数
   */
  getParameters(): WeatherParameters {
    return { ...this.currentParameters }
  }

  dispose(): void {
    this.loop.removeUpdateCallback((delta, elapsed) => this.onUpdate(delta, elapsed))
    this.skyDome.dispose()
    this.precipitation.dispose()
  }
}

