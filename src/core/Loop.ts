import * as THREE from 'three'
import { Renderer } from './Renderer'
import type { Scene } from './Scene'

/**
 * 渲染循环管理
 * 统一管理requestAnimationFrame循环
 */
export class Loop {
  private renderer: Renderer
  private scene: Scene
  private camera: THREE.Camera
  private clock: THREE.Clock
  private isRunning: boolean = false
  private animationId: number | null = null
  private updateCallbacks: Array<(delta: number, elapsed: number) => void> = []

  constructor(renderer: Renderer, scene: Scene) {
    this.renderer = renderer
    this.scene = scene
    this.camera = scene.getCamera()
    this.clock = new THREE.Clock()
  }

  start(): void {
    if (this.isRunning) return
    this.isRunning = true
    this.clock.start()
    this.tick()
  }

  stop(): void {
    if (!this.isRunning) return
    this.isRunning = false
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId)
      this.animationId = null
    }
    this.clock.stop()
  }

  private tick(): void {
    if (!this.isRunning) return

    const delta = this.clock.getDelta()
    const elapsed = this.clock.getElapsedTime()

    // 执行所有更新回调
    this.updateCallbacks.forEach((callback) => {
      callback(delta, elapsed)
    })

    // 渲染场景
    this.renderer.render(this.scene.getScene(), this.camera)

    // 继续下一帧
    this.animationId = requestAnimationFrame(() => this.tick())
  }

  /**
   * 添加更新回调
   * 用于在每帧更新时执行自定义逻辑
   */
  addUpdateCallback(callback: (delta: number, elapsed: number) => void): void {
    this.updateCallbacks.push(callback)
  }

  /**
   * 移除更新回调
   */
  removeUpdateCallback(callback: (delta: number, elapsed: number) => void): void {
    const index = this.updateCallbacks.indexOf(callback)
    if (index > -1) {
      this.updateCallbacks.splice(index, 1)
    }
  }

  getElapsedTime(): number {
    return this.clock.getElapsedTime()
  }

  getDelta(): number {
    return this.clock.getDelta()
  }
}

