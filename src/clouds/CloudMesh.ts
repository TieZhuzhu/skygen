import * as THREE from 'three'
import { SimplexNoise } from '../utils/MathHelp'
import { AssetLoader } from '../utils/AssetLoader'
import type { CloudParameters } from '../types'

/**
 * 云网格管理
 * 使用InstancedMesh实现高性能的云渲染
 */
export class CloudMesh {
  private scene: THREE.Scene
  private instancedMesh: THREE.InstancedMesh | null = null
  private geometry: THREE.PlaneGeometry | null = null
  private material: THREE.MeshLambertMaterial | null = null
  private cloudTexture: THREE.Texture | null = null
  private assetLoader: AssetLoader
  private instanceCount: number = 0
  private matrices: Float32Array | null = null

  constructor(scene: THREE.Scene) {
    this.scene = scene
    this.assetLoader = new AssetLoader()
  }

  /**
   * 生成云朵实例
   */
  async generate(
    parameters: CloudParameters,
    noise: SimplexNoise
  ): Promise<void> {
    this.dispose()

    this.instanceCount = parameters.count

    // 创建基础几何体（平面，作为云朵的"切片"）
    this.geometry = new THREE.PlaneGeometry(1, 1)

    // 创建云朵纹理
    this.cloudTexture = this.assetLoader.createCloudTexture(512)

    // 创建材质 - 使用Lambert材质实现真实的光照效果
    this.material = new THREE.MeshLambertMaterial({
      map: this.cloudTexture,
      transparent: true,
      opacity: parameters.opacity,
      color: parameters.color,
      side: THREE.DoubleSide,
      alphaTest: 0.1, // 透明度测试，优化性能
      depthWrite: false, // 优化半透明渲染
      blending: THREE.NormalBlending
    })

    // 创建实例化网格
    this.instancedMesh = new THREE.InstancedMesh(
      this.geometry,
      this.material,
      this.instanceCount
    )

    // 启用阴影
    this.instancedMesh.castShadow = true
    this.instancedMesh.receiveShadow = true

    // 生成实例变换矩阵
    this.generateInstances(parameters, noise)

    this.scene.add(this.instancedMesh)
  }

  /**
   * 生成云朵实例位置和变换
   */
  private generateInstances(
    parameters: CloudParameters,
    noise: SimplexNoise
  ): void {
    if (!this.instancedMesh) return

    const matrix = new THREE.Matrix4()
    const position = new THREE.Vector3()
    const scale = new THREE.Vector3()
    const rotation = new THREE.Euler()
    const quaternion = new THREE.Quaternion()

    const dispersion = parameters.dispersion
    const baseSize = 20 * parameters.size
    const threshold = 0.3 - parameters.density * 0.2 // 密度控制云朵数量

    let validCount = 0

    // 使用噪声生成自然的云分布
    for (let i = 0; i < this.instanceCount; i++) {
      // 在3D空间中采样
      const x = (Math.random() - 0.5) * dispersion * 2
      const y = Math.random() * dispersion * 0.8 + dispersion * 0.2
      const z = (Math.random() - 0.5) * dispersion * 2

      // 使用Simplex Noise判断是否生成云
      const noiseValue = noise.noise(x * 0.01, y * 0.01, z * 0.01)
      const normalizedNoise = (noiseValue + 1) * 0.5 // 归一化到0-1

      if (normalizedNoise > threshold) {
        position.set(x, y, z)

        // 根据噪声值调整大小，实现自然的云团变化
        const sizeVariation = 0.5 + normalizedNoise * 1.5
        const size = baseSize * sizeVariation * (0.8 + Math.random() * 0.4)
        scale.set(size, size, 1)

        // 随机旋转，避免所有云朵朝向相同
        rotation.z = Math.random() * Math.PI * 2
        quaternion.setFromEuler(rotation)

        // 设置实例变换
        matrix.compose(position, quaternion, scale)
        this.instancedMesh.setMatrixAt(validCount, matrix)
        validCount++
      }
    }

    // 更新有效实例数量
    if (validCount < this.instanceCount) {
      // 如果有效实例少于预期，创建新的InstancedMesh
      const oldMesh = this.instancedMesh
      this.scene.remove(oldMesh)

      this.instancedMesh = new THREE.InstancedMesh(
        this.geometry!,
        this.material!,
        validCount
      )
      this.instancedMesh.castShadow = true
      this.instancedMesh.receiveShadow = true

      // 复制矩阵
      for (let i = 0; i < validCount; i++) {
        oldMesh.getMatrixAt(i, matrix)
        this.instancedMesh.setMatrixAt(i, matrix)
      }

      oldMesh.dispose()
      this.scene.add(this.instancedMesh)
      this.instanceCount = validCount
    }

    // 更新实例矩阵
    this.instancedMesh.instanceMatrix.needsUpdate = true
  }

  /**
   * 更新云朵参数
   */
  updateParameters(parameters: Partial<CloudParameters>): void {
    if (!this.material) return

    if (parameters.opacity !== undefined) {
      this.material.opacity = parameters.opacity
      this.material.needsUpdate = true
    }

    if (parameters.color !== undefined) {
      this.material.color.setHex(parameters.color)
      this.material.needsUpdate = true
    }
  }

  /**
   * 更新云朵动画（风动效果）
   */
  update(delta: number, windSpeed: number, windDirection: [number, number, number]): void {
    if (!this.instancedMesh) return

    const matrix = new THREE.Matrix4()
    const position = new THREE.Vector3()
    const scale = new THREE.Vector3()
    const quaternion = new THREE.Quaternion()

    // 更新每个实例的位置（实现风动效果）
    for (let i = 0; i < this.instanceCount; i++) {
      this.instancedMesh.getMatrixAt(i, matrix)
      matrix.decompose(position, quaternion, scale)

      // 根据风向和速度移动
      position.x += windDirection[0] * windSpeed * delta
      position.y += windDirection[1] * windSpeed * delta
      position.z += windDirection[2] * windSpeed * delta

      // 循环边界（云朵移出视野后回到另一侧）
      const boundary = 1000
      if (position.x > boundary) position.x = -boundary
      if (position.x < -boundary) position.x = boundary
      if (position.z > boundary) position.z = -boundary
      if (position.z < -boundary) position.z = boundary

      matrix.compose(position, quaternion, scale)
      this.instancedMesh.setMatrixAt(i, matrix)
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true
  }

  dispose(): void {
    if (this.instancedMesh) {
      this.scene.remove(this.instancedMesh)
      this.instancedMesh.dispose()
      this.instancedMesh = null
    }

    if (this.geometry) {
      this.geometry.dispose()
      this.geometry = null
    }

    if (this.material) {
      this.material.dispose()
      this.material = null
    }

    if (this.cloudTexture) {
      this.cloudTexture.dispose()
      this.cloudTexture = null
    }

    this.instanceCount = 0
  }
}

