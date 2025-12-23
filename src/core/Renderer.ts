import * as THREE from 'three'

/**
 * 渲染器配置
 * 单例模式，统一管理WebGL渲染器
 */
export class Renderer {
  private static instance: Renderer
  private renderer: THREE.WebGLRenderer
  private canvas: HTMLCanvasElement

  private constructor() {
    this.canvas = document.getElementById('canvas') as HTMLCanvasElement
    if (!this.canvas) {
      throw new Error('Canvas element not found')
    }

    // 创建WebGL渲染器，启用高级特性以实现真实感
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true, // 抗锯齿
      alpha: false,
      powerPreference: 'high-performance', // 高性能模式
      logarithmicDepthBuffer: true, // 对数深度缓冲，防止远处物体闪烁
      precision: 'highp' // 高精度
    })

    // 启用阴影
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap // 柔和阴影
    this.renderer.shadowMap.autoUpdate = true

    // 色调映射 - 实现更真实的色彩
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.0

    // 输出编码
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    // 设置像素比（高DPI屏幕）
    this.setPixelRatio()

    // 设置初始尺寸
    this.setSize(window.innerWidth, window.innerHeight)

    // 监听窗口大小变化
    window.addEventListener('resize', () => this.handleResize())
  }

  static getInstance(): Renderer {
    if (!Renderer.instance) {
      Renderer.instance = new Renderer()
    }
    return Renderer.instance
  }

  getRenderer(): THREE.WebGLRenderer {
    return this.renderer
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas
  }

  private setPixelRatio(): void {
    const pixelRatio = Math.min(window.devicePixelRatio, 2) // 限制最大像素比
    this.renderer.setPixelRatio(pixelRatio)
  }

  private setSize(width: number, height: number): void {
    this.renderer.setSize(width, height, false)
  }

  private handleResize(): void {
    this.setSize(window.innerWidth, window.innerHeight)
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.renderer.render(scene, camera)
  }

  dispose(): void {
    this.renderer.dispose()
  }
}

