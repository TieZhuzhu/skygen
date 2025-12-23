import * as THREE from 'three'
import type { CloudParameters } from '../types'
import { SimplexNoise } from '../utils/MathHelp'
import { CloudMesh } from './CloudMesh'
import type { Loop } from '../core/Loop'

/**
 * 云生成工厂
 * 负责创建和管理云系统
 */
export class CloudFactory {
  private scene: THREE.Scene
  private loop: Loop
  private cloudMesh: CloudMesh
  private currentParameters: CloudParameters
  private noise: SimplexNoise

  constructor(scene: THREE.Scene, loop: Loop) {
    this.scene = scene
    this.loop = loop
    this.cloudMesh = new CloudMesh(scene)
    this.currentParameters = {
      count: 5000,
      dispersion: 200,
      color: 0xffffff,
      opacity: 0.8,
      seed: 0,
      density: 0.5,
      size: 1.0,
      windSpeed: 0.5,
      windDirection: [1, 0, 0]
    }
    this.noise = new SimplexNoise(this.currentParameters.seed)

    // 注册更新回调
    this.loop.addUpdateCallback((delta, elapsed) => this.update(delta, elapsed))
  }

  /**
   * 生成云朵
   */
  async generateClouds(parameters: CloudParameters): Promise<void> {
    this.currentParameters = { ...parameters }

    // 如果种子改变，重新生成噪声
    if (parameters.seed !== this.currentParameters.seed) {
      this.noise = new SimplexNoise(parameters.seed)
    }

    await this.cloudMesh.generate(this.currentParameters, this.noise)
  }

  /**
   * 每帧更新（风动效果）
   */
  private update(delta: number, elapsed: number): void {
    this.cloudMesh.update(
      delta,
      this.currentParameters.windSpeed,
      this.currentParameters.windDirection
    )
  }

  /**
   * 更新参数
   */
  updateParameters(parameters: Partial<CloudParameters>): void {
    this.currentParameters = { ...this.currentParameters, ...parameters }
    this.cloudMesh.updateParameters(parameters)
  }

  dispose(): void {
    this.loop.removeUpdateCallback((delta, elapsed) => this.update(delta, elapsed))
    this.cloudMesh.dispose()
  }
}

