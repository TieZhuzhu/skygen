import * as THREE from 'three'
import type { WeatherParameters } from '../types'

/**
 * 降水系统
 * 使用GPU Shader实现高性能的雨雪效果
 */
export class Precipitation {
  private scene: THREE.Scene
  private particles: THREE.Points | null = null
  private geometry: THREE.BufferGeometry | null = null
  private material: THREE.ShaderMaterial | null = null
  private type: 'rain' | 'snow' | null = null
  private intensity: number = 0
  private elapsedTime: number = 0

  constructor(scene: THREE.Scene) {
    this.scene = scene
  }

  /**
   * 创建降水效果
   */
  create(type: 'rain' | 'snow', intensity: number, count: number = 10000): void {
    console.log(`🌧️ Creating precipitation: type=${type}, intensity=${intensity}, count=${count}`)
    this.dispose() // 清理旧的

    this.type = type
    this.intensity = intensity

    // 创建粒子几何体
    this.geometry = new THREE.BufferGeometry()
    const positions = new Float32Array(count * 3)
    const speeds = new Float32Array(count)
    const sizes = new Float32Array(count)

    // 随机分布粒子
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 2000 // x
      positions[i * 3 + 1] = Math.random() * 1000 + 500 // y (高度)
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2000 // z

      speeds[i] = 0.5 + Math.random() * 0.5 // 随机速度
      // 大幅增加粒子尺寸，让雨滴和雪花更明显
      sizes[i] = type === 'rain' ? 2.0 + Math.random() * 3.0 : 4.0 + Math.random() * 6.0
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    this.geometry.setAttribute('speed', new THREE.BufferAttribute(speeds, 1))
    this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    // 创建Shader材质
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        intensity: { value: intensity },
        color: {
          value: type === 'rain' ? new THREE.Color(0xaaaaaa) : new THREE.Color(0xffffff)
        },
        fallSpeed: { value: type === 'rain' ? 50 : 10 }
      },
      vertexShader: this.getVertexShader(),
      fragmentShader: this.getFragmentShader(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })

    this.particles = new THREE.Points(this.geometry, this.material)
    this.scene.add(this.particles)
  }

  /**
   * 更新降水动画
   */
  update(delta: number, elapsed: number): void {
    if (!this.material || !this.particles) return

    this.elapsedTime = elapsed
    this.material.uniforms.time.value = elapsed
    this.material.uniforms.intensity.value = this.intensity

    // GPU Shader会自动处理粒子的循环下落
  }

  /**
   * 更新参数
   */
  updateParameters(parameters: Partial<WeatherParameters>): void {
    if (parameters.type === 'rainy' || parameters.type === 'snowy') {
      const type = parameters.type === 'rainy' ? 'rain' : 'snow'
      const intensity = parameters.intensity ?? this.intensity
      this.create(type, intensity)
    } else {
      // 其他天气类型，移除降水
      this.dispose()
    }

    if (parameters.intensity !== undefined && this.material) {
      this.intensity = parameters.intensity
      this.material.uniforms.intensity.value = this.intensity
    }
  }

  /**
   * 获取顶点着色器
   * 关键：使用GPU计算粒子位置，实现循环下落
   */
  private getVertexShader(): string {
    return `
      uniform float time;
      uniform float intensity;
      uniform float fallSpeed;
      
      attribute float speed;
      attribute float size;
      
      varying float vOpacity;
      
      void main() {
        vec3 pos = position;
        
        // GPU循环：粒子落下后自动回到顶部
        float cycleHeight = 1000.0;
        float groundLevel = -100.0; // 地面高度
        
        // 粒子从高处落下
        pos.y = mod(pos.y - time * fallSpeed * speed * intensity, cycleHeight) + groundLevel;
        
        // 如果粒子接近地面，让它消失
        float fadeStart = groundLevel + 50.0; // 距离地面50单位开始消失
        float groundFade = smoothstep(groundLevel, fadeStart, pos.y);
        
        // 根据高度调整透明度
        float distance = length(pos);
        float distanceFade = 1.0 - smoothstep(0.0, 1000.0, distance);
        float heightFade = 1.0 - smoothstep(400.0, 800.0, pos.y); // 太高也消失
        
        vOpacity = intensity * distanceFade * heightFade * groundFade;
        
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        // 增大粒子尺寸，让雨滴和雪花更明显
        gl_PointSize = size * (1000.0 / -mvPosition.z) * intensity * 2.0;
        gl_Position = projectionMatrix * mvPosition;
      }
    `
  }

  /**
   * 获取片段着色器
   */
  private getFragmentShader(): string {
    return `
      uniform vec3 color;
      varying float vOpacity;
      
      void main() {
        // 圆形粒子
        vec2 center = gl_PointCoord - vec2(0.5);
        float dist = length(center);
        
        if (dist > 0.5) {
          discard;
        }
        
        // 边缘柔化
        float alpha = vOpacity * (1.0 - smoothstep(0.3, 0.5, dist));
        gl_FragColor = vec4(color, alpha);
      }
    `
  }

  dispose(): void {
    if (this.particles) {
      this.scene.remove(this.particles)
      this.particles = null
    }

    if (this.geometry) {
      this.geometry.dispose()
      this.geometry = null
    }

    if (this.material) {
      this.material.dispose()
      this.material = null
    }

    this.type = null
    this.intensity = 0
  }
}

