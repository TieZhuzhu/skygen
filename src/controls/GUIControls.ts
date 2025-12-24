import GUI from 'lil-gui'
import type { AllParameters } from '../types'

/**
 * GUI控制器
 * 使用Lil-GUI创建参数控制面板
 */
export class GUIControls {
  private gui: GUI
  private parameters: AllParameters
  private onChangeCallback: (params: Partial<AllParameters>) => void

  // GUI文件夹
  private cloudFolder: GUI | null = null
  private weatherFolder: GUI | null = null
  private sceneFolder: GUI | null = null
  private renderFolder: GUI | null = null
  private debugFolder: GUI | null = null

  constructor(
    parameters: AllParameters,
    onChange: (params: Partial<AllParameters>) => void | Promise<void>
  ) {
    this.parameters = parameters
    this.onChangeCallback = onChange
    this.gui = new GUI({ title: 'SkyGen 参数控制', width: 300 })

    this.setupRenderControls() // 渲染质量放在最前面
    this.setupCloudControls()
    this.setupWeatherControls()
    this.setupSceneControls()
    this.setupDebugControls()
    this.setupActions()
  }

  /**
   * 设置渲染精度控制
   */
  private setupRenderControls(): void {
    this.renderFolder = this.gui.addFolder('渲染精度')
    
    this.renderFolder
      .add(this.parameters.render, 'quality', ['low', 'medium', 'high', 'ultra'])
      .name('质量档位')
      .onChange((value: string) => {
        this.parameters.render.quality = value as any
        this.onChange()
      })
    
    // 添加说明文本
    const infoDiv = document.createElement('div')
    infoDiv.style.cssText = `
      padding: 10px;
      font-size: 11px;
      color: #888;
      line-height: 1.4;
      border-top: 1px solid #333;
      margin-top: 10px;
    `
    infoDiv.innerHTML = `
      <strong>档位说明：</strong><br>
      • 低精度：最流畅，适合低配电脑<br>
      • 中精度：平衡性能与画质<br>
      • 高精度：更好的光影效果<br>
      • 极高精度：极致画质，需高配<br>
      <br>
      <em>切换精度后刷新页面效果最佳</em>
    `
    
    this.renderFolder.open()
  }

  /**
   * 设置云参数控制
   */
  private setupCloudControls(): void {
    this.cloudFolder = this.gui.addFolder('云朵设置')
    this.cloudFolder
      .add(this.parameters.clouds, 'count', 50, 1000, 10)
      .name('云朵数量')
      .onChange((value: number) => {
        this.parameters.clouds.count = value
        this.onChange()
      })
    this.cloudFolder
      .add(this.parameters.clouds, 'dispersion', 50, 500, 10)
      .name('散布范围')
      .onChange(() => this.onChange())
    this.cloudFolder
      .addColor(this.parameters.clouds, 'color')
      .name('云朵颜色')
      .onChange((value: number) => {
        // 确保颜色格式正确（lil-gui 返回的是十六进制数字）
        this.parameters.clouds.color = value
        console.log('🎨 Color changed to:', '0x' + value.toString(16).padStart(6, '0'), 'decimal:', value)
        this.onChange()
      })
    this.cloudFolder
      .add(this.parameters.clouds, 'opacity', 0, 1, 0.01)
      .name('不透明度')
      .onChange(() => this.onChange())
    this.cloudFolder
      .add(this.parameters.clouds, 'density', 0, 1, 0.01)
      .name('密度')
      .onChange(() => this.onChange())
    this.cloudFolder
      .add(this.parameters.clouds, 'size', 0.1, 3, 0.1)
      .name('大小')
      .onChange((value: number) => {
        this.parameters.clouds.size = value
        console.log('📏 Size changed to:', value, '(baseSize will be:', 15 * value, ')')
        this.onChange()
      })
    this.cloudFolder
      .add(this.parameters.clouds, 'windSpeed', 0, 5, 0.1)
      .name('风速')
      .onChange(() => this.onChange())
    this.cloudFolder.open()
  }

