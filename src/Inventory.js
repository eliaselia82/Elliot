/** Twenty-slot stack inventory with automatic local save support. */
export class Inventory {
  constructor(){
    this.size=20;this.stackSize=99;this.slots=Array(this.size).fill(null);
    this.unlocked=new Set(['wall','floor']);this.workbench=false;this.equipped='hand';
    this.load();
  }
  count(id){return this.slots.reduce((n,s)=>n+(s?.id===id?s.count:0),0);}
  has(cost){return Object.entries(cost||{}).every(([id,n])=>this.count(id)>=n);}
  add(id,count=1){
    const capacity=this.slots.reduce((n,s)=>n+(!s?this.stackSize:s.id===id?this.stackSize-s.count:0),0);
    if(capacity<count)return false;
    let left=count;
    for(const slot of this.slots)if(slot?.id===id&&slot.count<this.stackSize){
      const take=Math.min(left,this.stackSize-slot.count);slot.count+=take;left-=take;if(!left)break;
    }
    for(let i=0;i<this.size&&left>0;i++)if(!this.slots[i]){
      const take=Math.min(left,this.stackSize);this.slots[i]={id,count:take};left-=take;
    }
    this.save();return true;
  }
  remove(id,count=1){
    if(this.count(id)<count)return false;
    let left=count;
    for(let i=this.size-1;i>=0&&left>0;i--){
      const slot=this.slots[i];if(slot?.id!==id)continue;
      const take=Math.min(left,slot.count);slot.count-=take;left-=take;
      if(slot.count===0)this.slots[i]=null;
    }
    this.save();return true;
  }
  removeResources(cost){
    if(!this.has(cost))return false;
    for(const [id,n] of Object.entries(cost||{}))this.remove(id,n);
    this.save();return true;
  }
  unlock(id){this.unlocked.add(id);this.save();}
  save(){
    try{localStorage.setItem('blockvarlden-save-v2',JSON.stringify({
      slots:this.slots,unlocked:[...this.unlocked],workbench:this.workbench,equipped:this.equipped
    }));}catch(e){console.warn('Kunde inte spara inventariet',e);}
  }
  load(){
    try{
      const data=JSON.parse(localStorage.getItem('blockvarlden-save-v2')||'null');
      if(!data)return;
      if(Array.isArray(data.slots))this.slots=Array.from({length:this.size},(_,i)=>data.slots[i]||null);
      if(Array.isArray(data.unlocked))this.unlocked=new Set([...data.unlocked,'wall','floor']);
      this.workbench=!!data.workbench;
      if(['hand','axe','pickaxe','sword'].includes(data.equipped))this.equipped=data.equipped;
    }catch(e){console.warn('Sparfilen kunde inte läsas',e);}
  }
}
