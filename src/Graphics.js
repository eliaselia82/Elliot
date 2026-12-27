/**
 * Modular visual upgrade for Blockvärlden.
 * Core lighting and shadows are dependency-free; post-processing loads lazily.
 * If an addon/CDN is unavailable, the game still renders normally.
 */
export const GRAPHICS_QUALITY = {
  maxPixelRatio: 1.5,
  shadowMapSize: 2048,
  bloomStrength: 0.14,
  bloomRadius: 0.32,
  bloomThreshold: 0.9,
  fogDensity: 0.0032
};

export class GraphicsPipeline {
  constructor({THREE,scene,camera,renderer,sun}){
    this.THREE=THREE;this.scene=scene;this.camera=camera;this.renderer=renderer;this.sun=sun;
    this.composer=null;
    this.configureRenderer();
    this.configureLighting();
    this.configureAtmosphere();
    // Never block game startup on optional visual addons.
    this.loadPostProcessing();
  }

  configureRenderer(){
    const r=this.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio||1,GRAPHICS_QUALITY.maxPixelRatio));
    r.shadowMap.enabled=true;
    r.shadowMap.type=this.THREE.PCFSoftShadowMap;
    r.outputColorSpace=this.THREE.SRGBColorSpace;
    r.toneMapping=this.THREE.ACESFilmicToneMapping;
    r.toneMappingExposure=1.08;
    r.sortObjects=true;
  }

  configureLighting(){
    const T=this.THREE;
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

  async loadPostProcessing(){
    try{
      const base='https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/';
      const [composerModule,renderModule,bloomModule,smaaModule,outputModule]=await Promise.all([
        import(base+'EffectComposer.js'),
        import(base+'RenderPass.js'),
        import(base+'UnrealBloomPass.js'),
        import(base+'SMAAPass.js'),
        import(base+'OutputPass.js')
      ]);
      const T=this.THREE;
      const composer=new composerModule.EffectComposer(this.renderer);
      composer.addPass(new renderModule.RenderPass(this.scene,this.camera));
      composer.addPass(new bloomModule.UnrealBloomPass(
        new T.Vector2(window.innerWidth,window.innerHeight),
        GRAPHICS_QUALITY.bloomStrength,
        GRAPHICS_QUALITY.bloomRadius,
        GRAPHICS_QUALITY.bloomThreshold
      ));
      composer.addPass(new smaaModule.SMAAPass(window.innerWidth,window.innerHeight));
      composer.addPass(new outputModule.OutputPass());
      this.composer=composer;
    }catch(error){
      // Keep the playable WebGL renderer as a safe fallback.
      console.warn('Post-processing kunde inte laddas; grundgrafiken används.',error);
      this.composer=null;
    }
  }

  render(){
    if(this.composer)this.composer.render();
    else this.renderer.render(this.scene,this.camera);
  }

  resize(width,height){
    this.camera.aspect=width/height;this.camera.updateProjectionMatrix();
    this.renderer.setSize(width,height);
    if(this.composer)this.composer.setSize(width,height);
  }
}
