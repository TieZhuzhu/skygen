import { OrbitControls as ThreeOrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import * as THREE from 'three'

/**
 * 轨道控制器封装
 * 提供相机交互控制
 */
export class OrbitControls {
  private controls: ThreeOrbitControls

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLCanvasElement) {
    this.controls = new ThreeOrbitControls(camera, domElement)

    // 配置控制器参数，实现优雅的交互体验
    this.controls.enableDamping = true // 启用阻尼，实现平滑移动
    this.controls.dampingFactor = 0.05
    this.controls.enableZoom = true
    this.controls.zoomSpeed = 1.0
    this.controls.enableRotate = true
    this.controls.rotateSpeed = 0.5
    this.controls.enablePan = true
    this.controls.panSpeed = 0.8
    this.controls.minDistance = 10
    this.controls.maxDistance = 2000
    this.controls.maxPolarAngle = Math.PI / 2.1 // 限制垂直旋转角度，防止翻转

    // 设置目标点（看向云朵区域）
    this.controls.target.set(0, 100, 0)
    this.controls.update()
  }

  /**
   * 更新控制器（必须在渲染循环中调用）
   */
  update(): void {
    this.controls.update()
  }

  /**
   * 设置目标位置
   */
  setTarget(x: number, y: number, z: number): void {
    this.controls.target.set(x, y, z)
    this.controls.update()
  }

  /**
   * 获取控制器实例（用于高级操作）
   */
  getControls(): ThreeOrbitControls {
    return this.controls
  }

  dispose(): void {
    this.controls.dispose()
  }
}