  /**
   * 设置天气参数控制
   */
  private setupWeatherControls(): void {
    this.weatherFolder = this.gui.addFolder('天气设置')
    this.weatherFolder
      .add(this.parameters.weather, 'type', [
        'sunny',
        'cloudy',
        'rainy',
        'snowy',
        'stormy'
      ])
      .name('天气类型')
      .onChange((value: string) => {
        this.parameters.weather.type = value as any
        this.onChange()
      })
    this.weatherFolder
      .add(this.parameters.weather, 'timeOfDay', ['dawn', 'day', 'dusk', 'night'])
      .name('时间')
      .onChange((value: string) => {
        this.parameters.weather.timeOfDay = value as any
        this.onChange()
      })
    this.weatherFolder
      .add(this.parameters.weather, 'intensity', 0, 1, 0.01)
      .name('强度')
      .onChange((value: number) => {
        this.parameters.weather.intensity = value
        this.onChange()
      })
    this.weatherFolder
      .add(this.parameters.weather, 'turbidity', 0, 40, 0.1)
      .name('浑浊度')
      .onChange((value: number) => {
        this.parameters.weather.turbidity = value
        this.onChange()
      })
    this.weatherFolder
      .add(this.parameters.weather, 'rayleigh', 0, 10, 0.1)
      .name('瑞利散射')
      .onChange((value: number) => {
        this.parameters.weather.rayleigh = value
        this.onChange()
      })
    this.weatherFolder
      .add(this.parameters.weather, 'elevation', 0, 1, 0.01)
      .name('太阳高度')
      .onChange((value: number) => {
        this.parameters.weather.elevation = value
        this.onChange()
      })
    this.weatherFolder
      .add(this.parameters.weather, 'azimuth', 0, 1, 0.01)
      .name('太阳方位')
      .onChange((value: number) => {
        this.parameters.weather.azimuth = value
        this.onChange()
      })
    this.weatherFolder.open()
  }

  /**
   * 设置场景参数控制
   */
  private setupSceneControls(): void {
    this.sceneFolder = this.gui.addFolder('场景设置')
    this.sceneFolder
      .add(this.parameters.scene, 'fogDensity', 0, 0.01, 0.0001)
      .name('雾浓度')
      .onChange((value: number) => {
        this.parameters.scene.fogDensity = value
        this.onChange()
      })
    this.sceneFolder
      .addColor(this.parameters.scene, 'fogColor')
      .name('雾颜色')
      .onChange((value: number) => {
        this.parameters.scene.fogColor = value
        this.onChange()
      })
    this.sceneFolder
      .add(this.parameters.scene, 'ambientLight', 0, 1, 0.01)
      .name('环境光')
      .onChange((value: number) => {
        this.parameters.scene.ambientLight = value
        this.onChange()
      })
    this.sceneFolder
      .add(this.parameters.scene, 'enableShadows')
      .name('启用阴影')
      .onChange((value: boolean) => {
        this.parameters.scene.enableShadows = value
        this.onChange()
      })
  }

  /**
   * 设置调试控制
   */
  private setupDebugControls(): void {
    this.debugFolder = this.gui.addFolder('渲染调试')
    
    // 主开关
    this.debugFolder
      .add(this.parameters.debug, 'showBoundingBoxes')
      .name('显示物体边框')
      .onChange((value: boolean) => {
        this.parameters.debug.showBoundingBoxes = value
        this.onChange()
      })
    
    // 云朵边框颜色
    this.debugFolder
      .addColor(this.parameters.debug, 'cloudBoxColor')
      .name('云朵边框颜色')
      .onChange((value: number) => {
        this.parameters.debug.cloudBoxColor = value
        this.onChange()
      })
    
    // 地面边框颜色
    this.debugFolder
      .addColor(this.parameters.debug, 'groundBoxColor')
      .name('地面边框颜色')
      .onChange((value: number) => {
        this.parameters.debug.groundBoxColor = value
        this.onChange()
      })
    
    // 天空边框颜色
    this.debugFolder
      .addColor(this.parameters.debug, 'skyBoxColor')
      .name('天空边框颜色')
      .onChange((value: number) => {
        this.parameters.debug.skyBoxColor = value
        this.onChange()
      })
    
    // 降水边框颜色
    this.debugFolder
      .addColor(this.parameters.debug, 'precipitationBoxColor')
      .name('降水边框颜色')
      .onChange((value: number) => {
        this.parameters.debug.precipitationBoxColor = value
        this.onChange()
      })
    
    // 灯光边框颜色
    this.debugFolder
      .addColor(this.parameters.debug, 'lightBoxColor')
      .name('灯光边框颜色')
      .onChange((value: number) => {
        this.parameters.debug.lightBoxColor = value
        this.onChange()
      })
    
    // 默认关闭
    this.debugFolder.close()
  }

