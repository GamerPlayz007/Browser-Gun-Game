// CROSSFire platform: independent experience registry and lightweight session preferences.
const modes = [
  {id:"hub",title:"Social Hub",description:"Meet friends and explore the central station.",status:"planned"},
  {id:"legacy",title:"Classic Arena",description:"The original CROSSFire experience.",status:"available",href:"/"},
  {id:"obstacle",title:"Obstacle Rush",description:"Race through playful obstacle courses.",status:"planned"},
  {id:"floor",title:"Floor Collapse",description:"Keep moving as the platforms disappear.",status:"planned"},
  {id:"race",title:"Arcade Racing",description:"Race friends around colourful tracks.",status:"planned"},
  {id:"prop",title:"Prop Hunt",description:"Hide in plain sight and find your friends.",status:"planned"},
  {id:"color",title:"Color Panic",description:"Find the matching colour before time runs out.",status:"planned"},
  {id:"sports",title:"Sports Arena",description:"Play quick arcade team sports.",status:"planned"},
  {id:"parkour",title:"Parkour Trials",description:"Challenge your timing and movement.",status:"planned"}
];
export const experiences = Object.freeze(modes.map(Object.freeze));
export const getExperience = id => experiences.find(mode => mode.id === id) ?? null;
export const sections = Object.freeze(["discover","profile","settings"]);
export const resolveSection = hash => sections.includes(String(hash).replace(/^#/,"")) ? String(hash).replace(/^#/,"") : "discover";
export const defaults = Object.freeze({nickname:"",quality:"performance",reducedMotion:false});
export function normalizePreferences(value) {
  const v = value && typeof value === "object" ? value : {};
  return {nickname:typeof v.nickname==="string"?v.nickname.trim().slice(0,16):"",
    quality:["performance","balanced","ultra"].includes(v.quality)?v.quality:defaults.quality,
    reducedMotion:v.reducedMotion===true};
}
export const storageKey = "crossfire.platform.preferences.v1";
export function readPreferences(storage) {
  try { return normalizePreferences(JSON.parse(storage.getItem(storageKey))); }
  catch { return {...defaults}; }
}
export function savePreferences(storage,value) {
  const normalized=normalizePreferences(value);
  try { storage.setItem(storageKey,JSON.stringify(normalized)); return {value:normalized,persisted:true}; }
  catch { return {value:normalized,persisted:false}; }
}
// A future experience provides a loader that resolves to a module with mount(context).
// Mount must synchronously return a cleanup function. Only one module may be mounted at a time.
export function createExperienceHost(context) {
  let cleanup=null, generation=0;
  return {
    async open(loader) {
      const token=++generation;
      if(cleanup){const dispose=cleanup;cleanup=null;dispose();}
      const module=await loader();
      if(token!==generation)return false;
      if(typeof module.mount!=="function")throw new TypeError("Experience must export mount");
      const dispose=module.mount(context);
      if(typeof dispose!=="function")throw new TypeError("Experience must return cleanup");
      if(token!==generation){dispose();return false;}
      cleanup=dispose;return true;
    },
    close(){generation++;if(cleanup){const dispose=cleanup;cleanup=null;dispose();}}
  };
}
