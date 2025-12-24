import * as THREE from 'three'
import type { SceneParameters } from '../types'
import { defaultParameters } from '../config/Parameters'

/**
 * 场景管理
 * 负责创建和管理Three.js场景、相机、灯光等
 */
export class Scene {
  private scene: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private ambientLight!: THREE.AmbientLight
  private directionalLight!: THREE.DirectionalLight
  private parameters: SceneParameters

  constructor() {
    this.parameters = defaultParameters.scene
    this.scene = new THREE.Scene()
    // 设置场景背景色（深蓝色天空，让白云更明显）
    this.scene.background = new THREE.Color(0x87ceeb) // 天蓝色
    this.initCamera()
    this.initLights()
    this.initFog()
    
    console.log('🎬 Scene initialized:', {
      background: '0x87ceeb (sky blue)',
      fog: this.parameters.fogColor,
      ambientLight: this.parameters.ambientLight
    })
  }

  private initCamera(): void {
    const aspect = window.innerWidth / window.innerHeight
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 10000)
    
    // 相机位置优化（调试验证的最佳视角）
    // 地面在 y = -100，云朵在 y = 150-450
    this.camera.position.set(0, 200, 700) // 调试验证：这个位置提供了最佳的观察视角
    this.camera.lookAt(0, 200, 0) // 看向云层中心

    // 监听窗口大小变化
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight
      this.camera.updateProjectionMatrix()
    })
  }

  private initLights(): void {
    // 环境光 - 提供基础照明，让云朵在阴影面也能看见
    this.ambientLight = new THREE.AmbientLight(0xffffff, this.parameters.ambientLight)
    this.scene.add(this.ambientLight)

    // 方向光（太阳光）- 主要光源，照亮云朵并产生阴影
    // 增加光照强度，让云朵更明亮
    this.directionalLight = new THREE.DirectionalLight(0xffffff, 1.5)
    this.directionalLight.position.set(100, 200, 100)
    this.directionalLight.castShadow = this.parameters.enableShadows

    if (this.parameters.enableShadows) {
      // 配置阴影
      this.directionalLight.shadow.mapSize.width = this.parameters.shadowMapSize
      this.directionalLight.shadow.mapSize.height = this.parameters.shadowMapSize
      this.directionalLight.shadow.camera.near = 0.5
      this.directionalLight.shadow.camera.far = 1000
      this.directionalLight.shadow.camera.left = -500
      this.directionalLight.shadow.camera.right = 500
      this.directionalLight.shadow.camera.top = 500
      this.directionalLight.shadow.camera.bottom = -500
      this.directionalLight.shadow.bias = -0.0001
      this.directionalLight.shadow.normalBias = 0.02
      this.directionalLight.shadow.radius = 4 // 柔和阴影半径
    }

    this.scene.add(this.directionalLight)
    
    console.log('💡 Lights initialized:', {
      ambient: this.parameters.ambientLight,
      directional: 1.5,
      shadowsEnabled: this.parameters.enableShadows
    })
  }

  private initFog(): void {
    // 指数雾 - 实现真实的大气透视效果
    this.scene.fog = new THREE.FogExp2(
      this.parameters.fogColor,
      this.parameters.fogDensity
    )
  }

  /**
   * 添加地面（用于调试和参考）
   */
  addGround(): void {
    const groundGeometry = new THREE.PlaneGeometry(2000, 2000)
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x228b22, // 改为草绿色，更真实
      roughness: 0.8,
      metalness: 0.2
    })
    const ground = new THREE.Mesh(groundGeometry, groundMaterial)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -100 // 降低地面到 -100，确保云朵在地面上方
    ground.receiveShadow = true
    ground.name = 'ground' // 添加名称，方便调试
    this.scene.add(ground)
    console.log('✅ Ground added to scene at y = -100')
    
    /* ============================================
       🔴 极端测试代码 - 已完成调试，现已禁用
       ============================================
       测试立方体用于验证渲染管线是否正常工作
       调试已完成，现在移除
       
       极端测试代码（保留作为参考）：
       
    const testCubeGeo = new THREE.BoxGeometry(200, 200, 200)
    const testCubeMat = new THREE.MeshBasicMaterial({
      color: 0xff00ff, // 洋红色，非常醒目
      wireframe: false
    })
    const testCube = new THREE.Mesh(testCubeGeo, testCubeMat)
    testCube.position.set(0, 150, 0) // 放在相机视野中心
    testCube.name = 'test_cube_debug'
    this.scene.add(testCube)
    console.warn('🔴 DEBUG: Test cube added at (0, 150, 0) - MAGENTA color')
    ============================================ */
  }


  getScene(): THREE.Scene {
    return this.scene
  }

  getCamera(): THREE.PerspectiveCamera {
    return this.camera
  }

  getDirectionalLight(): THREE.DirectionalLight {
    return this.directionalLight
  }

  getAmbientLight(): THREE.AmbientLight {
    return this.ambientLight
  }

  updateParameters(parameters: Partial<SceneParameters>): void {
    this.parameters = { ...this.parameters, ...parameters }

    // 更新环境光
    this.ambientLight.intensity = this.parameters.ambientLight

    // 更新阴影
    if (this.directionalLight.castShadow !== this.parameters.enableShadows) {
      this.directionalLight.castShadow = this.parameters.enableShadows
    }

    // 更新雾
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(this.parameters.fogColor)
      this.scene.fog.density = this.parameters.fogDensity
    }
  }

  dispose(): void {
    // 清理场景
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose()
        if (Array.isArray(object.material)) {
          object.material.forEach((material) => material.dispose())
        } else {
          object.material.dispose()
        }
      }
    })
  }
}

