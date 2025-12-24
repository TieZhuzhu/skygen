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
      left: 0;
      z-index: 1000;
      background: rgba(0, 0, 0, 0.7);
      color: #0f0;
      font-family: monospace;
      font-size: 12px;
      padding: 8px;
      border-radius: 0 0 8px 0;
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
      
      // 显示FPS，颜色根据性能调整
      const color = this.fps >= 50 ? '#0f0' : this.fps >= 30 ? '#ff0' : '#f00'
      let html = `<div style="color: ${color}; font-weight: bold">FPS: ${this.fps}</div>`
      
      // 显示内存使用（如果可用）
      if (performance && (performance as any).memory) {
        const memory = (performance as any).memory
        const usedMB = (memory.usedJSHeapSize / 1048576).toFixed(1)
        const totalMB = (memory.jsHeapSizeLimit / 1048576).toFixed(0)
        html += `<div style="color: #0af; font-size: 10px">内存: ${usedMB}MB/${totalMB}MB</div>`
      }
      
      this.domElement.innerHTML = html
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
