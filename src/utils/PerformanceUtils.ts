/**
 * 性能监控工具
 * 用于开发时监控FPS和性能指标
 */
export class PerformanceMonitor {
  private enabled: boolean = false
  private frameCount: number = 0
  private lastTime: number = performance.now()
  private fps: number = 0
  private domElement: HTMLDivElement | null = null

  constructor(enabled: boolean = false) {
    this.enabled = enabled
    if (enabled) {
      this.init()
    }
  }

  private init(): void {
    this.domElement = document.createElement('div')
    this.domElement.style.cssText = `
      position: fixed;
      top: 0;
      right: 0;
      z-index: 1000;
      background: rgba(0, 0, 0, 0.7);
      color: #0f0;
      font-family: monospace;
      font-size: 12px;
      padding: 8px;
      border-radius: 0 0 0 8px;
      pointer-events: none;
    `
    document.body.appendChild(this.domElement)
    this.update()
  }

  private update(): void {
    if (!this.enabled || !this.domElement) return

    this.frameCount++
    const currentTime = performance.now()
    const delta = currentTime - this.lastTime

    if (delta >= 1000) {
      this.fps = Math.round((this.frameCount * 1000) / delta)
      this.frameCount = 0
      this.lastTime = currentTime
      this.domElement.textContent = `FPS: ${this.fps}`
    }

    requestAnimationFrame(() => this.update())
  }

  begin(): void {
    // 兼容接口
  }

  end(): void {
    // 兼容接口
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
    if (enabled && !this.domElement) {
      this.init()
    } else if (!enabled && this.domElement) {
      this.domElement.remove()
      this.domElement = null
    }
  }

  getFPS(): number {
    return this.fps
  }
}
