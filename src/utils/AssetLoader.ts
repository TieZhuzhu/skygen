import * as THREE from 'three'
import { TextureLoader } from 'three'

/**
 * 资源加载器
 * 统一管理纹理、模型等资源的加载
 */
export class AssetLoader {
  private textureLoader: TextureLoader
  private loadedTextures: Map<string, THREE.Texture> = new Map()

  constructor() {
    this.textureLoader = new TextureLoader()
  }

  /**
   * 加载纹理
   */
  async loadTexture(url: string): Promise<THREE.Texture> {
    if (this.loadedTextures.has(url)) {
      return this.loadedTextures.get(url)!
    }

    return new Promise((resolve, reject) => {
      this.textureLoader.load(
        url,
        (texture) => {
          texture.generateMipmaps = true
          texture.minFilter = THREE.LinearMipmapLinearFilter
          texture.magFilter = THREE.LinearFilter
          this.loadedTextures.set(url, texture)
          resolve(texture)
        },
        undefined,
        reject
      )
    })
  }

  /**
   * 创建云朵纹理（程序化生成）
   * 生成真实的云朵纹理，避免加载外部资源
   */
  createCloudTexture(size: number = 512): THREE.DataTexture {
    const data = new Uint8Array(size * size * 4)
    const noise = new Array(size * size)

    // 生成噪声
    for (let i = 0; i < size * size; i++) {
      const x = (i % size) / size
      const y = Math.floor(i / size) / size
      noise[i] = this.fbm(x * 4, y * 4, 4)
    }

    // 转换为纹理数据
    for (let i = 0; i < size * size; i++) {
      const value = Math.max(0, Math.min(1, noise[i]))
      const alpha = Math.pow(value, 0.8) // 降低指数，让云朵更不透明

      data[i * 4] = 255 // R
      data[i * 4 + 1] = 255 // G
      data[i * 4 + 2] = 255 // B
      data[i * 4 + 3] = Math.floor(alpha * 255) // A
    }

    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
    texture.needsUpdate = true
    
    console.log('✅ Cloud texture created:', {
      size: `${size}x${size}`,
      format: 'RGBA',
      dataLength: data.length
    })
    
    return texture
  }

  /**
   * 分形布朗运动（FBM）用于生成自然的云纹理
   */
  private fbm(x: number, y: number, octaves: number): number {
    let value = 0
    let amplitude = 0.5
    let frequency = 1.0

    for (let i = 0; i < octaves; i++) {
      value += amplitude * this.noise(x * frequency, y * frequency)
      amplitude *= 0.5
      frequency *= 2.0
    }

    return value
  }

  /**
   * 简单的2D噪声函数
   */
  private noise(x: number, y: number): number {
    const i = Math.floor(x)
    const j = Math.floor(y)
    const fx = x - i
    const fy = y - j

    const a = this.hash(i, j)
    const b = this.hash(i + 1, j)
    const c = this.hash(i, j + 1)
    const d = this.hash(i + 1, j + 1)

    const ux = fx * fx * (3 - 2 * fx)
    const uy = fy * fy * (3 - 2 * fy)

    return (
      a * (1 - ux) * (1 - uy) +
      b * ux * (1 - uy) +
      c * (1 - ux) * uy +
      d * ux * uy
    )
  }

  /**
   * 哈希函数
   */
  private hash(x: number, y: number): number {
    const n = x + y * 57
    return ((n << 13) ^ n) * 0.000000000931322574615478515625
  }

  /**
   * 清理资源
   */
  dispose(): void {
    this.loadedTextures.forEach((texture) => texture.dispose())
    this.loadedTextures.clear()
  }
}

