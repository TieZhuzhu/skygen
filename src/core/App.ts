import { Renderer } from './Renderer'
import { Scene } from './Scene'
import { Loop } from './Loop'
import { WeatherDirector } from '../weather/WeatherDirector'
import { CloudFactory } from '../clouds/CloudFactory'
import { OrbitControls } from '../controls/OrbitControls'
import { GUIControls } from '../controls/GUIControls'
import { PerformanceMonitor } from '../utils/PerformanceUtils'
import { generateSeed } from '../utils/MathHelp'
import { defaultParameters } from '../config/Parameters'
import type { AllParameters } from '../types'

/**
 * 主应用程序
 * 协调所有模块，管理整个应用生命周期
 */
export class App {
  private renderer: Renderer
  private scene: Scene
  private loop: Loop
  private weatherDirector: WeatherDirector
  private cloudFactory: CloudFactory
  private orbitControls: OrbitControls
  private guiControls: GUIControls
  private performanceMonitor: PerformanceMonitor
  private parameters: AllParameters

  constructor() {
    // 初始化核心组件
    this.renderer = Renderer.getInstance()
    this.scene = new Scene()
    this.loop = new Loop(this.renderer, this.scene)
    this.performanceMonitor = new PerformanceMonitor(false) // 开发时可设为true

    // 初始化参数（随机种子）
    this.parameters = JSON.parse(JSON.stringify(defaultParameters))
    this.parameters.clouds.seed = generateSeed()

    // 初始化天气系统
    this.weatherDirector = new WeatherDirector(this.scene, this.loop)

    // 初始化云系统
    this.cloudFactory = new CloudFactory(this.scene.getScene(), this.loop)

    // 初始化交互控制
    this.orbitControls = new OrbitControls(
      this.scene.getCamera(),
      this.renderer.getCanvas()
    )

    // 在渲染循环中更新OrbitControls
    this.loop.addUpdateCallback(() => {
      this.orbitControls.update()
    })

    // 初始化GUI
    this.guiControls = new GUIControls(
      this.parameters,
      (params) => this.updateParameters(params)
    )
  }

  async init(): Promise<void> {
    try {
      // 随机初始化天气
      this.randomizeWeather()

      // 初始化天气系统
      await this.weatherDirector.init(this.parameters.weather)

      // 生成初始云朵
      this.cloudFactory.generateClouds(this.parameters.clouds)

      // 启动渲染循环
      this.loop.start()

      console.log('SkyGen initialized successfully')
    } catch (error) {
      console.error('Failed to initialize SkyGen:', error)
      throw error
    }
  }

  /**
   * 随机初始化天气参数
   */
  private randomizeWeather(): void {
    const seed = this.parameters.clouds.seed
    const random = seed % 4

    // 根据种子随机选择天气类型
    const weatherTypes: Array<AllParameters['weather']['type']> = [
      'sunny',
      'cloudy',
      'rainy',
      'snowy',
      'stormy'
    ]
    this.parameters.weather.type = weatherTypes[random % weatherTypes.length]

    // 随机时间
    const times: Array<AllParameters['weather']['timeOfDay']> = [
      'dawn',
      'day',
      'dusk',
      'night'
    ]
    this.parameters.weather.timeOfDay = times[seed % times.length]

    // 随机强度
    this.parameters.weather.intensity = 0.3 + (seed % 70) / 100
  }

  /**
   * 更新参数
   */
  private updateParameters(params: Partial<AllParameters>): void {
    if (params.clouds) {
      this.parameters.clouds = { ...this.parameters.clouds, ...params.clouds }
      this.cloudFactory.generateClouds(this.parameters.clouds)
    }

    if (params.weather) {
      this.parameters.weather = { ...this.parameters.weather, ...params.weather }
      this.weatherDirector.update(this.parameters.weather)
    }

    if (params.scene) {
      this.parameters.scene = { ...this.parameters.scene, ...params.scene }
      this.scene.updateParameters(this.parameters.scene)
    }
  }

  /**
   * 销毁应用
   */
  dispose(): void {
    this.loop.stop()
    this.cloudFactory.dispose()
    this.weatherDirector.dispose()
    this.guiControls.dispose()
    this.orbitControls.dispose()
    this.scene.dispose()
    this.renderer.dispose()
    this.performanceMonitor.setEnabled(false)
  }
}

