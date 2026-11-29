import {experiences,sections,resolveSection,readPreferences,savePreferences} from "./core.js";
const byId=id=>document.getElementById(id);
let storage;try{storage=window.localStorage;}catch{}
let preferences=readPreferences(storage);
const profile=byId("profile-form"),settings=byId("settings-form");
function fill(){profile.elements.nickname.value=preferences.nickname;settings.elements.quality.value=preferences.quality;settings.elements.reducedMotion.checked=preferences.reducedMotion;}
function save(next){const result=savePreferences(storage,next);preferences=result.value;fill();byId("status").textContent=result.persisted?"Saved on this device.":"Saved for this visit only; browser storage is unavailable.";}
profile.addEventListener("submit",e=>{e.preventDefault();save({...preferences,nickname:profile.elements.nickname.value});});
settings.addEventListener("submit",e=>{e.preventDefault();save({...preferences,quality:settings.elements.quality.value,reducedMotion:settings.elements.reducedMotion.checked});});
function element(tag,text,className){const node=document.createElement(tag);if(text)node.textContent=text;if(className)node.className=className;return node;}
for(const mode of experiences){
  const card=element("article",null,"card");
  card.append(element("span",mode.status==="available"?"Available":"In development","tag"),element("h2",mode.title),element("p",mode.description));
  if(mode.status==="available"){const a=element("a","Open experience","action");a.href=mode.href;card.append(a);}
  else {const b=element("button","Coming soon");b.type="button";b.disabled=true;card.append(b);}
  byId("cards").append(card);
}
function route(){const section=resolveSection(location.hash);for(const id of sections)byId(id).hidden=id!==section;for(const a of document.querySelectorAll("nav a")){if(a.hash==="#"+section)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");}byId("status").textContent="";}
window.addEventListener("hashchange",route);fill();route();
