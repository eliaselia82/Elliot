import {EffectComposer} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import {SMAAPass} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/SMAAPass.js';
import {OutputPass} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/OutputPass.js';

/**
 * Central graphics quality settings.
 * Keep bloom subtle and pixel ratio capped for browser performance.
 * SSAO is deliberately omitted from the default path: the island has many
 * shadow-casting objects, and a full-resolution AO pass is expensive.
 */
export const GRAPHICS_QUALITY = {
  maxPixelRatio: 1.6,
  shadowMapSize: 2048,
  bloomStrength: 0.16,
  bloomRadius: 0.34,
  bloomThreshold: 0.88,
  fogDensity: 0.0038
};

export class GraphicsPipeline {
  constructor({THREE,scene,camera,renderer,sun}){
    this.THREE=THREE;this.scene=scene;this.camera=camera;this.renderer=renderer;this.sun=sun;
    this.configureRenderer();
    this.configureLighting();
    this.configureAtmosphere();
    this.composer=new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene,camera));
    this.bloom=new UnrealBloomPass(
      new THREE.Vector2(innerWidth,innerHeight),
      GRAPHICS_QUALITY.bloomStrength,
      GRAPHICS_QUALITY.bloomRadius,
      GRAPHICS_QUALITY.bloomThreshold
    );
    this.composer.addPass(this.bloom);
    this.composer.addPass(new SMAAPass(innerWidth,innerHeight));
    this.composer.addPass(new OutputPass());
  }

  configureRenderer(){
    const r=this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio||1,GRAPHICS_QUALITY.maxPixelRatio));
    r.shadowMap.enabled=true;
    r.shadowMap.type=this.THREE.PCFSoftShadowMap;
    r.outputColorSpace=this.THREE.SRGBColorSpace;
    r.toneMapping=this.THREE.ACESFilmicToneMapping;
    r.toneMappingExposure=1.08;
    r.sortObjects=true;
  }

  configureLighting(){
    const T=this.THREE;
    // Soft sky fill keeps shaded surfaces readable without flattening the sun.
    this.hemisphere=new T.HemisphereLight(0xdff4ff,0x596447,1.35);
    this.scene.add(this.hemisphere);
    this.fill=new T.AmbientLight(0x9ab8c5,.22);
    this.scene.add(this.fill);
    this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(GRAPHICS_QUALITY.shadowMapSize,GRAPHICS_QUALITY.shadowMapSize);
    this.sun.shadow.camera.left=-82;this.sun.shadow.camera.right=82;
    this.sun.shadow.camera.top=82;this.sun.shadow.camera.bottom=-82;
    this.sun.shadow.camera.near=.5;this.sun.shadow.camera.far=190;
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.bias=-.00018;
    this.sun.shadow.normalBias=.035;
    this.sun.shadow.radius=4;
    this.sun.target.position.set(0,0,0);
    this.scene.add(this.sun.target);
  }

  configureAtmosphere(){
    const T=this.THREE;
    this.scene.background=new T.Color(0x8bcde9);
    this.scene.fog=new T.FogExp2(0x8bcde9,GRAPHICS_QUALITY.fogDensity);
  }

  render(){this.composer.render();}

  resize(width,height){
    this.camera.aspect=width/height;this.camera.updateProjectionMatrix();
    this.renderer.setSize(width,height);
    this.composer.setSize(width,height);
  }
}
