import { Renderer } from './Renderer'
import { Scene } from './Scene'
import { Loop } from './Loop'
import { WeatherDirector } from '../weather/WeatherDirector'
import { CloudFactory } from '../clouds/CloudFactory'
import { OrbitControls } from '../controls/OrbitControls'
import { GUIControls } from '../controls/GUIControls'
import { PerformanceMonitor } from '../utils/PerformanceUtils'
import { DebugHelpers } from '../utils/DebugHelpers'
import { generateSeed } from '../utils/MathHelp'
import { defaultParameters, getRenderQualityConfig } from '../config/Parameters'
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
  private debugHelpers: DebugHelpers
  private parameters: AllParameters

  constructor() {
    // 初始化核心组件
    this.renderer = Renderer.getInstance()
    this.scene = new Scene()
    this.loop = new Loop(this.renderer, this.scene)
    this.performanceMonitor = new PerformanceMonitor(true) // 启用性能监控

    // 初始化参数（随机种子）
    this.parameters = JSON.parse(JSON.stringify(defaultParameters))
    this.parameters.clouds.seed = generateSeed()

    // 初始化天气系统
    this.weatherDirector = new WeatherDirector(this.scene, this.loop)

    // 初始化云系统（使用默认渲染质量）
    this.cloudFactory = new CloudFactory(
      this.scene.getScene(),
      this.loop,
      this.parameters.render.quality
    )

    // 初始化交互控制
    this.orbitControls = new OrbitControls(
      this.scene.getCamera(),
      this.renderer.getCanvas()
    )

    // 初始化调试工具
    this.debugHelpers = new DebugHelpers(this.scene.getScene())

    // 在渲染循环中更新OrbitControls和DebugHelpers
    this.loop.addUpdateCallback(() => {
      this.orbitControls.update()
      this.debugHelpers.update()
    })

    // 初始化GUI
    this.guiControls = new GUIControls(
      this.parameters,
      async (params) => await this.updateParameters(params)
    )
  }

  async init(): Promise<void> {
    try {
      console.log('Initializing SkyGen...')

      // 随机初始化天气
      this.randomizeWeather()
      console.log('Weather randomized:', this.parameters.weather.type)

      // 初始化天气系统
      await this.weatherDirector.init(this.parameters.weather)
      console.log('Weather system initialized')

      // 添加地面（用于参考）
      this.scene.addGround()
      console.log('Ground added')

      // 生成初始云朵（等待完成）
      await this.cloudFactory.generateClouds(this.parameters.clouds)
      console.log('Clouds generated:', this.parameters.clouds.count)
      
      // 输出场景信息
      console.log('Scene children count:', this.scene.getScene().children.length)
      console.log('Scene children:', this.scene.getScene().children.map(c => c.type))
      
      // 输出相机信息
      console.log('Camera position:', this.scene.getCamera().position)

      // 启动渲染循环
      this.loop.start()
      console.log('Render loop started')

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
  private async updateParameters(params: Partial<AllParameters>): Promise<void> {
    try {
      // 处理渲染质量变化（需要在其他参数之前）
      if (params.render) {
        this.parameters.render = { ...this.parameters.render, ...params.render }
        console.log('Updating render quality:', this.parameters.render.quality)
        
        // 更新渲染器质量
        this.renderer.updateQuality(this.parameters.render.quality)
        
        // 获取质量配置
        const config = getRenderQualityConfig(this.parameters.render.quality)
        
        // 更新云系统质量
        this.cloudFactory.setQuality(this.parameters.render.quality)
        
        // 同步更新场景参数（阴影、环境光）
        this.parameters.scene.enableShadows = config.enableShadows
        this.parameters.scene.shadowMapSize = config.shadowMapSize
        this.parameters.scene.ambientLight = config.ambientLight
        this.scene.updateParameters(this.parameters.scene)
        
        // 重新生成云朵以应用新的材质类型
        console.log('Regenerating clouds with new material:', config.cloudMaterialType)
        await this.cloudFactory.generateClouds(this.parameters.clouds)
        
        console.log('✅ Render quality updated successfully')
      }

      if (params.clouds) {
        // 合并参数
        this.parameters.clouds = { ...this.parameters.clouds, ...params.clouds }
        console.log('Updating clouds with params:', params.clouds)
        
        // 🔧 区分材质属性和结构属性
        // 材质属性（颜色、透明度）→ 只更新材质，不重新生成
        // 结构属性（数量、大小、分布、seed）→ 重新生成
        const materialProps = ['color', 'opacity'] as const
        const structuralProps = ['count', 'dispersion', 'density', 'size', 'seed', 'windSpeed', 'windDirection'] as const
        
        const changedProps = Object.keys(params.clouds)
        const isMaterialChange = changedProps.some(prop => materialProps.includes(prop as any))
        const isStructuralChange = changedProps.some(prop => structuralProps.includes(prop as any))
        
        if (isStructuralChange) {
          // 结构改变 → 重新生成云朵
          console.log('🔄 Structural change detected, regenerating clouds:', changedProps)
          await this.cloudFactory.generateClouds(this.parameters.clouds)
        } else if (isMaterialChange) {
          // 仅材质改变 → 更新现有云朵
          console.log('🎨 Material change detected, updating cloud material:', changedProps)
          this.cloudFactory.updateParameters(params.clouds)
        }
      }

      if (params.weather) {
        // 合并参数
        this.parameters.weather = { ...this.parameters.weather, ...params.weather }
        console.log('Updating weather with params:', this.parameters.weather)
        this.weatherDirector.update(this.parameters.weather)
      }

      if (params.scene) {
        // 合并参数
        this.parameters.scene = { ...this.parameters.scene, ...params.scene }
        console.log('Updating scene with params:', this.parameters.scene)
        this.scene.updateParameters(this.parameters.scene)
      }

      if (params.debug) {
        // 合并参数
        this.parameters.debug = { ...this.parameters.debug, ...params.debug }
        console.log('Updating debug with params:', this.parameters.debug)
        
        // 更新调试辅助工具
        this.debugHelpers.setEnabled(this.parameters.debug.showBoundingBoxes)
        
        // 更新颜色配置
        this.debugHelpers.setColor('clouds', this.parameters.debug.cloudBoxColor)
        this.debugHelpers.setColor('ground', this.parameters.debug.groundBoxColor)
        this.debugHelpers.setColor('sky', this.parameters.debug.skyBoxColor)
        this.debugHelpers.setColor('precipitation', this.parameters.debug.precipitationBoxColor)
        this.debugHelpers.setColor('lights', this.parameters.debug.lightBoxColor)
      }
    } catch (error) {
      console.error('Error updating parameters:', error)
    }
  }

  /**
   * 销毁应用
   */
  dispose(): void {
    this.loop.stop()
    this.cloudFactory.dispose()
    this.weatherDirector.dispose()
    this.debugHelpers.dispose()
    this.guiControls.dispose()
    this.orbitControls.dispose()
    this.scene.dispose()
    this.renderer.dispose()
    this.performanceMonitor.setEnabled(false)
  }
}

