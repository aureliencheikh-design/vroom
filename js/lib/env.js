// Valeurs communes aux arbres et aux passants (temps, nuit, soleil, œil) et raccord de leurs matières à la lumière du jeu.
import * as THREE from 'three';
import { U } from '../util.js';
import { bakeU, BAKE_GLSL } from '../engine.js';
export const env = { uTime: U.time, uNight: U.night, uSun: U.sun, uEye: { value: new THREE.Vector3() } };
/** Ajoute à une matière standard : position dans le monde (vWp), lumière des réverbères, et le code de extra(shader). */
export function wire(mat, extra, key = '') {
  mat.onBeforeCompile = s => {
    for (const k in env) s.uniforms[k] = env[k]; Object.assign(s.uniforms, bakeU);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q_ = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        q_ = instanceMatrix * q_;
      #endif
      vWp = (modelMatrix * q_).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uTime, uNight; uniform vec3 uEye, uSun;' + BAKE_GLSL)
      .replace('#include <opaque_fragment>', 'outgoingLight += bakeAt(vWp) * diffuseColor.rgb * .42;\n#include <opaque_fragment>');
    extra?.(s);
  };
  mat.customProgramCacheKey = () => 'w' + key; return mat;
}
