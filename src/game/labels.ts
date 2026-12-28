import * as THREE from 'three'

export type LabelTone = 'plain' | 'low' | 'short' | 'out'

const WIDTH = 256
const HEIGHT = 56
// Screen pixels for each pixel drawn.
const SCALE = 0.5
const PAINT = { plain: '#f2eee2', low: '#ff9a3c', short: '#ff5a3c', out: '#f2eee2' }
const BACK = { plain: '#0a1418d9', low: '#0a1418d9', short: '#0a1418f2', out: '#c23a24' }
const SIGN = 34

// A sign drawn beside the text, so that colour never tells alone.
const drawSign = (pen: CanvasRenderingContext2D, tone: LabelTone, x: number, y: number) => {
  pen.lineWidth = 4
  pen.lineCap = 'round'
  pen.strokeStyle = PAINT[tone]
  pen.beginPath()
  if (tone === 'short') {
    pen.moveTo(x + 5, y - 10)
    pen.lineTo(x + 25, y + 10)
    pen.moveTo(x + 25, y - 10)
    pen.lineTo(x + 5, y + 10)
  } else {
    pen.moveTo(x + 15, y - 14)
    pen.lineTo(x + 29, y + 11)
    pen.lineTo(x + 1, y + 11)
    pen.closePath()
    pen.moveTo(x + 15, y - 5)
    pen.lineTo(x + 15, y + 2)
    pen.moveTo(x + 15, y + 7)
    pen.lineTo(x + 15, y + 7)
  }
  pen.stroke()
}

// A short text on the map, the same size on screen however close the view, with a gauge under it when given a share.
export class Label {
  readonly sprite: THREE.Sprite
  private readonly canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT })
  private readonly texture = new THREE.CanvasTexture(this.canvas)
  private text = ''
  private tone: LabelTone = 'plain'
  private share: number | null = null

  // The point of the label put at its place, as for any sprite.
  constructor(anchor: { x: number; y: number }) {
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texture, depthTest: false, transparent: true }))
    this.sprite.center.set(anchor.x, anchor.y)
    this.sprite.renderOrder = 7
    this.sprite.visible = false
  }

  show(text: string, tone: LabelTone, share: number | null = null): void {
    this.sprite.visible = true
    if (text === this.text && tone === this.tone && share === this.share) return
    this.text = text
    this.tone = tone
    this.share = share
    this.draw()
  }

  hide(): void {
    this.sprite.visible = false
  }

  resize(unitsPerPixel: number): void {
    this.sprite.scale.set(WIDTH * SCALE * unitsPerPixel, HEIGHT * SCALE * unitsPerPixel, 1)
  }

  dispose(): void {
    this.texture.dispose()
    this.sprite.material.dispose()
  }

  private draw(): void {
    const { text, tone, share } = this
    const pen = this.canvas.getContext('2d')!
    pen.clearRect(0, 0, WIDTH, HEIGHT)
    pen.font = 'bold 30px system-ui, sans-serif'
    const sign = tone === 'plain' ? 0 : SIGN
    const width = Math.min(WIDTH, pen.measureText(text).width + sign + 24)
    const left = (WIDTH - width) / 2
    pen.fillStyle = BACK[tone]
    pen.fillRect(left, 4, width, HEIGHT - 8)
    const middle = share === null ? HEIGHT / 2 : 23
    if (sign) drawSign(pen, tone, left + 8, HEIGHT / 2)
    pen.textAlign = 'left'
    pen.textBaseline = 'middle'
    pen.fillStyle = PAINT[tone]
    pen.fillText(text, left + 12 + sign, middle + 1, width - sign - 24)
    if (share !== null) {
      const gauge = width - sign - 24
      pen.fillStyle = '#ffffff40'
      pen.fillRect(left + 12 + sign, 40, gauge, 7)
      pen.fillStyle = PAINT[tone]
      pen.fillRect(left + 12 + sign, 40, gauge * share, 7)
    }
    this.texture.needsUpdate = true
  }
}
