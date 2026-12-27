/**
 * Jaeger piloting is intentionally isolated from normal Player controls.
 * The next gameplay pass will connect this controller to the assembled model.
 */
export class JaegerController {
  constructor({player,assembly,collision,say}){
    this.player=player;this.assembly=assembly;this.collision=collision;this.say=say;
    this.active=false;this.health=1200;this.maxHealth=1200;
  }
  canEnter(){
    return !!this.assembly?.built&&!!this.assembly?.robot&&!this.active;
  }
  enter(){
    if(!this.canEnter())return false;
    this.active=true;
    this.say('Gipsy Avenger är redo att styras. Pilotkontroller aktiveras i nästa uppdatering.');
    return true;
  }
  exit(){
    if(!this.active)return false;
    this.active=false;this.say('Du lämnade Jaegern.');
    return true;
  }
  update(){
    // Reserved for heavy movement, animation and collision-aware locomotion.
  }
}
