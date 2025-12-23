import * as THREE from 'three'
import type { SceneParameters } from '../types'
import { defaultParameters } from '../config/Parameters'

/**
 * 场景管理
 * 负责创建和管理Three.js场景、相机、灯光等
 */
export class Scene {
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private ambientLight: THREE.AmbientLight
  private directionalLight: THREE.DirectionalLight
  private parameters: SceneParameters

  constructor() {
    this.parameters = defaultParameters.scene
    this.scene = new THREE.Scene()
    this.initCamera()
    this.initLights()
    this.initFog()
  }

  private initCamera(): void {
    const aspect = window.innerWidth / window.innerHeight
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 10000)
    this.camera.position.set(0, 50, 200)
    this.camera.lookAt(0, 0, 0)

    // 监听窗口大小变化
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight
      this.camera.updateProjectionMatrix()
    })
  }

  private initLights(): void {
    // 环境光 - 提供基础照明
    this.ambientLight = new THREE.AmbientLight(0xffffff, this.parameters.ambientLight)
    this.scene.add(this.ambientLight)

    // 方向光（太阳光）- 主要光源，产生阴影
    this.directionalLight = new THREE.DirectionalLight(0xffffff, 1.0)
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
  }

  private initFog(): void {
    // 指数雾 - 实现真实的大气透视效果
    this.scene.fog = new THREE.FogExp2(
      this.parameters.fogColor,
      this.parameters.fogDensity
    )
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