  /**
   * 设置操作按钮
   */
  private setupActions(): void {
    const actions = {
      随机生成: () => {
        const newSeed = Math.floor(Math.random() * 10000)
        console.log('🎲 Random seed generated:', newSeed)
        this.parameters.clouds.seed = newSeed
        // 直接触发云朵重新生成
        console.log('Triggering cloud regeneration with new seed...')
        this.onChangeCallback({
          clouds: { ...this.parameters.clouds, seed: newSeed }
        })
      },
      重置参数: async () => {
        console.log('Resetting parameters to defaults')
        // 导入默认参数
        const { defaultParameters } = await import('../config/Parameters')
        
        // 创建新的默认参数副本（包括新的随机种子）
        const defaultParams = {
          clouds: {
            ...defaultParameters.clouds,
            seed: Math.floor(Math.random() * 10000)
          },
          weather: { ...defaultParameters.weather },
          scene: { ...defaultParameters.scene },
          render: { ...defaultParameters.render }, // 包含渲染参数
          debug: { ...defaultParameters.debug }
        }
        
        // 更新GUI显示的参数
        this.parameters.clouds = { ...defaultParams.clouds }
        this.parameters.weather = { ...defaultParams.weather }
        this.parameters.scene = { ...defaultParams.scene }
        this.parameters.render = { ...defaultParams.render }
        this.parameters.debug = { ...defaultParams.debug }
        
        // 刷新 GUI 显示
        this.gui.controllers.forEach(controller => controller.updateDisplay())
        this.gui.folders.forEach(folder => {
          folder.controllers.forEach(controller => controller.updateDisplay())
        })
        
        // 触发更新（这会更新所有GUI控件的显示值）
        this.onChangeCallback(defaultParams)
      }
    }
    this.gui.add(actions, '随机生成')
    this.gui.add(actions, '重置参数')
  }

  /**
   * 参数变化回调
   */
  private onChange(): void {
    // 确保传递最新的参数值
    const params: Partial<AllParameters> = {}
    
    // 传递所有参数类别
    if (this.parameters.clouds) {
      params.clouds = { ...this.parameters.clouds }
    }
    if (this.parameters.weather) {
      params.weather = { ...this.parameters.weather }
    }
    if (this.parameters.scene) {
      params.scene = { ...this.parameters.scene }
    }
    if (this.parameters.render) {
      params.render = { ...this.parameters.render }
    }
    if (this.parameters.debug) {
      params.debug = { ...this.parameters.debug }
    }
    
    console.log('🔄 GUI onChange triggered:', params) // 调试日志
    this.onChangeCallback(params)
  }

  /**
   * 更新参数（外部调用）
   */
  updateParameters(parameters: Partial<AllParameters>): void {
    if (parameters.clouds) {
      Object.assign(this.parameters.clouds, parameters.clouds)
    }
    if (parameters.weather) {
      Object.assign(this.parameters.weather, parameters.weather)
    }
    if (parameters.scene) {
      Object.assign(this.parameters.scene, parameters.scene)
    }
    if (parameters.debug) {
      Object.assign(this.parameters.debug, parameters.debug)
    }
  }

  dispose(): void {
    this.gui.destroy()
  }
}

