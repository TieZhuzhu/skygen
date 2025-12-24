import * as THREE from 'three'

/**
 * 渲染调试辅助工具
 * 用于显示场景中各种物体的边界框，方便调试
 */
export class DebugHelpers {
  private scene: THREE.Scene
  private helpers: Map<THREE.Object3D, THREE.BoxHelper> = new Map()
  private instanceHelpers: THREE.LineSegments[] = [] // 用于存储实例化网格的单独边框
  private enabled: boolean = false
  
  // 不同物体类型的颜色配置
  private colors = {
    clouds: 0x00ffff,      // 青色 - 云朵
    ground: 0x00ff00,      // 绿色 - 地面
    sky: 0xffff00,         // 黄色 - 天空
    precipitation: 0xff00ff, // 洋红 - 降水
    lights: 0xff8800,      // 橙色 - 灯光
    camera: 0xff0000,      // 红色 - 相机
    other: 0xffffff        // 白色 - 其他
  }
  
  // 采样数量：对于InstancedMesh，只显示前N个实例的边框
  private instanceSampleCount: number = 20

  constructor(scene: THREE.Scene) {
    this.scene = scene
  }

  /**
   * 启用/禁用渲染调试
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled
    
    if (enabled) {
      this.createHelpers()
    } else {
      this.clearHelpers()
    }
  }

  /**
   * 创建所有物体的边界框
   */
  private createHelpers(): void {
    this.clearHelpers()
    
    this.scene.traverse((object) => {
      if (this.shouldCreateHelper(object)) {
        const color = this.getColorForObject(object)
        
        // 对于InstancedMesh，创建采样实例的边框
        if (object instanceof THREE.InstancedMesh) {
          this.createInstancedMeshHelpers(object, color)
        } else {
          // 对于普通Mesh和Light，创建常规边框
          const helper = new THREE.BoxHelper(object, color)
          this.helpers.set(object, helper)
          this.scene.add(helper)
        }
      }
    })
    
    console.log(`📦 Debug helpers created: ${this.helpers.size} objects + ${this.instanceHelpers.length} instance boxes`)
  }
  
  /**
   * 为InstancedMesh创建采样实例的边框
   */
  private createInstancedMeshHelpers(instancedMesh: THREE.InstancedMesh, color: number): void {
    const count = Math.min(instancedMesh.count, this.instanceSampleCount)
    const matrix = new THREE.Matrix4()
    const box = new THREE.Box3()
    const geometry = instancedMesh.geometry
    
    // 计算几何体的局部包围盒
    if (!geometry.boundingBox) {
      geometry.computeBoundingBox()
    }
    
    if (!geometry.boundingBox) return
    
    const localBox = geometry.boundingBox.clone()
    
    // 为每个采样实例创建边框
    for (let i = 0; i < count; i++) {
      instancedMesh.getMatrixAt(i, matrix)
      
      // 应用实例变换到包围盒
      box.copy(localBox).applyMatrix4(matrix)
      
      // 创建边框
      const boxHelper = new THREE.Box3Helper(box, color)
      this.instanceHelpers.push(boxHelper)
      this.scene.add(boxHelper)
    }
    
    console.log(`📦 Created ${count} instance boxes for InstancedMesh (sampled from ${instancedMesh.count} total)`)
  }

  /**
   * 清除所有边界框
   */
  private clearHelpers(): void {
    this.helpers.forEach((helper) => {
      this.scene.remove(helper)
      helper.dispose()
    })
    this.helpers.clear()
    
    // 清除实例边框
    this.instanceHelpers.forEach((helper) => {
      this.scene.remove(helper)
      // Box3Helper 的几何体和材质需要手动释放
      if (helper.geometry) helper.geometry.dispose()
      if (helper.material) {
        if (Array.isArray(helper.material)) {
          helper.material.forEach(mat => mat.dispose())
        } else {
          helper.material.dispose()
        }
      }
    })
    this.instanceHelpers = []
  }

  /**
   * 判断是否应该为该物体创建边界框
   */
  private shouldCreateHelper(object: THREE.Object3D): boolean {
    // 排除边界框自身
    if (object instanceof THREE.BoxHelper) return false
    
    // 只为网格和实例化网格创建边界框
    if (object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh) {
      return true
    }
    
    // 为灯光创建边界框
    if (object instanceof THREE.Light) {
      return true
    }
    
    return false
  }

  /**
   * 根据物体类型获取颜色
   */
  private getColorForObject(object: THREE.Object3D): number {
    // 根据物体名称判断类型
    if (object.name.includes('cloud') || object instanceof THREE.InstancedMesh) {
      return this.colors.clouds
    }
    
    if (object.name.includes('ground') || object.name.includes('plane')) {
      return this.colors.ground
    }
    
    if (object.name.includes('sky')) {
      return this.colors.sky
    }
    
    if (object.name.includes('precipitation') || object.name.includes('rain') || object.name.includes('snow')) {
      return this.colors.precipitation
    }
    
    if (object instanceof THREE.Light) {
      return this.colors.lights
    }
    
    return this.colors.other
  }

  /**
   * 更新边界框（当物体变换时调用）
   */
  update(): void {
    if (!this.enabled) return
    
    this.helpers.forEach((helper, object) => {
      // 检查物体是否仍在场景中
      if (!this.scene.getObjectById(object.id)) {
        this.scene.remove(helper)
        helper.dispose()
        this.helpers.delete(object)
      } else {
        helper.update()
      }
    })
    
    // 实例边框需要手动更新（因为 Box3Helper 不会自动更新）
    // 注意：频繁更新会影响性能，这里只在需要时刷新
  }

  /**
   * 刷新边界框（重新创建所有边界框）
   */
  refresh(): void {
    if (this.enabled) {
      this.createHelpers()
    }
  }

  /**
   * 设置特定类型物体的颜色
   */
  setColor(type: keyof typeof this.colors, color: number): void {
    this.colors[type] = color
    if (this.enabled) {
      this.refresh()
    }
  }

  /**
   * 获取当前颜色配置
   */
  getColors(): typeof this.colors {
    return { ...this.colors }
  }

  /**
   * 释放资源
   */
  dispose(): void {
    this.clearHelpers()
  }
}

