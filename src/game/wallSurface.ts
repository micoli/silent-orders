import * as THREE from 'three'
import type { MissionJson } from '../shared/mission/schema'

// Shades are multiplied in linear space, where they show about half as much.
const STRENGTH = 2.2

type Finish = 'lime' | 'concrete' | 'render' | 'composite'

const FINISHES: Record<MissionJson['era'], Finish> = { '1943': 'lime', 'cold-war': 'concrete', '2020s': 'render', '2350': 'composite' }

// Each changes `shade`, knowing `p`, the place in the world, and `up`, the height above the foot of an upright face.
const BODIES: Record<Finish, string> = {
  // Old limewash: clouded, with a little damp climbing from the ground.
  lime: `
    shade += 0.16 * (noise(p * 1.3) - 0.5) + 0.09 * (noise(p * 4.1) - 0.5) + 0.07 * (noise(p * 17.0) - 0.5);
    float damp = 0.2 + 0.45 * noise(p * vec3(1.7, 0.0, 1.7));
    shade -= upright * 0.13 * (1.0 - smoothstep(0.0, damp, up));`,
  // Poured concrete: the grain of the boards it was cast against, and pits.
  concrete: `
    shade += 0.1 * (noise(p * 0.9) - 0.5) + 0.07 * (noise(p * vec3(2.0, 13.0, 2.0)) - 0.5) + 0.07 * (noise(p * 21.0) - 0.5);
    shade -= 0.1 * smoothstep(0.78, 0.9, noise(p * 11.0 + 7.0));`,
  // Recent render: a fine even grain, barely streaked by the rain.
  render: `
    shade += 0.07 * (noise(p * 0.8) - 0.5) + 0.09 * (noise(p * 24.0) - 0.5);
    shade -= upright * 0.06 * smoothstep(0.55, 0.85, noise(p * vec3(6.0, 0.5, 6.0))) * smoothstep(0.2, 1.6, up);`,
  // Moulded panels, their joints never evenly spaced.
  composite: `
    float along = p.x + p.z + 0.9 * noise(p * vec3(0.45, 0.0, 0.45));
    float panel = floor(along / 1.4);
    shade += 0.07 * (scatter(vec3(panel)) - 0.5) + 0.05 * (noise(p * 14.0) - 0.5);
    shade -= upright * 0.13 * (1.0 - smoothstep(0.008, 0.03, abs(fract(along / 1.4) - 0.5) * 1.4));`,
}

const NOISE = `
  float scatter(vec3 cell) {
    vec3 mixed = fract(cell * 0.1031);
    mixed += dot(mixed, mixed.zyx + 31.32);
    return fract((mixed.x + mixed.y) * mixed.z);
  }
  float noise(vec3 at) {
    vec3 cell = floor(at);
    vec3 t = fract(at);
    t = t * t * (3.0 - 2.0 * t);
    vec2 o = vec2(0.0, 1.0);
    return mix(
      mix(mix(scatter(cell), scatter(cell + o.yxx), t.x), mix(scatter(cell + o.xyx), scatter(cell + o.yyx), t.x), t.y),
      mix(mix(scatter(cell + o.xxy), scatter(cell + o.yxy), t.x), mix(scatter(cell + o.xyy), scatter(cell + 1.0), t.x), t.y),
      t.z);
  }`

// Worked out in the world, so that no pattern repeats and nothing stretches when a wall is cut low.
export const wallMaterial = (color: number, era: MissionJson['era']) => {
  const finish = FINISHES[era]
  const material = new THREE.MeshLambertMaterial({ color })
  material.customProgramCacheKey = () => `wall-${finish}`
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;\nvarying float vUp;\nvarying float vUpright;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;
        // A wall is a box one unit high, stretched to its own height.
        vUp = (position.y + 0.5) * length(modelMatrix[1].xyz);
        vUpright = 1.0 - abs(normal.y);`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vPlace;\nvarying float vUp;\nvarying float vUpright;\n${NOISE}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 p = vPlace;
        float up = vUp;
        float upright = vUpright;
        float shade = 1.0;
        ${BODIES[finish]}
        diffuseColor.rgb *= 1.0 + (shade - 1.0) * ${STRENGTH.toFixed(1)};`,
      )
  }
  return material
}
