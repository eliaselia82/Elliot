/**
 * Shared part catalog for buildable Jaegers.
 * IDs are stable save-game keys; labels/icons are presentation only.
 */
export const JAEGER_PARTS = [
  {id:'jaeger_left_arm',label:'Vänster arm',icon:'🦾',group:'arm',side:'left'},
  {id:'jaeger_right_arm',label:'Höger arm',icon:'🦾',group:'arm',side:'right'},
  {id:'jaeger_left_leg',label:'Vänster ben',icon:'🦿',group:'leg',side:'left'},
  {id:'jaeger_right_leg',label:'Höger ben',icon:'🦿',group:'leg',side:'right'},
  {id:'jaeger_torso',label:'Kropp / torso',icon:'🛡️',group:'torso'},
  {id:'jaeger_head',label:'Huvud / kontrollcenter',icon:'🤖',group:'head'}
];

export const GIPSY_AVENGER = {
  id:'gipsy_avenger',
  name:'Gipsy Avenger',
  parts:JAEGER_PARTS.map(part=>part.id),
  scale:1,
  stats:{health:1200,attack:180,walkSpeed:3.1,turnSpeed:1.35}
};

export function missingJaegerParts(inventory){
  return JAEGER_PARTS.filter(part=>inventory.count(part.id)<1);
}
export function hasJaegerParts(inventory){
  return missingJaegerParts(inventory).length===0;
}
export function consumeJaegerParts(inventory){
  if(!hasJaegerParts(inventory))return false;
  for(const part of JAEGER_PARTS)inventory.remove(part.id,1);
  inventory.save();
  return true;
}
