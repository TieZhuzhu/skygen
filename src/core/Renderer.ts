import * as THREE from 'three'
import type { RenderQuality } from '../types'
import { getRenderQualityConfig } from '../config/Parameters'

/**
 * 渲染器配置
 * 单例模式，统一管理WebGL渲染器
 */
export class Renderer {
  private static instance: Renderer
  private renderer: THREE.WebGLRenderer
  private canvas: HTMLCanvasElement
  private currentQuality: RenderQuality = 'low'

  private constructor() {
    this.canvas = document.getElementById('canvas') as HTMLCanvasElement
    if (!this.canvas) {
      throw new Error('Canvas element not found')
    }

    // 使用低精度配置初始化
    const config = getRenderQualityConfig(this.currentQuality)

    // 创建WebGL渲染器
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: config.antialias,
      alpha: false,
      powerPreference: 'high-performance',
      logarithmicDepthBuffer: config.logarithmicDepthBuffer,
      precision: config.precision
    })

    // 阴影设置
    this.renderer.shadowMap.enabled = config.enableShadows
    this.renderer.shadowMap.type = config.shadowMapType
    this.renderer.shadowMap.autoUpdate = true

    // 色调映射
    this.renderer.toneMapping = config.toneMapping
    this.renderer.toneMappingExposure = config.toneMappingExposure

    // 输出编码
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    // 设置像素比
    this.setPixelRatio(config.pixelRatioMultiplier)

    // 设置初始尺寸
    this.setSize(window.innerWidth, window.innerHeight)

    // 监听窗口大小变化
    window.addEventListener('resize', () => this.handleResize())
    
    // 输出渲染器信息
    console.log('🎨 Renderer initialized:', {
      quality: this.currentQuality,
      antialias: config.antialias,
      shadowMap: this.getShadowMapTypeName(config.shadowMapType),
      toneMapping: this.getToneMappingName(config.toneMapping),
      precision: config.precision,
      pixelRatio: this.renderer.getPixelRatio(),
      size: `${window.innerWidth}x${window.innerHeight}`
    })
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

  getCurrentQuality(): RenderQuality {
    return this.currentQuality
  }

  /**
   * 更新渲染质量
   * 注意：某些设置（如precision、antialias、logarithmicDepthBuffer）需要重新创建渲染器才能生效
   */
  updateQuality(quality: RenderQuality): void {
    if (this.currentQuality === quality) return

    this.currentQuality = quality
    const config = getRenderQualityConfig(quality)

    // 更新可动态修改的设置
    this.renderer.shadowMap.enabled = config.enableShadows
    this.renderer.shadowMap.type = config.shadowMapType
    this.renderer.toneMapping = config.toneMapping
    this.renderer.toneMappingExposure = config.toneMappingExposure

    // 更新像素比
    this.setPixelRatio(config.pixelRatioMultiplier)

    console.log('🎨 Render quality updated to:', quality, {
      shadowMap: this.getShadowMapTypeName(config.shadowMapType),
      toneMapping: this.getToneMappingName(config.toneMapping),
      pixelRatio: this.renderer.getPixelRatio(),
      enableShadows: config.enableShadows
    })

    console.warn('⚠️ 某些设置（抗锯齿、精度、对数深度缓冲）需要刷新页面才能生效')
  }

  private setPixelRatio(multiplier: number = 1.0): void {
    const pixelRatio = Math.min(window.devicePixelRatio * multiplier, 2)
    this.renderer.setPixelRatio(pixelRatio)
  }

  private setSize(width: number, height: number): void {
    this.renderer.setSize(width, height, false)
  }

  private handleResize(): void {
    this.setSize(window.innerWidth, window.innerHeight)
  }

  private getShadowMapTypeName(type: THREE.ShadowMapType): string {
    const names: Record<number, string> = {
      [THREE.BasicShadowMap]: 'BasicShadowMap',
      [THREE.PCFShadowMap]: 'PCFShadowMap',
      [THREE.PCFSoftShadowMap]: 'PCFSoftShadowMap',
      [THREE.VSMShadowMap]: 'VSMShadowMap'
    }
    return names[type] || 'Unknown'
  }

  private getToneMappingName(toneMapping: THREE.ToneMapping): string {
    const names: Record<number, string> = {
      [THREE.NoToneMapping]: 'NoToneMapping',
      [THREE.LinearToneMapping]: 'LinearToneMapping',
      [THREE.ReinhardToneMapping]: 'ReinhardToneMapping',
      [THREE.CineonToneMapping]: 'CineonToneMapping',
      [THREE.ACESFilmicToneMapping]: 'ACESFilmicToneMapping'
    }
    return names[toneMapping] || 'Unknown'
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.renderer.render(scene, camera)
  }

  dispose(): void {
    this.renderer.dispose()
  }
}

