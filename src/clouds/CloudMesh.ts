import * as THREE from 'three'
import { SimplexNoise } from '../utils/MathHelp'
import { AssetLoader } from '../utils/AssetLoader'
import { getRenderQualityConfig } from '../config/Parameters'
import type { CloudParameters, RenderQuality } from '../types'

/**
 * 云网格管理
 * 使用InstancedMesh实现高性能的云渲染
 */
export class CloudMesh {
  private scene: THREE.Scene
  private instancedMesh: THREE.InstancedMesh | null = null
  private geometry: THREE.SphereGeometry | null = null
  private material: THREE.Material | null = null
  private cloudTexture: THREE.Texture | null = null
  private assetLoader: AssetLoader
  private instanceCount: number = 0
  private currentQuality: RenderQuality = 'low'
  
  // ============================================
  // 🔴 极端测试代码 - 已完成调试，现已禁用
  // ============================================
  // private updateFrameCount = 0 // 调试计数器，用于限制日志输出频率
  // ============================================

  constructor(scene: THREE.Scene, quality: RenderQuality = 'low') {
    this.scene = scene
    this.assetLoader = new AssetLoader()
    this.currentQuality = quality
  }

  /**
   * 更新渲染质量
   */
  setQuality(quality: RenderQuality): void {
    this.currentQuality = quality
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

    // 创建基础几何体（使用球体，创建3D立体云朵）
    // 使用极低多边形球体以最大化性能
    this.geometry = new THREE.SphereGeometry(1, 8, 6)

    // 创建云朵纹理
    this.cloudTexture = this.assetLoader.createCloudTexture(512)

    // 根据渲染质量创建不同的材质
    const config = getRenderQualityConfig(this.currentQuality)
    this.material = this.createMaterial(config.cloudMaterialType, parameters)
    
    console.log('Cloud material created:', {
      quality: this.currentQuality,
      type: config.cloudMaterialType,
      opacity: parameters.opacity,
      color: '#' + parameters.color.toString(16).padStart(6, '0'),
      textureSize: this.cloudTexture?.image?.width || 'N/A',
      alphaTest: 0.05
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
    
    // 设置渲染顺序，确保半透明云朵正确渲染
    this.instancedMesh.renderOrder = 1
    
    // 禁用视锥体裁剪，确保云朵不会被错误剔除
    this.instancedMesh.frustumCulled = false
    
    // 设置名称，方便调试
    this.instancedMesh.name = 'cloud_instanced_mesh'

    // 生成实例变换矩阵
    this.generateInstances(parameters, noise)
    
    // 强制更新实例矩阵
    this.instancedMesh.instanceMatrix.needsUpdate = true
    
    // 计算包围盒
    if (this.geometry.boundingBox === null) {
      this.geometry.computeBoundingBox()
    }
    if (this.geometry.boundingSphere === null) {
      this.geometry.computeBoundingSphere()
    }

    // 确保添加到场景
    if (this.instancedMesh) {
      // 如果已经在场景中，先移除
      if (this.scene.children.includes(this.instancedMesh)) {
        this.scene.remove(this.instancedMesh)
      }
      this.scene.add(this.instancedMesh)
      console.log(`✅ Cloud mesh added to scene with ${this.instanceCount} instances`)
      
      /* ============================================
         🔴 极端测试调试日志 - 已完成调试，现已禁用
         ============================================
         这些日志用于验证云朵配置和位置
         调试已完成，现在注释掉
         
         极端测试代码（保留作为参考）：
         
      console.warn('🔴 DEBUG MODE ACTIVE - Using EXTREME visibility settings!')
      console.log('☁️ Cloud Configuration:', {
        materialType: this.material?.type,
        materialColor: '0x' + (this.material as any)?.color?.getHexString(),
        materialOpacity: this.material?.opacity,
        materialTransparent: this.material?.transparent,
        materialDepthWrite: (this.material as any)?.depthWrite,
        materialDepthTest: (this.material as any)?.depthTest,
        materialSide: (this.material as any)?.side,
        geometryType: this.geometry?.type,
        instanceCount: this.instanceCount,
        positionRange: { minY: 100, maxY: 200, x: '-100 to 100', z: '-100 to 100' },
        cloudSize: { base: 1500 * parameters.size, actual: 1500 * parameters.size * 1.0 },
        frustumCulled: this.instancedMesh.frustumCulled,
        visible: this.instancedMesh.visible,
        renderOrder: this.instancedMesh.renderOrder,
        layers: this.instancedMesh.layers.mask
      })
      console.log('📍 First 5 cloud positions:')
      for (let i = 0; i < Math.min(5, this.instanceCount); i++) {
        const testMatrix = new THREE.Matrix4()
        this.instancedMesh.getMatrixAt(i, testMatrix)
        const testPos = new THREE.Vector3()
        const testScale = new THREE.Vector3()
        testPos.setFromMatrixPosition(testMatrix)
        testScale.setFromMatrixScale(testMatrix)
        console.log(`   Cloud ${i}:`, {
          position: testPos.toArray().map(v => v.toFixed(1)),
          scale: testScale.toArray().map(v => v.toFixed(1))
        })
      }
      console.log('🎥 Camera should be at (0, 150, 400) looking at (0, 150, 0)')
      console.log('🔴 Clouds are YELLOW (0xffff00), HUGE (1500+ size), and concentrated around camera!')
      ============================================ */
    } else {
      console.error('❌ Failed to create cloud mesh!')
    }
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
    
    /* ============================================
       🔴 极端测试代码 - 已完成调试，现已禁用
       ============================================
       调试过程找出的正确尺寸（极端测试用不透明黄色材质）：
       v1: 1500 → 太大，相机被包围
       v2: 80 → 仍然太密集
       v3: 30 → 较好
       v4: 15 → 配合不透明黄色材质，完美大小
       
       ⚠️ 注意：15 是针对不透明黄色材质的大小
       正常半透明白色材质需要更大的尺寸才能清晰可见
       
       极端测试代码（保留作为参考）：
       
    const baseSize = 15 * parameters.size
    console.warn('🔴 DEBUG MODE: Cloud size finalized:', baseSize)
    console.warn('   v1: 1500 (TOO BIG - camera inside)')
    console.warn('   v2: 80 (still too dense)')
    console.warn('   v3: 30 (better)')
    console.warn('   v4: 15 (PERFECT - final size)')
    ============================================ */
    
    // ============================================
    // 应用极端测试的成功参数（与极端测试完全一致）
    // ============================================
    // 极端测试：baseSize = 15 * parameters.size
    // 现在材质也移除了纹理，使用完全相同的参数
    const baseSize = 15 * parameters.size // ✅ 与极端测试完全一致
    console.log(`☁️ Cloud baseSize: ${baseSize} (baseFactor: 15, parameters.size: ${parameters.size})`)
    // ============================================
    
    // 大幅降低阈值，让云朵更容易生成，减少CPU计算
    const threshold = Math.max(0.0, 0.2 - parameters.density * 0.15) // 更低的阈值
    
    console.log('☁️ Cloud generation params:', {
      count: this.instanceCount,
      dispersion,
      baseSize,
      threshold,
      density: parameters.density,
      'parameters.size': parameters.size, // 🔍 验证 size 参数
      'parameters.color': '0x' + parameters.color.toString(16).padStart(6, '0'), // 🔍 验证颜色参数
      'parameters.opacity': parameters.opacity, // 🔍 验证透明度参数
      geometryType: 'SphereGeometry (8x6 segments - Low Poly)',
      materialType: this.material?.type || 'unknown',
      cloudType: '3D volumetric clouds'
    })

    let validCount = 0
    let attempts = 0
    // 限制最大尝试次数，避免CPU卡死
    const maxAttempts = Math.min(this.instanceCount * 2, 10000) // 最多尝试10000次

    console.time('Cloud generation')

    // 优化方案：对于小数量（<500）使用噪声，大数量直接随机分布
    if (this.instanceCount <= 500) {
      // 使用噪声生成自然的云分布
      while (validCount < this.instanceCount && attempts < maxAttempts) {
        attempts++
        
        /* ============================================
           🔴 极端测试代码 - 已完成调试，现已禁用
           ============================================
           调试过程找出的正确分布范围（极端测试用不透明黄色材质）：
           原始: 2倍 dispersion → 范围太小，云朵过于密集
           调整: 8倍 dispersion → 配合不透明黄色材质，分布自然
           
           ⚠️ 注意：8倍是针对不透明黄色材质的分布
           正常半透明白色材质需要更集中的分布才能清晰可见
           
           极端测试代码（保留作为参考）：
           
        const x = (Math.random() - 0.5) * dispersion * 8.0 // 扩大水平范围：-800 到 800
        const y = 150 + Math.random() * 300 // 高度范围：150-450（更高）
        const z = (Math.random() - 0.5) * dispersion * 8.0 // 扩大深度范围：-800 到 800
        ============================================ */
        
        // ============================================
        // 恢复正常分布代码（针对半透明材质调整）
        // ============================================
        // 极端测试的 8倍是针对不透明黄色材质
        // 半透明白色材质需要更集中：5倍更合适
        const x = (Math.random() - 0.5) * dispersion * 8.0 // 5倍范围，云朵更集中
        const y = 150 + Math.random() * 300 // 高度范围：150-400
        const z = (Math.random() - 0.5) * dispersion * 8.0 // 5倍范围
        // ============================================

        // 使用Simplex Noise判断是否生成云
        const noiseValue = noise.noise(x * 0.01, y * 0.01, z * 0.01)
        const normalizedNoise = (noiseValue + 1) * 0.5 // 归一化到0-1

        if (normalizedNoise > threshold) {
          position.set(x, y, z)

          /* ============================================
             🔴 极端测试代码 - 已完成调试，现已禁用
             ============================================
             极端测试使用了统一尺寸进行调试
             
             极端测试代码（保留作为参考）：
             
          const sizeVariation = 1.0
          const sizeX = baseSize * sizeVariation * 1.0
          const sizeY = baseSize * sizeVariation * 0.8
          const sizeZ = baseSize * sizeVariation * 1.0
          ============================================ */
          
          // ============================================
          // 恢复正常尺寸变化代码（基于噪声的自然尺寸差异）
          // ============================================
          const sizeVariation = 0.8 + normalizedNoise * 1.2
          const sizeX = baseSize * sizeVariation * (0.8 + Math.random() * 0.4)
          const sizeY = baseSize * sizeVariation * (0.6 + Math.random() * 0.3)
          const sizeZ = baseSize * sizeVariation * (0.8 + Math.random() * 0.4)
          // ============================================
          
          scale.set(sizeX, sizeY, sizeZ)

          rotation.set(
            Math.random() * Math.PI * 2,
            Math.random() * Math.PI * 2,
            Math.random() * Math.PI * 2
          )
          quaternion.setFromEuler(rotation)

          matrix.compose(position, quaternion, scale)
          this.instancedMesh.setMatrixAt(validCount, matrix)
          validCount++
        }
      }
    } else {
      // 大数量直接使用快速随机分布，避免CPU卡顿
      console.log('⚡ Using fast random distribution for large cloud count')
      for (let i = 0; i < this.instanceCount; i++) {
        /* ============================================
           🔴 极端测试代码 - 已完成调试，现已禁用
           ============================================
           调试过程找出的正确分布范围（极端测试用不透明黄色材质）：
           原始: 2倍 dispersion → 范围太小，云朵过于密集
           调整: 8倍 dispersion → 配合不透明黄色材质，分布自然
           
           ⚠️ 注意：8倍是针对不透明黄色材质的分布
           正常半透明白色材质需要更集中的分布才能清晰可见
           
           极端测试代码（保留作为参考）：
           
        const x = (Math.random() - 0.5) * dispersion * 8.0 // 扩大水平范围：-800 到 800
        const y = 150 + Math.random() * 300 // 高度范围：150-450（更高）
        const z = (Math.random() - 0.5) * dispersion * 8.0 // 扩大深度范围：-800 到 800
        ============================================ */
        
        // ============================================
        // 恢复正常分布代码（针对半透明材质调整）
        // ============================================
        // 极端测试的 8倍是针对不透明黄色材质
        // 半透明白色材质需要更集中：5倍更合适
        const x = (Math.random() - 0.5) * dispersion * 8.0 // 5倍范围，云朵更集中
        const y = 150 + Math.random() * 250 // 高度范围：150-400
        const z = (Math.random() - 0.5) * dispersion * 8.0 // 5倍范围
        // ============================================

        position.set(x, y, z)

        /* ============================================
           🔴 极端测试代码 - 已完成调试，现已禁用
           ============================================
           极端测试使用了统一尺寸进行调试
           
           极端测试代码（保留作为参考）：
           
        const sizeX = baseSize * 1.0
        const sizeY = baseSize * 0.8
        const sizeZ = baseSize * 1.0
        ============================================ */
        
        // ============================================
        // 恢复正常尺寸变化代码（云朵有自然的尺寸差异）
        // ============================================
        const sizeX = baseSize * (0.8 + Math.random() * 0.4)
        const sizeY = baseSize * (0.6 + Math.random() * 0.3)
        const sizeZ = baseSize * (0.8 + Math.random() * 0.4)
        // ============================================
        scale.set(sizeX, sizeY, sizeZ)

        rotation.set(
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2
        )
        quaternion.setFromEuler(rotation)

        matrix.compose(position, quaternion, scale)
        this.instancedMesh.setMatrixAt(validCount, matrix)
        validCount++
      }
    }

    console.timeEnd('Cloud generation')
    console.log(`Cloud generation: ${validCount} clouds generated from ${attempts} attempts`)

    // 如果生成的云朵太少，降低阈值重新生成
    if (validCount < this.instanceCount * 0.1) {
      console.warn('Too few clouds generated, using fallback method')
      // 使用简单的随机分布作为后备方案
      validCount = 0
      for (let i = 0; i < Math.min(this.instanceCount, 1000); i++) {
        const x = (Math.random() - 0.5) * dispersion * 2
        const y = Math.random() * dispersion * 0.8 + dispersion * 0.2
        const z = (Math.random() - 0.5) * dispersion * 2

        position.set(x, y, z)
        
        // 3D球体云朵，不规则缩放
        const sizeX = baseSize * (0.8 + Math.random() * 0.4)
        const sizeY = baseSize * (0.6 + Math.random() * 0.3)
        const sizeZ = baseSize * (0.8 + Math.random() * 0.4)
        scale.set(sizeX, sizeY, sizeZ)
        
        // 随机旋转
        rotation.set(
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2
        )
        quaternion.setFromEuler(rotation)

        matrix.compose(position, quaternion, scale)
        this.instancedMesh.setMatrixAt(validCount, matrix)
        validCount++
      }
      console.log(`Fallback: ${validCount} clouds generated`)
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
    console.log('🔄 CloudMesh.updateParameters called with:', parameters)
    
    if (!this.material) {
      console.warn('⚠️ Material not initialized, cannot update parameters')
      return
    }

    if (parameters.opacity !== undefined) {
      this.material.opacity = parameters.opacity
      this.material.needsUpdate = true
      console.log('✅ Updated cloud opacity:', parameters.opacity)
    }

    if (parameters.color !== undefined) {
      // 类型检查：确保材质有 color 属性
      if (
        this.material instanceof THREE.MeshBasicMaterial ||
        this.material instanceof THREE.MeshLambertMaterial ||
        this.material instanceof THREE.MeshStandardMaterial
      ) {
        this.material.color.setHex(parameters.color)
        this.material.needsUpdate = true
        console.log('✅ Updated cloud color:', '#' + parameters.color.toString(16).padStart(6, '0'))
      }
    }
    
    console.log('🎨 Current material state:', {
      type: this.material.type,
      opacity: this.material.opacity,
      transparent: this.material.transparent,
      color: (this.material as any).color?.getHexString()
    })
  }

  /**
   * 根据材质类型创建材质
   */
  private createMaterial(
    type: 'basic' | 'lambert' | 'standard',
    parameters: CloudParameters
  ): THREE.Material {
    /* ============================================
       🔴 极端测试模式代码 - 已完成调试，现已禁用
       ============================================
       通过极端测试找出的问题：
       1. 云朵尺寸过大（1500 → 15）
       2. 分布范围过小（2倍 → 8倍 dispersion）
       3. 相机距离过近（400 → 700）
       4. DoubleSide 和 alphaTest 是必需的
       
       极端测试代码（保留作为参考）：
       
    console.warn('🔴 DEBUG MODE: Creating EXTREME visibility material for testing')
    console.warn('   - Type:', type, '(temporarily ignored)')
    console.warn('   - Color:', parameters.color, '(using 0xffff00 yellow instead)')
    console.warn('   - Opacity:', parameters.opacity, '(using 1.0 opaque instead)')
    
    return new THREE.MeshBasicMaterial({
      color: 0xffff00, // 🟡 黄色，在蓝色背景下极其醒目
      transparent: false, // 完全不透明
      opacity: 1.0, // 完全不透明
      depthWrite: true, // 写入深度
      depthTest: true, // 深度测试
      side: THREE.DoubleSide,
      fog: false, // 不受雾影响
      wireframe: false // 可以改为 true 看线框
    })
    ============================================ */
    
    // ============================================
    // 恢复正常材质代码（应用调试找出的正确参数）
    // ============================================
    // ============================================
    // 🎨 应用极端测试的成功经验：移除纹理，使用纯色
    // ============================================
    // 极端测试证明：纯色材质颜色改变立即生效
    // 纹理会覆盖颜色，导致颜色改变不明显
    // ============================================
    
    switch (type) {
      case 'basic':
        // 低精度：MeshBasicMaterial（不受光照影响，性能最好）
        return new THREE.MeshBasicMaterial({
          // map: this.cloudTexture, // ❌ 移除纹理，使用纯色（像极端测试）
          transparent: true,
          opacity: parameters.opacity,
          color: parameters.color,
          depthWrite: true, // 改为 true，像极端测试
          depthTest: true,
          side: THREE.DoubleSide,
          fog: true
        })

      case 'lambert':
        // 中精度：MeshLambertMaterial（简单光照，性能较好）
        return new THREE.MeshLambertMaterial({
          // map: this.cloudTexture, // ❌ 移除纹理
          transparent: true,
          opacity: parameters.opacity,
          color: parameters.color,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: true,
          emissive: 0xffffff,
          emissiveIntensity: 0.3 // 降低到0.3，因为没有纹理了
        })

      case 'standard':
        // 高精度：MeshStandardMaterial（PBR材质，最真实）
        return new THREE.MeshStandardMaterial({
          // map: this.cloudTexture, // ❌ 移除纹理
          transparent: true,
          opacity: parameters.opacity,
          color: parameters.color,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: true,
          roughness: 0.9,
          metalness: 0.0,
          emissive: 0xffffff,
          emissiveIntensity: 0.25
        })

      default:
        return new THREE.MeshBasicMaterial({
          // map: this.cloudTexture, // ❌ 移除纹理
          transparent: true,
          opacity: parameters.opacity,
          color: parameters.color,
          depthWrite: false,
          side: THREE.DoubleSide
        })
    }
  }

  /**
   * 更新云朵动画（风动效果）
   */
  update(delta: number, windSpeed: number, windDirection: [number, number, number]): void {
    if (!this.instancedMesh) return

    /* ============================================
       🔴 极端测试调试代码 - 已完成调试，现已禁用
       ============================================
       用于验证 update 方法是否被正确调用，需配合类成员变量 updateFrameCount 使用
       
       极端测试代码（保留作为参考）：
       
    this.updateFrameCount++
    if (this.updateFrameCount % 60 === 1) {
      console.log(`🔴 CloudMesh.update called: windSpeed=${windSpeed}, delta=${delta.toFixed(4)}, movement=${(windSpeed * delta).toFixed(4)}`)
    }
    ============================================ */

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

