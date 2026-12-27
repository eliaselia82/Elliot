/** Persistent 20-slot inventory, crafting recipes and construction unlocks. */
export class InventorySystem {
  constructor({say=()=>{},onChange=()=>{}}={}) {
    this.say=say;this.onChange=onChange;this.maxSlots=20;this.storageKey='blockvarlden-save-v2';
    this.slots=Array(this.maxSlots).fill(null);
    this.unlocked=new Set(['wall','floor','barrier']);
    this.equipped='hand';this.hasBench=true;
    this.recipes=[
      {id:'axe',name:'Yxa',icon:'🪓',cost:{wood:5,stone:2},output:'axe',qty:1,kind:'tool',desc:'Samla trä från träd.'},
      {id:'pickaxe',name:'Hacka',icon:'⛏️',cost:{wood:4,stone:4},output:'pickaxe',qty:1,kind:'tool',desc:'Bryt sten och metallmalm.'},
      {id:'metal_ingot',name:'Metalltacka',icon:'🔩',cost:{metal_ore:2},output:'metal_ingot',qty:1,kind:'item',desc:'Smält två metallmalmer.'},
      {id:'sword',name:'Svärd',icon:'⚔️',cost:{wood:3,stone:5,metal_ingot:2},output:'sword',qty:1,kind:'tool',desc:'Gör starkare närstridsskada.'},
      {id:'roof',name:'Lås upp: Tak',icon:'🏠',cost:{wood:10,stone:3},kind:'unlock',part:'roof',desc:'Låser upp takplattor.'},
      {id:'stairs',name:'Lås upp: Trappa',icon:'🪜',cost:{wood:8,stone:4},kind:'unlock',part:'stairs',desc:'Låser upp trappor.'},
      {id:'door',name:'Lås upp: Dörr',icon:'🚪',cost:{wood:10,stone:3,metal_ingot:1},kind:'unlock',part:'door',desc:'Låser upp dörrar.'},
      {id:'window',name:'Lås upp: Fönster',icon:'🪟',cost:{wood:8,stone:3,metal_ingot:1},kind:'unlock',part:'window',desc:'Låser upp fönsterväggar.'},
      {id:'pillar',name:'Lås upp: Pelare',icon:'🪵',cost:{wood:8,stone:5},kind:'unlock',part:'pillar',desc:'Låser upp pelare.'},
      {id:'tower',name:'Lås upp: Vakttorn',icon:'🏰',cost:{wood:20,stone:14,metal_ingot:3},kind:'unlock',part:'tower',desc:'Låser upp vakttorn.'}
    ];
    this.load();
  }
  load(){
    try{
      const data=JSON.parse(localStorage.getItem(this.storageKey)||'null');
      if(!data){this.slots[0]={id:'wood',qty:10};this.slots[1]={id:'stone',qty:8};return;}
      if(Array.isArray(data.slots)&&data.slots.length===20)this.slots=data.slots;
      if(Array.isArray(data.unlocked))this.unlocked=new Set(['wall','floor','barrier',...data.unlocked]);
      if(typeof data.equipped==='string')this.equipped=data.equipped;
      this.hasBench=data.hasBench!==false;
    }catch(error){console.warn('Could not load save',error);}
  }
  save(){
    try{localStorage.setItem(this.storageKey,JSON.stringify({slots:this.slots,unlocked:[...this.unlocked],equipped:this.equipped,hasBench:this.hasBench,version:2}));}
    catch(error){this.say('Kunde inte spara spelet i webbläsaren.');}
  }
  changed(){this.save();this.onChange();this.render();}
  count(id){return this.slots.reduce((sum,slot)=>sum+(slot?.id===id?slot.qty:0),0);}
  setCount(id,qty){
    const current=this.count(id);
    if(qty>current)this.add(id,qty-current);
    else if(qty<current)this.remove(id,current-qty);
  }
  add(id,qty=1){
    let left=qty,max=id==='wood'||id==='stone'||id==='metal_ore'||id==='metal_ingot'||id==='berries'?99:1;
    for(const slot of this.slots){if(slot?.id===id&&slot.qty<max){const n=Math.min(left,max-slot.qty);slot.qty+=n;left-=n;if(!left)break;}}
    while(left>0){const index=this.slots.findIndex(slot=>slot===null);if(index<0){this.say('Ryggsäcken är full!');break;}const n=Math.min(left,max);this.slots[index]={id,qty:n};left-=n;}
    this.changed();return qty-left;
  }
  remove(id,qty=1){
    if(this.count(id)<qty)return false;
    let left=qty;
    for(let i=this.slots.length-1;i>=0&&left>0;i--){const slot=this.slots[i];if(slot?.id!==id)continue;const n=Math.min(left,slot.qty);slot.qty-=n;left-=n;if(slot.qty<=0)this.slots[i]=null;}
    this.changed();return true;
  }
  hasCost(cost={}){return Object.entries(cost).every(([id,qty])=>this.count(id)>=qty);}
  spend(cost={}){if(!this.hasCost(cost))return false;for(const [id,qty] of Object.entries(cost))this.remove(id,qty);return true;}
  refund(cost={}){for(const [id,qty] of Object.entries(cost))this.add(id,qty);}
  isUnlocked(part){return this.unlocked.has(part);}
  unlock(part){this.unlocked.add(part);this.changed();}
  craft(id){
    const recipe=this.recipes.find(item=>item.id===id);if(!recipe)return false;
    if(recipe.kind==='unlock'&&this.isUnlocked(recipe.part)){this.say('Den byggdelen är redan upplåst.');return false;}
    if(!this.hasCost(recipe.cost)){this.say('Du har inte tillräckligt med material.');return false;}
    if(recipe.kind==='tool'&&this.count(recipe.output)>0){this.say('Du har redan det verktyget.');return false;}
    if(!this.spend(recipe.cost))return false;
    if(recipe.kind==='unlock'){this.unlocked.add(recipe.part);this.say(recipe.name+' upplåst!');}
    else{this.add(recipe.output,recipe.qty);this.say(recipe.name+' tillverkad!');}
    this.changed();return true;
  }
  equip(id){
    if(id!=='hand'&&this.count(id)<1){this.say('Du har inte det verktyget.');return;}
    this.equipped=id;this.changed();this.say(id==='hand'?'Händerna valda.':({axe:'Yxa vald.',pickaxe:'Hacka vald.',sword:'Svärd valt.'}[id]||'Verktyg valt.'));
  }
  costText(cost){return Object.entries(cost).map(([id,n])=>n+' '+({wood:'🪵',stone:'🪨',metal_ore:'⛏️',metal_ingot:'🔩'}[id]||id)).join(' · ');}
  render(){
    const grid=document.getElementById('bag-slots');if(!grid)return;
    grid.innerHTML=this.slots.map((slot,i)=>'<div class="bag-slot '+(slot?'filled':'')+'"><small>'+(i+1)+'</small><span>'+(slot?({wood:'🪵',stone:'🪨',metal_ore:'⛏️',metal_ingot:'🔩',axe:'🪓',pickaxe:'⛏️',sword:'⚔️',berries:'🫐'}[slot.id]||'📦'):'')+'</span>'+(slot?'<b>'+slot.qty+'</b>':'')+'</div>').join('');
    const recipes=document.getElementById('recipe-list');
    if(recipes)recipes.innerHTML=this.recipes.map(recipe=>{
      const done=recipe.kind==='unlock'&&this.isUnlocked(recipe.part);
      const enough=this.hasCost(recipe.cost);
      const owned=recipe.kind==='tool'&&this.count(recipe.output)>0;
      const disabled=done||!enough||owned;
      return '<div class="recipe"><div class="recipe-icon">'+recipe.icon+'</div><div class="recipe-info"><b>'+recipe.name+'</b><small>'+recipe.desc+'</small><small class="cost">'+this.costText(recipe.cost)+'</small></div><button data-recipe="'+recipe.id+'" '+(disabled?'disabled':'')+'>'+(done?'KLAR':owned?'ÄGER':enough?'TILLVERKA':'SAKNAS')+'</button></div>';
    }).join('');
    document.querySelectorAll('[data-recipe]').forEach(button=>button.addEventListener('click',()=>this.craft(button.dataset.recipe)));
    document.querySelectorAll('[data-equip]').forEach(button=>button.classList.toggle('equipped',button.dataset.equip===this.equipped));
  }
}
