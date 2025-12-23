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

  constructor(
    parameters: AllParameters,
    onChange: (params: Partial<AllParameters>) => void
  ) {
    this.parameters = parameters
    this.onChangeCallback = onChange
    this.gui = new GUI({ title: 'SkyGen 参数控制', width: 300 })

    this.setupCloudControls()
    this.setupWeatherControls()
    this.setupSceneControls()
    this.setupActions()
  }

  /**
   * 设置云参数控制
   */
  private setupCloudControls(): void {
    this.cloudFolder = this.gui.addFolder('云朵设置')
    this.cloudFolder
      .add(this.parameters.clouds, 'count', 100, 10000, 100)
      .name('云朵数量')
      .onChange(() => this.onChange())
    this.cloudFolder
      .add(this.parameters.clouds, 'dispersion', 50, 500, 10)
      .name('散布范围')
      .onChange(() => this.onChange())
    this.cloudFolder
      .addColor(this.parameters.clouds, 'color')
      .name('云朵颜色')
      .onChange(() => this.onChange())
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
      .onChange(() => this.onChange())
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
      .onChange(() => this.onChange())
    this.weatherFolder
      .add(this.parameters.weather, 'timeOfDay', ['dawn', 'day', 'dusk', 'night'])
      .name('时间')
      .onChange(() => this.onChange())
    this.weatherFolder
      .add(this.parameters.weather, 'intensity', 0, 1, 0.01)
      .name('强度')
      .onChange(() => this.onChange())
    this.weatherFolder
      .add(this.parameters.weather, 'turbidity', 0, 40, 0.1)
      .name('浑浊度')
      .onChange(() => this.onChange())
    this.weatherFolder
      .add(this.parameters.weather, 'rayleigh', 0, 10, 0.1)
      .name('瑞利散射')
      .onChange(() => this.onChange())
    this.weatherFolder
      .add(this.parameters.weather, 'elevation', 0, 1, 0.01)
      .name('太阳高度')
      .onChange(() => this.onChange())
    this.weatherFolder
      .add(this.parameters.weather, 'azimuth', 0, 1, 0.01)
      .name('太阳方位')
      .onChange(() => this.onChange())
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
      .onChange(() => this.onChange())
    this.sceneFolder
      .addColor(this.parameters.scene, 'fogColor')
      .name('雾颜色')
      .onChange(() => this.onChange())
    this.sceneFolder
      .add(this.parameters.scene, 'ambientLight', 0, 1, 0.01)
      .name('环境光')
      .onChange(() => this.onChange())
    this.sceneFolder
      .add(this.parameters.scene, 'enableShadows')
      .name('启用阴影')
      .onChange(() => this.onChange())
  }

  /**
   * 设置操作按钮
   */
  private setupActions(): void {
    const actions = {
      随机生成: () => {
        this.parameters.clouds.seed = Math.floor(Math.random() * 10000)
        this.onChange()
      },
      重置参数: () => {
        // 可以在这里重置所有参数
        this.onChange()
      }
    }
    this.gui.add(actions, '随机生成')
    this.gui.add(actions, '重置参数')
  }

  /**
   * 参数变化回调
   */
  private onChange(): void {
    this.onChangeCallback({
      clouds: { ...this.parameters.clouds },
      weather: { ...this.parameters.weather },
      scene: { ...this.parameters.scene }
    })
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
  }

  dispose(): void {
    this.gui.destroy()
  }
}

