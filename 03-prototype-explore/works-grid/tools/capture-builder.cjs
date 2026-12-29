// The builder, photographed: the real prototype (agentic-demo/ch-agentic-AI, `npm run dev`, port 5173),
// in a fresh browser, panned and zoomed with its own controls. Nothing in it is changed.
// node capture-builder.cjs <out dir>  → builder.png, builder-flow.png (then encode.cjs)
const OUT = require('path').resolve(process.argv[2] || '.');
const {chromium}=require('/Users/yankunwang/ai-shopping/marketing/node_modules/playwright-core');
(async()=>{const b=await chromium.launch();
const tf=p=>p.evaluate(()=>{const m=document.querySelector('.react-flow__viewport').style.transform.match(/-?[\d.]+/g).map(Number);return m});
// at: where the node at flow point `from` should land on screen
const run=async(name,{w,h,z,from,at,select,palette=true})=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:3});const p=await c.newPage();
await p.goto('http://localhost:5173/workflow-designer/clone-user-settings',{waitUntil:'domcontentloaded'});await p.waitForSelector('.react-flow__node');await p.waitForTimeout(2500);
await p.getByLabel('Close properties panel').first().click();await p.waitForTimeout(300);
if(!palette){await p.getByLabel('Collapse activity pane').first().click();await p.waitForTimeout(400)}
let [x,y,s]=await tf(p);
while(s<z*0.92){await p.getByLabel('Zoom in').first().click();await p.waitForTimeout(320);const t=(await tf(p))[2];if(t===s)break;s=t}
while(s>z*1.1){await p.getByLabel('Zoom out').first().click();await p.waitForTimeout(320);const t=(await tf(p))[2];if(t===s)break;s=t}
const goal=t=>[at[0]-from[0]*t[2]-t[0],at[1]-from[1]*t[2]-t[1]];
for(let k=0;k<14;k++){const t=await tf(p);let [dx,dy]=goal(t);if(Math.abs(dx)<1&&Math.abs(dy)<1)break;dx=Math.max(-420,Math.min(420,dx));dy=Math.max(-160,Math.min(160,dy));
 // start on bare canvas
 const st=await p.evaluate(([dx])=>{for(let yy=150;yy<innerHeight-160;yy+=25)for(let xx=dx<0?innerWidth-30:360;xx>340&&xx<innerWidth-20;xx+=dx<0?-40:40){const e=document.elementFromPoint(xx,yy);if(e&&e.classList.contains('react-flow__pane'))return[xx,yy]}return null},[dx]);
 await p.mouse.move(...st);await p.mouse.down();await p.mouse.move(st[0]+dx/2,st[1]+dy/2,{steps:4});await p.mouse.move(st[0]+dx,st[1]+dy,{steps:4});await p.waitForTimeout(60);await p.mouse.up();await p.waitForTimeout(80)}
if(select){const q=await p.evaluate(t=>{const n=[...document.querySelectorAll('.react-flow__node')].find(n=>n.textContent.includes(t));const r=n.getBoundingClientRect();return[r.x+r.width*.6,r.y+16]},select);await p.mouse.click(...q);await p.waitForTimeout(600);const xx=p.getByLabel('Close properties panel').first();if(await xx.count()){await xx.click();await p.waitForTimeout(400)}}
await p.mouse.move(4,h-4);await p.waitForTimeout(500);
console.log(name,(await tf(p)).join(' '));await p.screenshot({path:`${OUT}/${name}.png`});await c.close()};
await Promise.all([
 run('builder',{w:1440,h:960,z:0.83,from:[1216,120],at:[356,138],select:'Copy supported settings'}),
 run('builder-flow',{w:1440,h:960,z:1,from:[1216,120],at:[78,138],select:'Copy supported settings',palette:false}),
]);await b.close()})();
