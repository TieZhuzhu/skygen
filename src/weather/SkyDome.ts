import * as THREE from 'three'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import type { WeatherParameters } from '../types'

/**
 * 天空盒与光照系统
 * 使用Three.js的Sky Shader实现物理真实的大气散射效果
 */
export class SkyDome {
  private sky: Sky
  private skyUniforms: any
  private scene: THREE.Scene
  private sun: THREE.Vector3

  constructor(scene: THREE.Scene) {
    this.scene = scene
    this.sky = new Sky()
    this.sky.scale.setScalar(5000) // 减小天空盒尺寸，从10000降到5000，提高性能
    
    // 优化Sky材质设置
    this.sky.material.side = THREE.BackSide // 只渲染内侧
    
    this.scene.add(this.sky)
    console.log('✅ Sky dome added to scene (optimized)')

    // 获取Sky的uniforms以控制参数
    this.skyUniforms = this.sky.material.uniforms
    this.sun = new THREE.Vector3()

    // 初始化默认参数
    this.updateSunPosition(0.5, 0.25)
    console.log('Sky initialized with sun position:', {
      elevation: 0.5,
      azimuth: 0.25,
      turbidity: this.skyUniforms['turbidity'].value,
      rayleigh: this.skyUniforms['rayleigh'].value
    })
  }

  /**
   * 更新太阳位置
   * @param elevation 太阳高度角 (0-1, 0=地平线, 1=天顶)
   * @param azimuth 太阳方位角 (0-1, 0=正北, 0.25=正东, 0.5=正南, 0.75=正西)
   */
  updateSunPosition(elevation: number, azimuth: number): void {
    const phi = Math.PI * (elevation - 0.5) // -90° 到 90°
    const theta = 2 * Math.PI * azimuth // 0° 到 360°

    this.sun.setFromSphericalCoords(1, phi, theta)
    this.skyUniforms['sunPosition'].value.copy(this.sun)
  }

  /**
   * 更新天气参数
   */
  update(parameters: Partial<WeatherParameters>): void {
    if (parameters.elevation !== undefined || parameters.azimuth !== undefined) {
      this.updateSunPosition(
        parameters.elevation ?? 0.5,
        parameters.azimuth ?? 0.25
      )
    }

    // 更新大气参数
    if (parameters.turbidity !== undefined) {
      this.skyUniforms['turbidity'].value = parameters.turbidity
    }

    if (parameters.rayleigh !== undefined) {
      this.skyUniforms['rayleigh'].value = parameters.rayleigh
    }

    // 根据时间调整太阳位置
    if (parameters.timeOfDay) {
      this.updateTimeOfDay(parameters.timeOfDay)
    }
  }

  /**
   * 根据时间调整太阳位置和大气参数
   */
  private updateTimeOfDay(timeOfDay: WeatherParameters['timeOfDay']): void {
    const timeConfig: Record<
      WeatherParameters['timeOfDay'],
      { elevation: number; azimuth: number; turbidity: number; rayleigh: number }
    > = {
      dawn: { elevation: 0.15, azimuth: 0.2, turbidity: 5, rayleigh: 1.5 },
      day: { elevation: 0.6, azimuth: 0.25, turbidity: 2, rayleigh: 0.5 },
      dusk: { elevation: 0.15, azimuth: 0.8, turbidity: 8, rayleigh: 2.0 },
      night: { elevation: -0.3, azimuth: 0.5, turbidity: 15, rayleigh: 0.1 }
    }

    const config = timeConfig[timeOfDay]
    this.updateSunPosition(config.elevation, config.azimuth)
    this.skyUniforms['turbidity'].value = config.turbidity
    this.skyUniforms['rayleigh'].value = config.rayleigh
  }

  /**
   * 获取太阳方向（用于光照）
   */
  getSunDirection(): THREE.Vector3 {
    return this.sun.clone().normalize()
  }

  dispose(): void {
    this.scene.remove(this.sky)
    this.sky.material.dispose()
  }
}

