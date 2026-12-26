const $=s=>document.getElementById(s),q=$('q'),out=$('results'),box=$('box'),content=$('content')
let trips=[];try{if(Cloud.open)trips=JSON.parse(localStorage.getItem('atlas-cache')||'[]')}catch{}
let rows=[],names={},features=[],current='CN',regions=[],lookup=[]
let ready=false,intro=false,introUntil=0
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
function go(c,z){ready&&!calm?map.flyTo(c,z,{duration:1.25,easeLinearity:.2}):map.setView(c,z,{animate:false})}
function goBounds(b,o){ready&&!calm?map.flyToBounds(b,{...o,duration:1.25,easeLinearity:.2}):map.fitBounds(b,{...o,animate:false})}
const nice=d=>{let m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(d||'');return m?m[1]+' 年 '+(+m[2])+' 月 '+(+m[3])+' 日':d||''}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const map=L.map('world',{zoomControl:false,preferCanvas:true,zoomSnap:.25,minZoom:0,maxZoom:17,maxBounds:[[-85,-200],[85,200]],maxBoundsViscosity:.8})
map.attributionControl.setPrefix(false);map.attributionControl.addAttribution('Natural Earth · 省界 cn-atlas')
// 手绘风底图：陆地、省份都是矢量色块，不再使用写实地形瓦片
map.createPane('land').style.zIndex=250
const paper=L.canvas({pane:'land',padding:.3})
const SEA='#bde6ee',WARM=['#ffc9b6','#ffdca6','#ffc6d0','#ffd2ad','#fbbfae','#ffe3b8']
let provLayer
const been=()=>trips.filter(t=>!t.wish)
const lit=()=>new Set(been().filter(t=>t.r[1]==='CN').map(t=>t.r[2].slice(0,2)))
const dream=()=>new Set(trips.filter(t=>t.wish&&t.r[1]==='CN').map(t=>t.r[2].slice(0,2)))
function provStyle(f){const k=f.properties.n.slice(0,2),on=lit().has(k),hope=!on&&dream().has(k),i=[...f.properties.n].reduce((a,c)=>a+c.charCodeAt(0),0);return{renderer:paper,interactive:false,color:'#fff',weight:1.4,opacity:.95,fillOpacity:1,fillColor:on?WARM[i%WARM.length]:hope?'#d3ebf6':'#e3efc6',lineJoin:'round'}}
fetch('provinces.json').then(r=>r.json()).then(g=>{provLayer=L.geoJSON(g,{style:provStyle,pane:'land'}).addTo(map)}).catch(()=>{})
mountAtlas(map)
const dots=L.layerGroup().addTo(map),ll=r=>[r[4],r[3]],mobile=()=>innerWidth<761
function focus(k){
 current=k;hide();map.closePopup()
 $('global').classList.toggle('active',!k);$('nation').classList.toggle('active',k==='CN')
 $('areas').textContent=(!k?'选国家':k==='CN'?'选地区':names[k][0])+' ›'
 if(!k)return goBounds([[-54,-179],[77,179]],{})
 if(k!=='CN')needWorld()
 if(k==='CN'){const pts=been().filter(t=>t.r[1]==='CN').map(t=>ll(t.r));if(pts.length>1)return goBounds(pts,mobile()?{paddingTopLeft:[34,96],paddingBottomRight:[34,innerHeight>620?236:60],maxZoom:6.5}:{paddingTopLeft:[innerWidth>1100?430:80,110],paddingBottomRight:[110,90],maxZoom:6.5});return go(mobile()?[30,112]:[34,105],mobile()?3.6:4.4)}
 let f=features.find(x=>x.id===k),n=names[k]
 let bounds=f?L.geoJSON(f).getBounds():null
 if(bounds?.isValid()&&bounds.getEast()-bounds.getWest()<105)goBounds(bounds,{padding:[45,95],maxZoom:10})
 else go([n[3],n[2]],({RU:3,US:4,FR:5,CA:3,NZ:5})[k]||7)
}
function reset(){focus('CN')}
$('home').onclick=$('reset').onclick=$('nation').onclick=reset
$('global').onclick=()=>focus('')
$('areas').onclick=()=>{if(!rows.length)return;if(current)country(current);else{start('选择国家 / 地区');Object.keys(names).sort((a,b)=>names[a][0].localeCompare(names[b][0],'zh')).forEach(k=>item(names[k][0],names[k][1],()=>country(k)))}}
$('plus').onclick=()=>map.zoomIn();$('minus').onclick=()=>map.zoomOut()
map.on('click',()=>hide());reset()
const landscape=[
[32,88,'青藏高原',3],[36.5,83,'昆仑山脉',4],[28.5,86,'喜马拉雅山脉',3],[41.1,110,'阴山山脉',5],[40.2,109,'黄河',6,1],[42.9,84,'天山山脉',3],[39.6,82,'塔里木盆地',4],[38.4,99,'祁连山脉',4],[30.4,106,'四川盆地',4],[34,107,'秦岭',4],[37.3,109,'黄土高原',4],[44,116,'内蒙古高原',4],[49,122,'大兴安岭',4],[42,128,'长白山',4],[25,103,'云贵高原',4],[27.5,98.7,'横断山脉',5],[31,110,'长江',4,1],[35.8,100,'黄河',4,1],[46.8,131,'松花江',5,1],[31,122.7,'东海',5,1],[14,114,'南海',3,1],[36,124,'黄海',4,1],[23.4,112,'珠江',5,1],[46.5,10,'阿尔卑斯山脉',4],[35.5,138.7,'富士山',5],[39,-108,'落基山脉',3],[-21,-68,'安第斯山脉',3],[-3,-61,'亚马孙河',3,1],[20,32,'尼罗河',3,1],[59,60,'乌拉尔山脉',3],[37,14,'地中海',3,1]]
function paint(){
 dots.clearLayers()
 const z=map.getZoom(),used=[],bounds=map.getBounds().pad(.08),point=x=>map.latLngToLayerPoint(x)
 function space(p,w,h){if(used.some(([q,a,b])=>Math.abs(p.x-q.x)<(a+w)/2&&Math.abs(p.y-q.y)<(b+h)/2))return false;used.push([p,w,h]);return true}
 function label(pos,name,fn,cl='place'){
 if(!bounds.contains(pos)||!space(point(pos),name.length*15+18,35))return
 let m=L.marker(pos,{interactive:!!fn,keyboard:!!fn,icon:L.divIcon({className:cl,html:esc(name),iconSize:[120,22]})}).addTo(dots)
 if(fn)m.on('click',fn)
 }
 let groups=[],order=0
 for(let t of trips){
 let loc=ll(t.r);if(!bounds.contains(loc))continue
 let p=point(loc),a=groups.find(x=>x.p.distanceTo(p)<(z<3?44:56))
 if(a)a.items.push(t);else groups.push({loc,p,items:[t]})
 }
 for(let a of groups)space(a.p,58,56)
 for(let {loc,p,items} of groups){
 let t=items.find(i=>!i.wish)||items[0],hope=items.every(i=>i.wish),unique=[...new Set(items.map(i=>i.r[0]))],many=unique.length>1
 let title=unique.join('、'),caption=many?[...new Set(items.map(v=>v.r[2].replace(/自治区|省|市/g,'')))]:[title]
 let txt=caption.length===1&&caption[0].length<=5?caption[0]:''
 let show=txt&&z>=3.4&&space(p.add([0,42]),txt.length*14+18,22),pic=hope?null:gallery(t.r,t)[0],tilt=(t.r[0].charCodeAt(0)%9)-4
 let m=L.marker(loc,{title,icon:L.divIcon({className:'badge'+(many?' group':'')+(hope?' wish':'')+(intro?' drop':''),iconSize:[58,58],iconAnchor:[29,29],html:'<span style="--tilt:'+tilt+'deg;--lag:'+(-(order*.37)%3)+'s'+(intro?';animation-delay:'+(order++*60)+'ms':'')+'"><i>'+(pic?'<img alt="" src="'+esc(pic.thumb)+'">':(hope?'<svg viewBox="0 0 24 24"><path fill="currentColor" d="m12 2.6 2.7 6 6.5.7-4.9 4.4 1.4 6.4-5.7-3.3-5.7 3.3 1.4-6.4L2.8 9.3l6.5-.7Z"/></svg>':'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21C10 19 2 14 2 8a5.4 5.4 0 0 1 10-3 5.4 5.4 0 0 1 10 3c0 6-8 11-10 13Z"/></svg>'))+'</i>'+(many?'<b>'+unique.length+'</b>':'')+'</span>'+(show?'<em>'+esc(txt)+'</em>':'')})}).addTo(dots)
 m.on('click',()=>{hide();AtlasMusic.chime(t.r[0].charCodeAt(0)+items.length);if(many&&z<13)map.fitBounds(items.map(i=>ll(i.r)),{padding:[80,125],maxZoom:Math.min(z+3,14)});else if(items.length===1)edit(t.r,t);else{start(title);items.forEach(i=>item(i.r[0],i.day||'查看记录',()=>{hide();edit(i.r,i)}))}})
 }
 if(z<7.5){
 // 屏幕外还有去过的地方时，给一个一键看全的提示
 {const far=[...new Set(been().filter(t=>!bounds.contains(ll(t.r))).map(t=>t.r[0]))],all=new Set(been().map(t=>t.r[0])).size,pill=$('away')
 pill.hidden=!(ready&&z<=6.6&&far.length&&far.length<all/2)
 if(!pill.hidden)pill.lastChild.textContent=far[0]+(far.length>1?' 等 '+far.length+' 站':'')+'在屏幕外'}
 for(let [y,x,n,min,w] of landscape)if(z>=min+1.65)label([y,x].map((v,i)=>v-(i?0:w?0:.9)),n,null,'geo'+(w?' water':''))
 if(!current||z<3)for(let k of new Set(['CN','US','RU','BR','AU','CA','IN','JP','FR','GB','EG','ZA','AR','ID','MN','KR','KZ',...Object.keys(names)])){
 let n=names[k];if(!n||z<3&&!['CN','US','RU','BR','AU','CA','IN','FR','EG','ZA'].includes(k))continue
 if(z>4&&k==current)continue
 label([n[3],n[2]],n[0],()=>country(k))
 }}
 if(z>=6.5)for(let r of rows){if(used.length>110)break;if(r[1]===current&&bounds.contains(ll(r)))label(ll(r),r[0],()=>edit(r))}
}
// 小装饰：山、浪、鲸鱼、帆船、椰树
const ART={
 peak:'<svg viewBox="0 0 44 30"><path d="M3 28 15 7q2-3 4 0l5 8 3-4q2-3 4 0l10 17Z" fill="#b9d8a8" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M11.5 13 15 7q2-3 4 0l3.2 5.2-2.6 2.2-2.5-2-2.6 2.4Z" fill="#fff"/></svg>',
 wave:'<svg viewBox="0 0 40 16"><path d="M2 6q4.5-5 9 0t9 0 9 0 9 0M8 13q4-4 8 0t8 0 8 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/></svg>',
 whale:'<svg viewBox="0 0 54 34"><path d="M5 20c0-9 8-13 18-13 9 0 15 5 17 11 3-1 5-4 5-8 3 2 6 1 7-1 0 6-3 11-9 13-3 6-10 9-18 9C13 31 5 27 5 20Z" fill="#8ec9e6" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M9 24c5 5 20 6 28-1" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/><circle cx="13" cy="17" r="1.6" fill="#35566b"/><path d="M22 6c-1-3-4-4-6-3M22 6c1-3 4-4 6-3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
 boat:'<svg viewBox="0 0 40 38"><path d="M19 4v22M19 5l12 18H19Z" fill="#fff" stroke="#f3a48a" stroke-width="1.6" stroke-linejoin="round"/><path d="M17 9 8 23h9Z" fill="#ffd9a8" stroke="#f3a48a" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 27h30l-4 7H9Z" fill="#f08f73" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>',
 palm:'<svg viewBox="0 0 36 38"><path d="M17 36c0-9 0-14 2-20" fill="none" stroke="#c9976b" stroke-width="3" stroke-linecap="round"/><path d="M19 16C13 9 6 10 3 14c6-1 10 0 16 2ZM19 16c0-8 6-12 12-11-5 2-8 5-12 11ZM19 16c6-3 12-1 14 4-5-3-9-3-14-4ZM19 16c-5-1-10 2-11 7 4-4 7-5 11-7Z" fill="#9fd08f" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>'
}
const decor=L.layerGroup()
map.createPane('decor').style.zIndex=450;map.getPane('decor').style.pointerEvents='none'
for(const [kind,size,spots] of [
 ['peak',[44,30],[[31.6,87],[33.6,91.5],[30.4,95],[35.8,81],[36.6,87.5],[28.3,86.5],[28.9,91.6],[42.4,81],[43.2,86.5],[38.6,98.5],[37.6,101.5],[33.9,107.5],[27.6,99.6],[29.6,101.6],[49.5,121.5],[47,120],[42.3,127.6],[26.2,104],[27.4,117.6],[46.4,9],[46.6,12],[39.5,-107],[43,-110],[-20,-67.5],[-32,-70],[59,59.6],[35.4,138.7],[43,43]]],
 ['wave',[40,16],[[38.6,119.6],[35.2,122.6],[32.6,124.8],[28.6,123.6],[25.6,121.6],[21.4,118.4],[19.4,114.6],[17.4,110.9],[14,116],[10.6,112.4],[6.4,108.6],[12.6,119.6],[36.6,131.6],[30.6,131],[22.4,126.6],[16.6,127.6],[8.6,104.2],[3.4,106.6],[40,134.6],[26.5,135],[12,88],[5,92],[18,65],[0,80],[30,-40],[0,-25],[35,-150],[10,-140],[-20,-110],[-20,90],[-35,10],[45,-30],[50,160],[20,170],[-10,150]]],
 ['whale',[54,34],[[15.6,113.4],[27.5,128.4],[-8,-125],[42,-38]]],
 ['boat',[40,38],[[33.8,123.4],[21.6,115.6],[4.6,105.4],[36,18]]],
 ['palm',[36,38],[[18.9,109.9],[1.9,103.3],[13.5,100.6],[8,80.6]]]
])for(const [y,x] of spots)L.marker([y,x],{pane:'decor',interactive:false,keyboard:false,icon:L.divIcon({className:'art '+kind,html:ART[kind],iconSize:size})}).addTo(decor)
function dress(){const z=map.getZoom(),on=z>=2.4&&z<8;if(on!==map.hasLayer(decor))on?decor.addTo(map):decor.remove();map.getContainer().style.setProperty('--art',Math.min(1.25,Math.max(.5,.42+z*.13)))}
map.on('zoomend',dress);dress()
map.on('moveend',paint)
function render(){
const b=been(),wishes=trips.length-b.length
$('stats').innerHTML=[['国',new Set(b.map(t=>t.r[1])).size],['省',lit().size],['城',new Set(b.map(t=>t.r.slice(0,3).join('|'))).size],...(wishes?[['想去',wishes]]:[])].map(([n,v])=>'<span><strong>'+v+'</strong>'+n+'</span>').join('')
paint()
}
function locate(r){hide();current=r[1];go(ll(r),11)}

function hide(){document.body.classList.remove("finding");q.blur();out.hidden=true;q.value='';$('clear').hidden=true}
$('clear').onclick=hide
function start(title){document.body.classList.add("finding");out.style.maxHeight='';out.hidden=false;$('clear').hidden=false;out.scrollTop=0;out.replaceChildren();let h=document.createElement('button');h.textContent=title;h.style.fontWeight=700;h.onclick=search;out.append(h)}
function item(n,s,fn){let b=document.createElement('button');b.innerHTML=esc(n)+'<small>'+esc(s)+'</small>';b.onclick=fn;out.append(b)}
function city(r){item(r[0],[names[r[1]][0],r[2]].filter(Boolean).join(' · '),()=>{hide();locate(r);edit(r)})}
function region(k,n){
let a=rows.filter(r=>r[1]==k&&r[2]==n)
start('‹ '+names[k][0]+' / '+n);out.firstChild.onclick=()=>country(k)
goBounds(a.map(ll),{padding:[50,100],maxZoom:9});current=k
a.forEach(city);if(mobile())out.style.maxHeight='29dvh'
}
function country(k){
focus(k);let n=names[k]
start('‹ 世界  /  '+n[0]);out.firstChild.onclick=()=>focus('')
let a=rows.filter(r=>r[1]==k),ns=[...new Set(a.map(r=>r[2]))]
if(ns.length<2||a.length<12)a.forEach(city);else ns.sort((a,b)=>a.localeCompare(b,'zh')).forEach(s=>item(s||n[0],'查看城市 ›',()=>region(k,s)))
item('手动添加城市','填写城市名或微调坐标',()=>{hide();edit(['',k,'',...n.slice(2)])})
}
function search(){
let s=q.value.trim().toLowerCase().replace(/(.+)市$/,'$1');start(s?'搜索结果':'选择目的地')
if(!rows.length){out.firstChild.textContent='正在加载城市…';return}
if(!s){for(let k of ['CN','JP','KR','SG','TH','NL','FR','US'])item(names[k][0],names[k][1],()=>country(k));return}
for(let k in names)if(names[k].slice(0,2).join(' ').toLowerCase().includes(s))item(names[k][0],'国家 / 地区',()=>country(k))
regions.filter(([k,n])=>n.toLowerCase().includes(s)).slice(0,10).forEach(([k,n])=>item(n,names[k][0]+' · 地区',()=>region(k,n)))
let hits=[];for(let i=0;i<rows.length;i++)if(lookup[i].includes(s))hits.push(rows[i])
hits.sort((a,b)=>a[0].length-b[0].length).slice(0,60).forEach(city)
if(out.children.length==1)item('未找到城市','请试试英文名，或选择国家后手动添加',()=>{q.value='';search()})
}
q.oninput=q.onfocus=search;$('find').onclick=$('add').onclick=()=>{needWorld();document.body.classList.add('finding');q.value='';q.focus();search()}
$('close').onclick=()=>box.close()
function commit(){try{localStorage.setItem('atlas-cache',JSON.stringify(trips))}catch{};provLayer?.setStyle(provStyle);render()}
async function sync(btn,work){
 const label=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='保存中…'}
 try{await work();commit();return true}
 catch(e){console.error(e);if(e.status===401){alert('登录已过期，请重新输入口令。');location.reload()}else alert('没有保存上：可能是网络不通，请稍后再试。');return false}
 finally{if(btn?.isConnected){btn.disabled=false;btn.textContent=label}}
}
function formView(r,t,asWish){hide();box.classList.remove('immersive','cityView','album');box.scrollTop=0;
let manual=!r[0]||t?.manual
content.innerHTML='<h2>'+esc(r[0]||'添加城市')+'</h2><p>'+esc(names[r[1]][0]+' '+r[2])+'</p><form id="form">'+(manual?'<label>城市名</label><input required id="town" placeholder="城市名" value="'+esc(r[0])+'"><label>经度、纬度（默认国家中心）</label><input type=number step=any required min=-180 max=180 id=lon value="'+r[3]+'"><input type=number step=any required min=-90 max=90 id=lat value="'+r[4]+'">':'')+'<div class=seg id=kind><button type=button>去过</button><button type=button>想去</button></div><label id=dayLabel>旅行日期（可选）</label><input type=date id=day><label id=noteLabel>一起做了什么？</label><textarea id=note rows=4 maxlength=2000 placeholder="写下想记住的瞬间…"></textarea><button class=primary>'+(t?'保存修改':'点亮这座城市')+'</button>'+(t?'<button type=button id=del>删除</button><button type=button id=again>再记一次</button>':'')+'</form>'
let wish=t?!!t.wish:!!asWish
const kind=()=>{[...$('kind').children].forEach((b,i)=>b.classList.toggle('on',!!i===wish));$('dayLabel').textContent=wish?'打算什么时候去（可选）':'旅行日期（可选）';$('noteLabel').textContent=wish?'想一起去做什么？':'一起做了什么？';$('note').placeholder=wish?'比如：吃一顿火锅、看一场日出…':'写下想记住的瞬间…';content.querySelector('#form .primary').textContent=t?'保存修改':wish?'加入想去清单':'点亮这座城市'}
;[...$('kind').children].forEach((b,i)=>b.onclick=()=>{wish=!!i;kind()});kind()
if(t){$('day').value=t.day;$('note').value=t.note;$('del').onclick=async()=>{if(confirm('删除这次旅行记录？'+(t.photos?.length?'上传的 '+t.photos.length+' 张照片也会一起删除。':''))&&await sync($('del'),async()=>{await Cloud.remove(t.id);await Cloud.erase((t.photos||[]).flatMap(ph=>[ph.p,ph.s])).catch(()=>{});trips=trips.filter(x=>x!==t)}))box.close()};$('again').onclick=()=>formView(r)}
$('form').onsubmit=async e=>{e.preventDefault();let a={r:manual?[$('town').value.trim(),r[1],r[2],+$('lon').value,+$('lat').value]:r,manual:!!manual,day:$('day').value,note:$('note').value,photos:t?.photos||[],wish};if(!a.r[0])return
 if(await sync(e.submitter,async()=>{const row=t?await Cloud.update(t.id,a):await Cloud.add(a);trips=[row,...trips.filter(x=>x!==t)]}))box.close()};box.showModal()
}
const album=()=>[...trips].sort((a,b)=>(a.wish-b.wish)||b.day.localeCompare(a.day))
$('historyBtn').onclick=()=>{hide();box.classList.remove('immersive','cityView');box.classList.add('album')
const places=new Set(been().map(t=>t.r.slice(0,3).join('|'))).size,lands=new Set(been().map(t=>t.r[1])).size
content.innerHTML='<div class=albumHead><div><h2>我们的足迹</h2><small>'+places+' 个目的地 · '+lands+' 个国家 / 地区</small></div><button id=play class=primary><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>放映</button></div><div id=list></div><div class=albumFoot><span>两个人看到的是同一份，改动会自动同步</span><button id=exp>导出备份</button><button id=lock>锁上</button></div>'
if(!trips.length)$('list').innerHTML='<p>还没有足迹。点「记一站」，选一座你们一起去过的城市吧。</p>'
let n=0
let split=false
for(let t of album()){if(t.wish&&!split){split=true;let h=document.createElement('h3');h.textContent='想去的地方';$('list').append(h)}let b=document.createElement('button');b.className='entry'+(t.wish?' wish':'')+(t.wish||gallery(t.r,t).length?'':' bare');b.style.setProperty('--i',n++);let pic=gallery(t.r,t)[0];b.innerHTML=(pic?'<img loading="lazy" alt="" src="'+esc(pic.thumb)+'">':'')+'<span>'+esc(t.r[0])+'<small>'+esc(nice(t.day)||pic?.name||t.note||names[t.r[1]][0])+'</small></span><i>›</i>';b.onclick=()=>{AtlasMusic.chime(t.r[0].charCodeAt(0));locate(t.r);edit(t.r,t)};$('list').append(b)}
$('play').hidden=!been().some(t=>gallery(t.r,t).length);$('play').onclick=screening
$('exp').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(trips)],{type:'application/json'}));a.download='OurAtlas.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('lock').onclick=()=>{if(confirm('锁上地图？下次打开需要重新输入口令。')){Cloud.lock();location.reload()}};box.showModal()
}
names={"AF":["阿富汗","Afghanistan",65,33],"AX":["奥兰群岛","Aland Islands",19.9,60.116667],"AL":["阿尔巴尼亚","Albania",20,41],"DZ":["阿尔及利亚","Algeria",3,28],"AS":["美属萨摩亚","American Samoa",-170,-14.33333333],"AD":["安道尔","Andorra",1.5,42.5],"AO":["安哥拉","Angola",18.5,-12.5],"AI":["安圭拉","Anguilla",-63.16666666,18.25],"AQ":["南极洲","Antarctica",4.48,-74.65],"AG":["安提瓜和巴布达","Antigua And Barbuda",-61.8,17.05],"AR":["阿根廷","Argentina",-64,-34],"AM":["亚美尼亚","Armenia",45,40],"AW":["阿鲁巴","Aruba",-69.96666666,12.5],"AU":["澳大利亚","Australia",133,-27],"AT":["奥地利","Austria",13.33333333,47.33333333],"AZ":["阿塞拜疆","Azerbaijan",47.5,40.5],"BS":["巴哈马","The Bahamas",-76,24.25],"BH":["巴林","Bahrain",50.55,26],"BD":["孟加拉国","Bangladesh",90,24],"BB":["巴巴多斯","Barbados",-59.53333333,13.16666666],"BY":["白俄罗斯","Belarus",28,53],"BE":["比利时","Belgium",4,50.83333333],"BZ":["伯利兹","Belize",-88.75,17.25],"BJ":["贝宁","Benin",2.25,9.5],"BM":["百慕大","Bermuda",-64.75,32.33333333],"BT":["不丹","Bhutan",90.5,27.5],"BO":["玻利维亚","Bolivia",-65,-17],"BA":["波斯尼亚和黑塞哥维那","Bosnia and Herzegovina",18,44],"BW":["博茨瓦纳","Botswana",24,-22],"BV":["布韦岛","Bouvet Island",3.4,-54.43333333],"BR":["巴西","Brazil",-55,-10],"IO":["英属印度洋领地","British Indian Ocean Territory",71.5,-6],"BN":["文莱","Brunei",114.66666666,4.5],"BG":["保加利亚","Bulgaria",25,43],"BF":["布基纳法索","Burkina Faso",-2,13],"BI":["布隆迪","Burundi",30,-3.5],"KH":["柬埔寨","Cambodia",105,13],"CM":["喀麦隆","Cameroon",12,6],"CA":["加拿大","Canada",-95,60],"CV":["佛得角","Cape Verde",-24,16],"KY":["开曼群岛","Cayman Islands",-80.5,19.5],"CF":["中非共和国","Central African Republic",21,7],"TD":["乍得","Chad",19,15],"CL":["智利","Chile",-71,-30],"CN":["中国","China",105,35],"CX":["圣诞岛","Christmas Island",105.66666666,-10.5],"CC":["科科斯（基林）群岛","Cocos (Keeling) Islands",96.83333333,-12.5],"CO":["哥伦比亚","Colombia",-72,4],"KM":["科摩罗","Comoros",44.25,-12.16666666],"CG":["刚果（布）","Congo",15,-1],"CD":["刚果（金）","Democratic Republic of the Congo",25,0],"CK":["库克群岛","Cook Islands",-159.76666666,-21.23333333],"CR":["哥斯达黎加","Costa Rica",-84,10],"CI":["科特迪瓦","Cote D'Ivoire (Ivory Coast)",-5,8],"HR":["克罗地亚","Croatia",15.5,45.16666666],"CU":["古巴","Cuba",-80,21.5],"CY":["塞浦路斯","Cyprus",33,35],"CZ":["捷克","Czech Republic",15.5,49.75],"DK":["丹麦","Denmark",10,56],"DJ":["吉布提","Djibouti",43,11.5],"DM":["多米尼克","Dominica",-61.33333333,15.41666666],"DO":["多米尼加共和国","Dominican Republic",-70.66666666,19],"TL":["东帝汶","East Timor",125.91666666,-8.83333333],"EC":["厄瓜多尔","Ecuador",-77.5,-2],"EG":["埃及","Egypt",30,27],"SV":["萨尔瓦多","El Salvador",-88.91666666,13.83333333],"GQ":["赤道几内亚","Equatorial Guinea",10,2],"ER":["厄立特里亚","Eritrea",39,15],"EE":["爱沙尼亚","Estonia",26,59],"ET":["埃塞俄比亚","Ethiopia",38,8],"FK":["福克兰群岛","Falkland Islands",-59,-51.75],"FO":["法罗群岛","Faroe Islands",-7,62],"FJ":["斐济","Fiji Islands",175,-18],"FI":["芬兰","Finland",26,64],"FR":["法国","France",2,46],"GF":["法属圭亚那","French Guiana",-53,4],"PF":["法属波利尼西亚","French Polynesia",-140,-15],"TF":["法属南部领地","French Southern Territories",69.167,-49.25],"GA":["加蓬","Gabon",11.75,-1],"GM":["冈比亚","The Gambia",-16.56666666,13.46666666],"GE":["格鲁吉亚","Georgia",43.5,42],"DE":["德国","Germany",9,51],"GH":["加纳","Ghana",-2,8],"GI":["直布罗陀","Gibraltar",-5.35,36.13333333],"GR":["希腊","Greece",22,39],"GL":["格陵兰","Greenland",-40,72],"GD":["格林纳达","Grenada",-61.66666666,12.11666666],"GP":["瓜德罗普","Guadeloupe",-61.583333,16.25],"GU":["关岛","Guam",144.78333333,13.46666666],"GT":["危地马拉","Guatemala",-90.25,15.5],"GG":["根西岛","Guernsey and Alderney",-2.58333333,49.46666666],"GN":["几内亚","Guinea",-10,11],"GW":["几内亚比绍","Guinea-Bissau",-15,12],"GY":["圭亚那","Guyana",-59,5],"HT":["海地","Haiti",-72.41666666,19],"HM":["赫德岛和麦克唐纳群岛","Heard Island and McDonald Islands",72.51666666,-53.1],"HN":["洪都拉斯","Honduras",-86.5,15],"HK":["中国香港特别行政区","Hong Kong S.A.R.",114.16666666,22.25],"HU":["匈牙利","Hungary",20,47],"IS":["冰岛","Iceland",-18,65],"IN":["印度","India",77,20],"ID":["印度尼西亚","Indonesia",120,-5],"IR":["伊朗","Iran",53,32],"IQ":["伊拉克","Iraq",44,33],"IE":["爱尔兰","Ireland",-8,53],"IL":["以色列","Israel",34.75,31.5],"IT":["意大利","Italy",12.83333333,42.83333333],"JM":["牙买加","Jamaica",-77.5,18.25],"JP":["日本","Japan",138,36],"JE":["泽西岛","Jersey",-2.16666666,49.25],"JO":["约旦","Jordan",36,31],"KZ":["哈萨克斯坦","Kazakhstan",68,48],"KE":["肯尼亚","Kenya",38,1],"KI":["基里巴斯","Kiribati",173,1.41666666],"KP":["朝鲜","North Korea",127,40],"KR":["韩国","South Korea",127.5,37],"KW":["科威特","Kuwait",45.75,29.5],"KG":["吉尔吉斯斯坦","Kyrgyzstan",75,41],"LA":["老挝","Laos",105,18],"LV":["拉脱维亚","Latvia",25,57],"LB":["黎巴嫩","Lebanon",35.83333333,33.83333333],"LS":["莱索托","Lesotho",28.5,-29.5],"LR":["利比里亚","Liberia",-9.5,6.5],"LY":["利比亚","Libya",17,25],"LI":["列支敦士登","Liechtenstein",9.53333333,47.26666666],"LT":["立陶宛","Lithuania",24,56],"LU":["卢森堡","Luxembourg",6.16666666,49.75],"MO":["中国澳门特别行政区","Macau S.A.R.",113.55,22.16666666],"MK":["北马其顿","Macedonia",22,41.83333333],"MG":["马达加斯加","Madagascar",47,-20],"MW":["马拉维","Malawi",34,-13.5],"MY":["马来西亚","Malaysia",112.5,2.5],"MV":["马尔代夫","Maldives",73,3.25],"ML":["马里","Mali",-4,17],"MT":["马耳他","Malta",14.58333333,35.83333333],"IM":["马恩岛","Man (Isle of)",-4.5,54.25],"MH":["马绍尔群岛","Marshall Islands",168,9],"MQ":["马提尼克","Martinique",-61,14.666667],"MR":["毛里塔尼亚","Mauritania",-12,20],"MU":["毛里求斯","Mauritius",57.55,-20.28333333],"YT":["马约特","Mayotte",45.16666666,-12.83333333],"MX":["墨西哥","Mexico",-102,23],"FM":["密克罗尼西亚","Micronesia",158.25,6.91666666],"MD":["摩尔多瓦","Moldova",29,47],"MC":["摩纳哥","Monaco",7.4,43.73333333],"MN":["蒙古","Mongolia",105,46],"ME":["黑山","Montenegro",19.3,42.5],"MS":["蒙特塞拉特","Montserrat",-62.2,16.75],"MA":["摩洛哥","Morocco",-5,32],"MZ":["莫桑比克","Mozambique",35,-18.25],"MM":["缅甸","Myanmar",98,22],"NA":["纳米比亚","Namibia",17,-22],"NR":["瑙鲁","Nauru",166.91666666,-0.53333333],"NP":["尼泊尔","Nepal",84,28],"BQ":["荷属加勒比区","Bonaire, Sint Eustatius and Saba",-68.266667,12.15],"NL":["荷兰","Netherlands",5.75,52.5],"NC":["新喀里多尼亚","New Caledonia",165.5,-21.5],"NZ":["新西兰","New Zealand",174,-41],"NI":["尼加拉瓜","Nicaragua",-85,13],"NE":["尼日尔","Niger",8,16],"NG":["尼日利亚","Nigeria",8,10],"NU":["纽埃","Niue",-169.86666666,-19.03333333],"NF":["诺福克岛","Norfolk Island",167.95,-29.03333333],"MP":["北马里亚纳群岛","Northern Mariana Islands",145.75,15.2],"NO":["挪威","Norway",10,62],"OM":["阿曼","Oman",57,21],"PK":["巴基斯坦","Pakistan",70,30],"PW":["帕劳","Palau",134.5,7.5],"PS":["巴勒斯坦领土","Palestinian Territory Occupied",35.2,31.9],"PA":["巴拿马","Panama",-80,9],"PG":["巴布亚新几内亚","Papua new Guinea",147,-6],"PY":["巴拉圭","Paraguay",-58,-23],"PE":["秘鲁","Peru",-76,-10],"PH":["菲律宾","Philippines",122,13],"PN":["皮特凯恩群岛","Pitcairn Island",-130.1,-25.06666666],"PL":["波兰","Poland",20,52],"PT":["葡萄牙","Portugal",-8,39.5],"PR":["波多黎各","Puerto Rico",-66.5,18.25],"QA":["卡塔尔","Qatar",51.25,25.5],"RE":["留尼汪","Reunion",55.5,-21.15],"RO":["罗马尼亚","Romania",25,46],"RU":["俄罗斯","Russia",100,60],"RW":["卢旺达","Rwanda",30,-2],"SH":["圣赫勒拿","Saint Helena",-5.7,-15.95],"KN":["圣基茨和尼维斯","Saint Kitts And Nevis",-62.75,17.33333333],"LC":["圣卢西亚","Saint Lucia",-60.96666666,13.88333333],"PM":["圣皮埃尔和密克隆群岛","Saint Pierre and Miquelon",-56.33333333,46.83333333],"VC":["圣文森特和格林纳丁斯","Saint Vincent And The Grenadines",-61.2,13.25],"BL":["圣巴泰勒米","Saint-Barthelemy",-63.41666666,18.5],"MF":["法属圣马丁","Saint-Martin (French part)",-63.95,18.08333333],"WS":["萨摩亚","Samoa",-172.33333333,-13.58333333],"SM":["圣马力诺","San Marino",12.41666666,43.76666666],"ST":["圣多美和普林西比","Sao Tome and Principe",7,1],"SA":["沙特阿拉伯","Saudi Arabia",45,25],"SN":["塞内加尔","Senegal",-14,14],"RS":["塞尔维亚","Serbia",21,44],"SC":["塞舌尔","Seychelles",55.66666666,-4.58333333],"SL":["塞拉利昂","Sierra Leone",-11.5,8.5],"SG":["新加坡","Singapore",103.8,1.36666666],"SK":["斯洛伐克","Slovakia",19.5,48.66666666],"SI":["斯洛文尼亚","Slovenia",14.81666666,46.11666666],"SB":["所罗门群岛","Solomon Islands",159,-8],"SO":["索马里","Somalia",49,10],"ZA":["南非","South Africa",24,-29],"GS":["南乔治亚和南桑威奇群岛","South Georgia",-37,-54.5],"SS":["南苏丹","South Sudan",30,7],"ES":["西班牙","Spain",-4,40],"LK":["斯里兰卡","Sri Lanka",81,7],"SD":["苏丹","Sudan",30,15],"SR":["苏里南","Suriname",-56,4],"SJ":["斯瓦尔巴和扬马延","Svalbard And Jan Mayen Islands",20,78],"SZ":["斯威士兰","Swaziland",31.5,-26.5],"SE":["瑞典","Sweden",15,62],"CH":["瑞士","Switzerland",8,47],"SY":["叙利亚","Syria",38,35],"TW":["台湾","Taiwan",121,23.5],"TJ":["塔吉克斯坦","Tajikistan",71,39],"TZ":["坦桑尼亚","Tanzania",35,-6],"TH":["泰国","Thailand",100,15],"TG":["多哥","Togo",1.16666666,8],"TK":["托克劳","Tokelau",-172,-9],"TO":["汤加","Tonga",-175,-20],"TT":["特立尼达和多巴哥","Trinidad And Tobago",-61,11],"TN":["突尼斯","Tunisia",9,34],"TR":["土耳其","Turkey",35,39],"TM":["土库曼斯坦","Turkmenistan",60,40],"TC":["特克斯和凯科斯群岛","Turks And Caicos Islands",-71.58333333,21.75],"TV":["图瓦卢","Tuvalu",178,-8],"UG":["乌干达","Uganda",32,1],"UA":["乌克兰","Ukraine",32,49],"AE":["阿拉伯联合酋长国","United Arab Emirates",54,24],"GB":["英国","United Kingdom",-2,54],"US":["美国","United States",-97,38],"UM":["美国本土外小岛屿","United States Minor Outlying Islands",0,0],"UY":["乌拉圭","Uruguay",-56,-33],"UZ":["乌兹别克斯坦","Uzbekistan",64,41],"VU":["瓦努阿图","Vanuatu",167,-16],"VA":["梵蒂冈","Vatican City State (Holy See)",12.45,41.9],"VE":["委内瑞拉","Venezuela",-66,8],"VN":["越南","Vietnam",107.83333333,16.16666666],"VG":["英属维尔京群岛","Virgin Islands (British)",-64.62305,18.431383],"VI":["美属维尔京群岛","Virgin Islands (US)",-64.93,18.34],"WF":["瓦利斯和富图纳","Wallis And Futuna Islands",-176.2,-13.3],"EH":["西撒哈拉","Western Sahara",-13,24.5],"YE":["也门","Yemen",48,15],"ZM":["赞比亚","Zambia",30,-15],"ZW":["津巴布韦","Zimbabwe",30,-20],"XK":["科索沃","Kosovo",20.3403035,42.5612909],"CW":["库拉索","Curaçao",-68.933333,12.116667],"SX":["荷属圣马丁","Sint Maarten (Dutch part)",-63.05,18.033333]};rows=[["庐山", "CN", "江西省", 115.98, 29.56, "Lushan"], ["合肥", "CN", "安徽省", 117.283042, 31.86119], ["芜湖", "CN", "安徽省", 118.376451, 31.326319], ["蚌埠", "CN", "安徽省", 117.363228, 32.939667], ["淮南", "CN", "安徽省", 117.018329, 32.647574], ["马鞍山", "CN", "安徽省", 118.507906, 31.689362], ["淮北", "CN", "安徽省", 116.794664, 33.971707], ["铜陵", "CN", "安徽省", 117.816576, 30.929935], ["安庆", "CN", "安徽省", 117.043551, 30.50883], ["黄山", "CN", "安徽省", 118.317325, 29.709239], ["滁州", "CN", "安徽省", 118.316264, 32.303627], ["阜阳", "CN", "安徽省", 115.819729, 32.896969], ["宿州", "CN", "安徽省", 116.984084, 33.633891], ["六安", "CN", "安徽省", 116.507676, 31.752889], ["亳州", "CN", "安徽省", 115.782939, 33.869338], ["池州", "CN", "安徽省", 117.489157, 30.656037], ["宣城", "CN", "安徽省", 118.757995, 30.945667], ["福州", "CN", "福建省", 119.306239, 26.075302], ["厦门", "CN", "福建省", 118.11022, 24.490474], ["莆田", "CN", "福建省", 119.007558, 25.431011], ["三明", "CN", "福建省", 117.635001, 26.265444], ["泉州", "CN", "福建省", 118.589421, 24.908853], ["漳州", "CN", "福建省", 117.661801, 24.510897], ["南平", "CN", "福建省", 118.178459, 26.635627], ["龙岩", "CN", "福建省", 117.02978, 25.091603], ["宁德", "CN", "福建省", 119.527082, 26.65924], ["兰州", "CN", "甘肃省", 103.823557, 36.058039], ["嘉峪关", "CN", "甘肃省", 98.277304, 39.786529], ["金昌", "CN", "甘肃省", 102.187888, 38.514238], ["白银", "CN", "甘肃省", 104.173606, 36.54568], ["天水", "CN", "甘肃省", 105.724998, 34.578529], ["武威", "CN", "甘肃省", 102.634697, 37.929996], ["张掖", "CN", "甘肃省", 100.455472, 38.932897], ["平凉", "CN", "甘肃省", 106.684691, 35.54279], ["酒泉", "CN", "甘肃省", 98.510795, 39.744023], ["庆阳", "CN", "甘肃省", 107.638372, 35.734218], ["定西", "CN", "甘肃省", 104.626294, 35.579578], ["陇南", "CN", "甘肃省", 104.929379, 33.388598], ["临夏", "CN", "甘肃省", 103.212006, 35.599446], ["甘南", "CN", "甘肃省", 102.911008, 34.986354], ["广州", "CN", "广东省", 113.280637, 23.125178], ["韶关", "CN", "广东省", 113.591544, 24.801322], ["深圳", "CN", "广东省", 114.085947, 22.547], ["珠海", "CN", "广东省", 113.553986, 22.224979], ["汕头", "CN", "广东省", 116.708463, 23.37102], ["佛山", "CN", "广东省", 113.122717, 23.028762], ["江门", "CN", "广东省", 113.094942, 22.590431], ["湛江", "CN", "广东省", 110.364977, 21.274898], ["茂名", "CN", "广东省", 110.919229, 21.659751], ["肇庆", "CN", "广东省", 112.472529, 23.051546], ["惠州", "CN", "广东省", 114.412599, 23.079404], ["梅州", "CN", "广东省", 116.117582, 24.299112], ["汕尾", "CN", "广东省", 115.364238, 22.774485], ["河源", "CN", "广东省", 114.697802, 23.746266], ["阳江", "CN", "广东省", 111.975107, 21.859222], ["清远", "CN", "广东省", 113.051227, 23.685022], ["东莞", "CN", "广东省", 113.746262, 23.046237], ["中山", "CN", "广东省", 113.382391, 22.521113], ["潮州", "CN", "广东省", 116.632301, 23.661701], ["揭阳", "CN", "广东省", 116.355733, 23.543778], ["云浮", "CN", "广东省", 112.044439, 22.929801], ["南宁", "CN", "广西壮族自治区", 108.320004, 22.82402], ["柳州", "CN", "广西壮族自治区", 109.411703, 24.314617], ["桂林", "CN", "广西壮族自治区", 110.299121, 25.274215], ["梧州", "CN", "广西壮族自治区", 111.297604, 23.474803], ["北海", "CN", "广西壮族自治区", 109.119254, 21.473343], ["防城港", "CN", "广西壮族自治区", 108.345478, 21.614631], ["钦州", "CN", "广西壮族自治区", 108.624175, 21.967127], ["贵港", "CN", "广西壮族自治区", 109.602146, 23.0936], ["玉林", "CN", "广西壮族自治区", 110.154393, 22.63136], ["百色", "CN", "广西壮族自治区", 106.616285, 23.897742], ["贺州", "CN", "广西壮族自治区", 111.552056, 24.414141], ["河池", "CN", "广西壮族自治区", 108.062105, 24.695899], ["来宾", "CN", "广西壮族自治区", 109.229772, 23.733766], ["崇左", "CN", "广西壮族自治区", 107.353926, 22.404108], ["贵阳", "CN", "贵州省", 106.713478, 26.578343], ["六盘水", "CN", "贵州省", 104.846743, 26.584643], ["遵义", "CN", "贵州省", 106.937265, 27.706626], ["安顺", "CN", "贵州省", 105.932188, 26.245544], ["铜仁", "CN", "贵州省", 109.191555, 27.718346], ["黔西南", "CN", "贵州省", 104.897971, 25.08812], ["毕节", "CN", "贵州省", 105.28501, 27.301693], ["黔东南", "CN", "贵州省", 107.977488, 26.583352], ["黔南", "CN", "贵州省", 107.517156, 26.258219], ["海口", "CN", "海南省", 110.33119, 20.031971], ["三亚", "CN", "海南省", 109.508268, 18.247872], ["五指山", "CN", "海南省", 109.516662, 18.776921], ["琼海", "CN", "海南省", 110.466785, 19.246011], ["儋州", "CN", "海南省", 109.576782, 19.517486], ["文昌", "CN", "海南省", 110.753975, 19.612986], ["万宁", "CN", "海南省", 110.388793, 18.796216], ["东方", "CN", "海南省", 108.653789, 19.10198], ["定安县", "CN", "海南省", 110.349235, 19.684966], ["屯昌县", "CN", "海南省", 110.102773, 19.362916], ["澄迈县", "CN", "海南省", 110.007147, 19.737095], ["临高县", "CN", "海南省", 109.687697, 19.908293], ["白沙", "CN", "海南省", 109.452606, 19.224584], ["昌江", "CN", "海南省", 109.053351, 19.260968], ["乐东", "CN", "海南省", 109.175444, 18.74758], ["陵水", "CN", "海南省", 110.037218, 18.505006], ["保亭", "CN", "海南省", 109.70245, 18.636371], ["琼中", "CN", "海南省", 109.839996, 19.03557], ["石家庄", "CN", "河北省", 114.502461, 38.045474], ["唐山", "CN", "河北省", 118.175393, 39.635113], ["秦皇岛", "CN", "河北省", 119.586579, 39.942531], ["邯郸", "CN", "河北省", 114.490686, 36.612273], ["邢台", "CN", "河北省", 114.508851, 37.0682], ["保定", "CN", "河北省", 115.482331, 38.867657], ["张家口", "CN", "河北省", 114.884091, 40.811901], ["承德", "CN", "河北省", 117.939152, 40.976204], ["沧州", "CN", "河北省", 116.857461, 38.310582], ["廊坊", "CN", "河北省", 116.704441, 39.523927], ["衡水", "CN", "河北省", 115.665993, 37.735097], ["哈尔滨", "CN", "黑龙江省", 126.642464, 45.756967], ["齐齐哈尔", "CN", "黑龙江省", 123.95792, 47.342081], ["鸡西", "CN", "黑龙江省", 130.975966, 45.300046], ["鹤岗", "CN", "黑龙江省", 130.277487, 47.332085], ["双鸭山", "CN", "黑龙江省", 131.157304, 46.643442], ["大庆", "CN", "黑龙江省", 125.11272, 46.590734], ["伊春", "CN", "黑龙江省", 128.899396, 47.724775], ["佳木斯", "CN", "黑龙江省", 130.361634, 46.809606], ["七台河", "CN", "黑龙江省", 131.015584, 45.771266], ["牡丹江", "CN", "黑龙江省", 129.618602, 44.582962], ["黑河", "CN", "黑龙江省", 127.499023, 50.249585], ["绥化", "CN", "黑龙江省", 126.99293, 46.637393], ["大兴安岭", "CN", "黑龙江省", 124.711526, 52.335262], ["郑州", "CN", "河南省", 113.665412, 34.757975], ["开封", "CN", "河南省", 114.341447, 34.797049], ["洛阳", "CN", "河南省", 112.434468, 34.663041], ["平顶山", "CN", "河南省", 113.307718, 33.735241], ["安阳", "CN", "河南省", 114.352482, 36.103442], ["鹤壁", "CN", "河南省", 114.295444, 35.748236], ["新乡", "CN", "河南省", 113.883991, 35.302616], ["焦作", "CN", "河南省", 113.238266, 35.23904], ["濮阳", "CN", "河南省", 115.041299, 35.768234], ["许昌", "CN", "河南省", 113.826063, 34.022956], ["漯河", "CN", "河南省", 114.026405, 33.575855], ["三门峡", "CN", "河南省", 111.194099, 34.777338], ["南阳", "CN", "河南省", 112.540918, 32.999082], ["商丘", "CN", "河南省", 115.650497, 34.437054], ["信阳", "CN", "河南省", 114.075031, 32.123274], ["周口", "CN", "河南省", 114.649653, 33.620357], ["驻马店", "CN", "河南省", 114.024736, 32.980169], ["济源", "CN", "河南省", 112.590047, 35.090378], ["武汉", "CN", "湖北省", 114.298572, 30.584355], ["黄石", "CN", "湖北省", 115.077048, 30.220074], ["十堰", "CN", "湖北省", 110.787916, 32.646907], ["宜昌", "CN", "湖北省", 111.290843, 30.702636], ["襄阳", "CN", "湖北省", 112.144146, 32.042426], ["鄂州", "CN", "湖北省", 114.890593, 30.396536], ["荆门", "CN", "湖北省", 112.204251, 31.03542], ["孝感", "CN", "湖北省", 113.926655, 30.926423], ["荆州", "CN", "湖北省", 112.23813, 30.326857], ["黄冈", "CN", "湖北省", 114.879365, 30.447711], ["咸宁", "CN", "湖北省", 114.328963, 29.832798], ["随州", "CN", "湖北省", 113.37377, 31.717497], ["恩施", "CN", "湖北省", 109.48699, 30.283114], ["仙桃", "CN", "湖北省", 113.453974, 30.364953], ["潜江", "CN", "湖北省", 112.896866, 30.421215], ["天门", "CN", "湖北省", 113.165862, 30.653061], ["神农架", "CN", "湖北省", 110.671525, 31.744449], ["长沙", "CN", "湖南省", 112.982279, 28.19409], ["株洲", "CN", "湖南省", 113.151737, 27.835806], ["湘潭", "CN", "湖南省", 112.944052, 27.82973], ["衡阳", "CN", "湖南省", 112.607693, 26.900358], ["邵阳", "CN", "湖南省", 111.46923, 27.237842], ["岳阳", "CN", "湖南省", 113.132855, 29.37029], ["常德", "CN", "湖南省", 111.691347, 29.040225], ["张家界", "CN", "湖南省", 110.479921, 29.127401], ["益阳", "CN", "湖南省", 112.355042, 28.570066], ["郴州", "CN", "湖南省", 113.032067, 25.793589], ["永州", "CN", "湖南省", 111.608019, 26.434516], ["怀化", "CN", "湖南省", 109.97824, 27.550082], ["娄底", "CN", "湖南省", 112.008497, 27.728136], ["湘西", "CN", "湖南省", 109.739735, 28.314296], ["南京", "CN", "江苏省", 118.767413, 32.041544], ["无锡", "CN", "江苏省", 120.301663, 31.574729], ["徐州", "CN", "江苏省", 117.184811, 34.261792], ["常州", "CN", "江苏省", 119.946973, 31.772752], ["苏州", "CN", "江苏省", 120.619585, 31.299379], ["南通", "CN", "江苏省", 120.864608, 32.016212], ["连云港", "CN", "江苏省", 119.178821, 34.600018], ["淮安", "CN", "江苏省", 119.021265, 33.597506], ["盐城", "CN", "江苏省", 120.139998, 33.377631], ["扬州", "CN", "江苏省", 119.421003, 32.393159], ["镇江", "CN", "江苏省", 119.452753, 32.204402], ["泰州", "CN", "江苏省", 119.915176, 32.484882], ["宿迁", "CN", "江苏省", 118.275162, 33.963008], ["南昌", "CN", "江西省", 115.892151, 28.676493], ["景德镇", "CN", "江西省", 117.214664, 29.29256], ["萍乡", "CN", "江西省", 113.852186, 27.622946], ["九江", "CN", "江西省", 115.992811, 29.712034], ["新余", "CN", "江西省", 114.930835, 27.810834], ["鹰潭", "CN", "江西省", 117.033838, 28.238638], ["赣州", "CN", "江西省", 114.940278, 25.85097], ["吉安", "CN", "江西省", 114.986373, 27.111699], ["宜春", "CN", "江西省", 114.391136, 27.8043], ["抚州", "CN", "江西省", 116.358351, 27.98385], ["上饶", "CN", "江西省", 117.971185, 28.44442], ["长春", "CN", "吉林省", 125.3245, 43.886841], ["吉林", "CN", "吉林省", 126.55302, 43.843577], ["四平", "CN", "吉林省", 124.370785, 43.170344], ["辽源", "CN", "吉林省", 125.145349, 42.902692], ["通化", "CN", "吉林省", 125.936501, 41.721177], ["白山", "CN", "吉林省", 126.427839, 41.942505], ["松原", "CN", "吉林省", 124.823608, 45.118243], ["白城", "CN", "吉林省", 122.841114, 45.619026], ["延边", "CN", "吉林省", 129.513228, 42.904823], ["沈阳", "CN", "辽宁省", 123.429096, 41.796767], ["大连", "CN", "辽宁省", 121.618622, 38.91459], ["鞍山", "CN", "辽宁省", 122.995632, 41.110626], ["抚顺", "CN", "辽宁省", 123.921109, 41.875956], ["本溪", "CN", "辽宁省", 123.770519, 41.297909], ["丹东", "CN", "辽宁省", 124.383044, 40.124296], ["锦州", "CN", "辽宁省", 121.135742, 41.119269], ["营口", "CN", "辽宁省", 122.235151, 40.667432], ["阜新", "CN", "辽宁省", 121.648962, 42.011796], ["辽阳", "CN", "辽宁省", 123.18152, 41.269402], ["盘锦", "CN", "辽宁省", 122.06957, 41.124484], ["铁岭", "CN", "辽宁省", 123.844279, 42.290585], ["朝阳", "CN", "辽宁省", 120.451176, 41.576758], ["葫芦岛", "CN", "辽宁省", 120.856394, 40.755572], ["呼和浩特", "CN", "内蒙古自治区", 111.670801, 40.818311], ["包头", "CN", "内蒙古自治区", 109.840405, 40.658168], ["乌海", "CN", "内蒙古自治区", 106.825563, 39.673734], ["赤峰", "CN", "内蒙古自治区", 118.956806, 42.275317], ["通辽", "CN", "内蒙古自治区", 122.263119, 43.617429], ["鄂尔多斯", "CN", "内蒙古自治区", 109.99029, 39.817179], ["呼伦贝尔", "CN", "内蒙古自治区", 119.758168, 49.215333], ["巴彦淖尔", "CN", "内蒙古自治区", 107.416959, 40.757402], ["乌兰察布", "CN", "内蒙古自治区", 113.114543, 41.034126], ["兴安盟", "CN", "内蒙古自治区", 122.070317, 46.076268], ["锡林郭勒盟", "CN", "内蒙古自治区", 116.090996, 43.944018], ["阿拉善盟", "CN", "内蒙古自治区", 105.706422, 38.844814], ["银川", "CN", "宁夏回族自治区", 106.278179, 38.46637], ["石嘴山", "CN", "宁夏回族自治区", 106.376173, 39.01333], ["吴忠", "CN", "宁夏回族自治区", 106.199409, 37.986165], ["固原", "CN", "宁夏回族自治区", 106.285241, 36.004561], ["中卫", "CN", "宁夏回族自治区", 105.189568, 37.514951], ["西宁", "CN", "青海省", 101.778916, 36.623178], ["海东", "CN", "青海省", 102.10327, 36.502916], ["海北", "CN", "青海省", 100.901059, 36.959435], ["黄南", "CN", "青海省", 102.019988, 35.517744], ["海南", "CN", "青海省", 100.619542, 36.280353], ["果洛", "CN", "青海省", 100.242143, 34.4736], ["玉树", "CN", "青海省", 97.008522, 33.004049], ["海西", "CN", "青海省", 97.370785, 37.374663], ["济南", "CN", "山东省", 117.000923, 36.675807], ["青岛", "CN", "山东省", 120.355173, 36.082982], ["淄博", "CN", "山东省", 118.047648, 36.814939], ["枣庄", "CN", "山东省", 117.557964, 34.856424], ["东营", "CN", "山东省", 118.66471, 37.434564], ["烟台", "CN", "山东省", 121.391382, 37.539297], ["潍坊", "CN", "山东省", 119.107078, 36.70925], ["济宁", "CN", "山东省", 116.587245, 35.415393], ["泰安", "CN", "山东省", 117.129063, 36.194968], ["威海", "CN", "山东省", 122.116394, 37.509691], ["日照", "CN", "山东省", 119.461208, 35.428588], ["莱芜", "CN", "山东省", 117.677736, 36.214397], ["临沂", "CN", "山东省", 118.326443, 35.065282], ["德州", "CN", "山东省", 116.307428, 37.453968], ["聊城", "CN", "山东省", 115.980367, 36.456013], ["滨州", "CN", "山东省", 118.016974, 37.383542], ["菏泽", "CN", "山东省", 115.469381, 35.246531], ["太原", "CN", "山西省", 112.549248, 37.857014], ["大同", "CN", "山西省", 113.295259, 40.09031], ["阳泉", "CN", "山西省", 113.583285, 37.861188], ["长治", "CN", "山西省", 113.113556, 36.191112], ["晋城", "CN", "山西省", 112.851274, 35.497553], ["朔州", "CN", "山西省", 112.433387, 39.331261], ["晋中", "CN", "山西省", 112.736465, 37.696495], ["运城", "CN", "山西省", 111.003957, 35.022778], ["忻州", "CN", "山西省", 112.733538, 38.41769], ["临汾", "CN", "山西省", 111.517973, 36.08415], ["吕梁", "CN", "山西省", 111.134335, 37.524366], ["西安", "CN", "陕西省", 108.948024, 34.263161], ["铜川", "CN", "陕西省", 108.979608, 34.916582], ["宝鸡", "CN", "陕西省", 107.14487, 34.369315], ["咸阳", "CN", "陕西省", 108.705117, 34.333439], ["渭南", "CN", "陕西省", 109.502882, 34.499381], ["延安", "CN", "陕西省", 109.49081, 36.596537], ["汉中", "CN", "陕西省", 107.028621, 33.077668], ["榆林", "CN", "陕西省", 109.741193, 38.290162], ["安康", "CN", "陕西省", 109.029273, 32.6903], ["商洛", "CN", "陕西省", 109.939776, 33.868319], ["成都", "CN", "四川省", 104.065735, 30.659462], ["自贡", "CN", "四川省", 104.773447, 29.352765], ["攀枝花", "CN", "四川省", 101.716007, 26.580446], ["泸州", "CN", "四川省", 105.443348, 28.889138], ["德阳", "CN", "四川省", 104.398651, 31.127991], ["绵阳", "CN", "四川省", 104.741722, 31.46402], ["广元", "CN", "四川省", 105.829757, 32.433668], ["遂宁", "CN", "四川省", 105.571331, 30.513311], ["内江", "CN", "四川省", 105.066138, 29.58708], ["乐山", "CN", "四川省", 103.761263, 29.582024], ["南充", "CN", "四川省", 106.082974, 30.795281], ["眉山", "CN", "四川省", 103.831788, 30.048318], ["宜宾", "CN", "四川省", 104.630825, 28.760189], ["广安", "CN", "四川省", 106.633369, 30.456398], ["达州", "CN", "四川省", 107.502262, 31.209484], ["雅安", "CN", "四川省", 103.001033, 29.987722], ["巴中", "CN", "四川省", 106.753669, 31.858809], ["资阳", "CN", "四川省", 104.641917, 30.122211], ["阿坝", "CN", "四川省", 102.221374, 31.899792], ["甘孜", "CN", "四川省", 101.963815, 30.050663], ["凉山", "CN", "四川省", 102.258746, 27.886762], ["乌鲁木齐", "CN", "新疆维吾尔自治区", 87.617733, 43.792818], ["克拉玛依", "CN", "新疆维吾尔自治区", 84.873946, 45.595886], ["吐鲁番", "CN", "新疆维吾尔自治区", 89.184078, 42.947613], ["哈密", "CN", "新疆维吾尔自治区", 93.51316, 42.833248], ["昌吉", "CN", "新疆维吾尔自治区", 87.304012, 44.014577], ["博尔塔拉", "CN", "新疆维吾尔自治区", 82.074778, 44.903258], ["巴音郭楞", "CN", "新疆维吾尔自治区", 86.150969, 41.768552], ["阿克苏", "CN", "新疆维吾尔自治区", 80.265068, 41.170712], ["克孜勒苏", "CN", "新疆维吾尔自治区", 76.172825, 39.713431], ["喀什", "CN", "新疆维吾尔自治区", 75.989138, 39.467664], ["和田", "CN", "新疆维吾尔自治区", 79.92533, 37.110687], ["伊犁", "CN", "新疆维吾尔自治区", 81.317946, 43.92186], ["塔城", "CN", "新疆维吾尔自治区", 82.985732, 46.746301], ["阿勒泰", "CN", "新疆维吾尔自治区", 88.13963, 47.848393], ["石河子", "CN", "新疆维吾尔自治区", 86.041075, 44.305886], ["阿拉尔", "CN", "新疆维吾尔自治区", 81.285884, 40.541914], ["图木舒克", "CN", "新疆维吾尔自治区", 79.077978, 39.867316], ["五家渠", "CN", "新疆维吾尔自治区", 87.526884, 44.167401], ["北屯", "CN", "新疆维吾尔自治区", 87.824932, 47.353177], ["铁门关", "CN", "新疆维吾尔自治区", 85.501218, 41.827251], ["双河", "CN", "新疆维吾尔自治区", 82.353656, 44.840524], ["拉萨", "CN", "西藏自治区", 91.132212, 29.660361], ["昌都", "CN", "西藏自治区", 97.178452, 31.136875], ["山南", "CN", "西藏自治区", 91.766529, 29.236023], ["日喀则", "CN", "西藏自治区", 88.885148, 29.267519], ["那曲", "CN", "西藏自治区", 92.060214, 31.476004], ["阿里", "CN", "西藏自治区", 80.105498, 32.503187], ["林芝", "CN", "西藏自治区", 94.362348, 29.654693], ["昆明", "CN", "云南省", 102.712251, 25.040609], ["曲靖", "CN", "云南省", 103.797851, 25.501557], ["玉溪", "CN", "云南省", 102.543907, 24.350461], ["保山", "CN", "云南省", 99.167133, 25.111802], ["昭通", "CN", "云南省", 103.717216, 27.336999], ["丽江", "CN", "云南省", 100.233026, 26.872108], ["普洱", "CN", "云南省", 100.972344, 22.777321], ["临沧", "CN", "云南省", 100.08697, 23.886567], ["楚雄", "CN", "云南省", 101.546046, 25.041988], ["红河", "CN", "云南省", 103.384182, 23.366775], ["文山", "CN", "云南省", 104.24401, 23.36951], ["西双版纳", "CN", "云南省", 100.797941, 22.001724], ["大理", "CN", "云南省", 100.225668, 25.589449], ["德宏", "CN", "云南省", 98.578363, 24.436694], ["怒江", "CN", "云南省", 98.854304, 25.850949], ["迪庆", "CN", "云南省", 99.706463, 27.826853], ["杭州", "CN", "浙江省", 120.153576, 30.287459], ["宁波", "CN", "浙江省", 121.549792, 29.868388], ["温州", "CN", "浙江省", 120.672111, 28.000575], ["嘉兴", "CN", "浙江省", 120.750865, 30.762653], ["湖州", "CN", "浙江省", 120.102398, 30.867198], ["绍兴", "CN", "浙江省", 120.582112, 29.997117], ["金华", "CN", "浙江省", 119.649506, 29.089524], ["衢州", "CN", "浙江省", 118.87263, 28.941708], ["舟山", "CN", "浙江省", 122.106863, 30.016028], ["台州", "CN", "浙江省", 121.428599, 28.661378], ["丽水", "CN", "浙江省", 119.921786, 28.451993], ["台湾", "CN", "台湾", 121.509062, 25.044332], ["北京", "CN", "北京市", 116.405285, 39.904989], ["天津", "CN", "天津市", 117.190182, 39.125596], ["上海", "CN", "上海市", 121.472644, 31.231706], ["重庆", "CN", "重庆市", 106.504962, 29.533155], ["香港", "CN", "香港", 114.173355, 22.320048], ["澳门", "CN", "澳门", 113.54909, 22.198951], ["新加坡", "SG", "Central Singapore Community Development Council", 103.8501, 1.2897, "Singapore"], ["Woodlands", "SG", "North West Community Development Council", 103.7888, 1.438, ""]];
function indexPlaces(){
 regions=[...new Map(rows.filter(r=>r[2]).map(r=>[r[1]+r[2],[r[1],r[2]]])).values()]
 lookup=rows.map(r=>(r[0]+' '+(r[5]||'')).toLowerCase())
}
indexPlaces();focus('CN');render()
// 全球城市表有 8MB，用到时才下载（搜索、切到别的国家）；国内城市已内置
let world=null
function needWorld(){return world=world||fetch('rows.json').then(r=>r.json()).then(a=>{rows=a;indexPlaces();paint();if(document.activeElement===q)search()}).catch(()=>{world=null})}
fetch('features.json').then(r=>r.json()).then(a=>{features=a;
// 跨越 180° 经线的轮廓（俄罗斯、斐济等）接回同一侧，避免横贯地图的描边
for(const f of features){const g=f.geometry,polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;let lo=180,hi=-180;for(const p of polys)for(const [x] of p[0]){if(x<lo)lo=x;if(x>hi)hi=x}
 if(hi-lo>300)for(const p of polys)for(const ring of p)for(const c of ring)if(c[0]<0)c[0]+=360}
L.geoJSON(features,{pane:'land',style:{renderer:paper,interactive:false,color:'#fff',weight:7,opacity:.9,fill:false,lineJoin:'round'}}).addTo(map).bringToBack()
L.geoJSON(features,{pane:'land',style:{renderer:paper,weight:1,color:'#f7f0da',opacity:1,fillColor:'#f7f0da',fillOpacity:1},onEachFeature:(f,l)=>l.on('click',e=>{if(!out.hidden){hide();return}if(names[f.id]&&map.getZoom()<8)country(f.id)})}).addTo(map);provLayer?.bringToFront()
}).catch(e=>{q.placeholder='无法加载城市，请刷新';console.error(e)})
function softenEdges(){
 const side=map.options.crs.scale(map.getZoom()),m=map.latLngToContainerPoint([0,0]),x=m.x-side/2,y=m.y-side/2
 const tint='linear-gradient(to right,'+SEA+' '+(x-1)+'px,transparent '+(x+side*.055)+'px, transparent '+(x+side*.945)+'px,'+SEA+' '+(x+side-1)+'px),linear-gradient(to bottom,'+SEA+' '+(y+1)+'px,transparent '+(y+side*.09)+'px,transparent '+(y+side*.91)+'px,'+SEA+' '+(y+side-1)+'px)'
 document.querySelector('.mist').style.setProperty('--edges',tint)
}
map.on('moveend resize',softenEdges);softenEdges()

const card=$('card')
$('grip').onclick=()=>card.classList.toggle('compact')
let y0
card.addEventListener('touchstart',e=>y0=e.touches[0].clientY,{passive:true})
card.addEventListener('touchend',e=>{let dy=e.changedTouches[0].clientY-y0;if(Math.abs(dy)>25)card.classList.toggle('compact',dy>0)},{passive:true})
for(const el of document.querySelectorAll('.glass,.primary')){
 function gleam(e){let b=el.getBoundingClientRect();el.style.setProperty('--gx',((e.clientX-b.left)/b.width)*100+'%');el.style.setProperty('--gy',((e.clientY-b.top)/b.height)*100+'%')}
 el.addEventListener('pointerdown',gleam)
 el.addEventListener('pointermove',gleam)
 el.addEventListener('pointerleave',()=>{el.style.removeProperty('--gx');el.style.removeProperty('--gy')})
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
// 一站的全部照片：自己上传的排在前面，其后是内置的风景照
function gallery(r,t){
 const own=(t?.photos||[]).map(ph=>({own:true,ph,full:Cloud.url(ph.p),thumb:Cloud.url(ph.s)||Cloud.url(ph.p),name:''})).filter(x=>x.full)
 const stock=(pictures(r)||[]).map(p=>({...p,full:'views/'+p.key+'.webp',thumb:'views/'+p.key+'-sm.webp'}))
 return [...own,...stock]
}
function pictures(r){
 if(!['CN','SG'].includes(r[1]))return
 const key=r[0].replace(/市$/,'')
 return Object.hasOwn(photos,key)?photos[key]:null
}
function edit(r,t){
 const record=t||trips.find(v=>v.r[1]===r[1]&&v.r[0]===r[0])
 const album=gallery(r,record)
 if(!album.length&&!record)return formView(r,t)
 hide()
 let index=0
 box.classList.remove('album');box.classList.add('cityView')
 content.innerHTML='<div class="hero"><button id="photoOpen" aria-label="查看完整照片"><img id="heroImage" alt=""></button><div class="scene"><small id="where"></small><h2></h2><div id="caption"></div></div><div id="dots"></div><button id="swap" aria-label="下一张"></button></div><div class="memo"><div id="credits"></div><p id="memory"></p><div class="actions"><button id="write" class="primary"></button><button id="addPhoto">添加照片</button><input type=file id=photoFile accept="image/*" multiple hidden><button id="fly">在地图上看</button></div></div>'
 $('where').textContent=r[1]==='SG'?'SINGAPORE':[r[2],names[r[1]][0]].filter(Boolean).join('   /   ')
 content.querySelector('h2').textContent=r[0]
 $('memory').replaceChildren();if(record?.day){let d=document.createElement('time');d.textContent=nice(record.day);$('memory').append(d)}
 if(record?.note)$('memory').append(record.note)
 $('memory').hidden=!$('memory').textContent
 $('write').textContent=record?(record.wish?'编辑':record.note?'编辑回忆':'写下回忆'):'记一站'
 if(record?.wish){const b=document.createElement('button');b.textContent='去过啦';b.onclick=async()=>{let row;if(await sync(b,async()=>{row=await Cloud.update(record.id,{...record,wish:false});trips=trips.map(x=>x===record?row:x)})){AtlasMusic.chime(3);edit(row.r,row)}};$('write').after(b);$('where').textContent='想去  ·  '+$('where').textContent}
 if(!record){const b=document.createElement('button');b.textContent='想去';b.onclick=()=>formView(r,null,true);$('write').after(b)}
 $('write').onclick=()=>formView(r,record)
 $('addPhoto').hidden=!record
 $('addPhoto').onclick=()=>$('photoFile').click()
 $('photoFile').onchange=async e=>{
 const files=[...e.target.files].slice(0,12),btn=$('addPhoto'),added=[];if(!files.length)return
 btn.disabled=true
 try{
 for(let i=0;i<files.length;i++){
 btn.textContent='上传中 '+(i+1)+' / '+files.length
 const key=record.id+'/'+Date.now().toString(36)+i,ph={p:key+'.jpg',s:key+'-sm.jpg'}
 await Cloud.upload(ph.p,await shrink(files[i],1800,.84));await Cloud.upload(ph.s,await shrink(files[i],480,.78));added.push(ph)
 }
 }catch(err){console.error(err);alert(err.status===401?'登录已过期，请刷新后重新输入口令。':'有照片没传上去：可能是网络不通，或这张图片的格式浏览器打不开。')}
 if(added.length){
 const next={...record,photos:[...added,...(record.photos||[])]}
 try{const row=await Cloud.update(record.id,next);await Cloud.sign(row.photos.flatMap(ph=>[ph.p,ph.s]));trips=trips.map(x=>x===record?row:x);commit();if(box.open)return edit(row.r,row)}catch(err){console.error(err);alert('照片已上传，但没能记到这一站上，请再试一次。')}
 }
 if(btn.isConnected){btn.disabled=false;btn.textContent='添加照片'}
 }
 $('fly').onclick=()=>{box.close();locate(r)}
 const img=$('heroImage'),hero=content.querySelector('.hero')
 function display(){
 const pic=album[index]
 hero.classList.toggle('empty',!pic);img.hidden=!pic
 if(!pic){$('caption').textContent=record?.wish?'想和你一起去的地方':'还没有照片，点「添加照片」放一张你们的吧';$('caption').className='bare';$('swap').hidden=true;$('credits').innerHTML='';return}
 const src=pic.full
 if(img.getAttribute('src')){hero.style.backgroundImage='url("'+img.getAttribute('src')+'")';img.classList.add('swap');void img.offsetWidth;img.classList.remove('swap')}
 img.src=src
 img.alt=r[0]+(pic.name?' · '+pic.name:'')
 $('caption').textContent=pic.name||'我们拍的';$('caption').className=''
 $('swap').textContent=(index+1)+' / '+album.length+'　›'
 $('swap').hidden=album.length<2
 $('dots').innerHTML=album.length>1?album.map((_,i)=>'<b'+(i===index?' class=on':'')+'></b>').join(''):''
 if(pic.own){$('credits').innerHTML='<button id="dropPhoto">删除这张照片</button>';$('dropPhoto').onclick=async()=>{if(!confirm('删除这张照片？'))return
 const next={...record,photos:record.photos.filter(x=>x!==pic.ph)};let row
 if(await sync($('dropPhoto'),async()=>{row=await Cloud.update(record.id,next);await Cloud.erase([pic.ph.p,pic.ph.s]).catch(()=>{});trips=trips.map(x=>x===record?row:x)}))edit(row.r,row)}}
 else $('credits').innerHTML='<a target="_blank" rel="noopener noreferrer" href="'+esc(pic.url)+'">摄影 · '+esc(pic.author)+'</a>　<a target="_blank" rel="noopener noreferrer" href="'+esc(pic.link)+'">'+esc(pic.lic)+'</a><small>Wikimedia Commons · 已缩放并转为 WebP</small>'
 }
 let startX=0,startY=0,block=0
 function turn(step){if(album.length<2)return;index=(index+step+album.length)%album.length;let pre=new Image();pre.onload=pre.onerror=()=>{if(box.open&&content.contains(img))display()};pre.src=album[index].full}
 const next=()=>turn(1)
 $('swap').onclick=next
 box.onkeydown=e=>{if(box.classList.contains('cityView')&&(e.key==='ArrowRight'||e.key==='ArrowLeft'))turn(e.key==='ArrowRight'?1:-1)}
 $('photoOpen').ontouchstart=e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY}
 $('photoOpen').ontouchend=e=>{let dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-startY)){block=Date.now()+400;turn(dx<0?1:-1)}}
 $('photoOpen').onclick=()=>{if(Date.now()>block&&album.length)box.classList.toggle('immersive')}
 if(album[1])new Image().src=album[1].full
 display();if(!box.open)box.showModal();box.scrollTop=0
}
box.addEventListener('close',()=>{if(!box.open)box.classList.remove('cityView','immersive','album')})
$('close').onclick=()=>{if(box.classList.contains('immersive'))box.classList.remove('immersive');else box.close()}

// ───── 数字滚动 ─────
function countUp(){
 for(const el of document.querySelectorAll('#stats strong')){
 const end=+el.textContent,t0=performance.now();if(!end||calm)continue
 const step=now=>{const k=Math.min(1,(now-t0)/1300);el.textContent=Math.round(end*(1-(1-k)**3));if(k<1)requestAnimationFrame(step)}
 el.textContent=0;requestAnimationFrame(step)
 }
}
// ───── 音乐 ─────
let wantSound=true
try{wantSound=localStorage.getItem('atlas-sound')!=='0'}catch{}
AtlasMusic.onchange(on=>{$('sound').classList.toggle('on',on);$('sound').setAttribute('aria-pressed',on);$('sound').title=on?'关闭音乐':'播放音乐《山海》'})
$('sound').onclick=()=>AtlasMusic.toggle()
// ───── 封面 ─────
{
 const veil=$('veil'),sw=$('veilSound')
 const paintSwitch=()=>{sw.classList.toggle('on',wantSound);sw.setAttribute('aria-checked',wantSound)}
 paintSwitch()
 sw.onclick=()=>{wantSound=!wantSound;paintSwitch();try{localStorage.setItem('atlas-sound',wantSound?'1':'0')}catch{}}
 const tally=()=>{$('tally').innerHTML=trips.length?'<b>'+new Set(been().map(t=>t.r.slice(0,3).join('|'))).size+'</b>个目的地　·　<b>'+new Set(been().map(t=>t.r[1])).size+'</b>个国家 / 地区':'&nbsp;'}
 const pw=$('pw'),hint=$('gateHint'),btn=$('enter');let fresh=0
 const ask=msg=>{pw.hidden=false;hint.textContent=msg||'';btn.disabled=false;btn.textContent='翻开地图';if(msg){veil.classList.remove('shake');void veil.offsetWidth;veil.classList.add('shake')}}
 tally();if(Cloud.open)pw.hidden=true
 async function load(){
 trips=await Cloud.list()
 // 这台设备上以前只存在本地的记录，第一次登录时并进云端
 if(!localStorage.getItem('atlas-merged')){
 let old=[];try{old=JSON.parse(localStorage.getItem('atlas-v1')||'[]')}catch{}
 for(const o of old){
 if(!Array.isArray(o.r)||typeof o.r[0]!=='string')continue
 const twin=trips.find(t=>t.r[0]===o.r[0]&&t.r[1]===o.r[1])
 if(twin&&(o.note||o.day)&&!twin.note&&!twin.day){const row=await Cloud.update(twin.id,{...twin,day:o.day||'',note:o.note||''});trips=trips.map(x=>x===twin?row:x)}
 else if(!twin)trips.unshift(await Cloud.add({r:o.r,day:o.day||'',note:o.note||'',manual:!!o.manual,photos:[]}))
 }
 try{localStorage.setItem('atlas-merged','1')}catch{}
 }
 await Cloud.sign(trips.flatMap(t=>(t.photos||[]).flatMap(ph=>[ph.p,ph.s]))).catch(()=>{})
 commit();fresh=Date.now()
 }
 // 回到页面时拉一次对方的新改动
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Cloud.open&&!veil.isConnected&&!box.open&&!cine.classList.contains('open')&&Date.now()-fresh>60000){fresh=Date.now();load().catch(()=>{})}})
 $('gate').onsubmit=async e=>{
 e.preventDefault();if(btn.disabled)return
 if(wantSound)AtlasMusic.start()
 btn.disabled=true;btn.textContent='正在打开…';hint.textContent=''
 try{
 if(!Cloud.open){if(!pw.value)return ask('请输入口令');await Cloud.unlock(pw.value)}
 pw.value=''
 await load()
 }catch(err){
 console.error(err)
 if(!Cloud.open||err.status===401)return ask(err.status===400?'口令不对，再试一次':err.status===429?'试得太频繁了，过一会儿再来':err.status?'登录已过期，请重新输入口令':'连不上服务器，检查一下网络')
 if(!trips.length)return ask('连不上服务器，检查一下网络')
 }
 focus('CN');tally()
 veil.classList.add('gone');document.body.classList.remove('sealed')
 introUntil=Date.now()+2600;intro=true;paint();intro=false;countUp()
 setTimeout(()=>veil.remove(),1400)
 }
}
// 上传前在浏览器里压缩照片
async function shrink(file,max,q){
 let src;try{src=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{src=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(file)})}
 const k=Math.min(1,max/Math.max(src.width,src.height)),c=document.createElement('canvas');c.width=Math.round(src.width*k);c.height=Math.round(src.height*k)
 c.getContext('2d').drawImage(src,0,0,c.width,c.height);src.close?.()
 return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('encode')),'image/jpeg',q))
}
// ───── 放映 ─────
const cine=$('cinema'),slides=[...cine.querySelectorAll('.slide')]
let reel=[],frame=0,flip=0,reelTimer=0,barAnim
const HOLD=6500
function screening(){
 const seen=new Set();reel=[]
 for(const t of album()){const k=t.r[1]+t.r[0];if(t.wish||seen.has(k))continue;seen.add(k);for(const p of gallery(t.r,t))reel.push({t,p})}
 if(!reel.length)return
 box.close();slides.forEach(s=>s.classList.remove('on'));cine.classList.add('open');cine.setAttribute('aria-hidden',false);frame=-1;project(1)
}
function project(step){
 clearTimeout(reelTimer);frame+=step
 if(frame>=reel.length)return curtain()
 if(frame<0)frame=0
 const {t,p}=reel[frame],src=p.full,pre=new Image(),at=frame
 pre.onload=pre.onerror=()=>{
 if(at!==frame||!cine.classList.contains('open'))return
 const s=slides[flip^=1];s.querySelector('img').src=src;s.querySelector('.bg').style.backgroundImage='url("'+p.thumb+'"),url("'+src+'")'
 slides[flip^1].classList.remove('on');s.classList.remove('on');void s.offsetWidth;s.classList.add('on')
 $('cineText').innerHTML='<small>'+esc(t.r[1]==='SG'?'SINGAPORE':t.r[2]+'  /  '+names[t.r[1]][0])+'</small><h3>'+esc(t.r[0])+'</h3><p>'+esc([p.name||(p.own?'我们拍的':''),nice(t.day)].filter(Boolean).join('　·　'))+'</p>'+(p.own?'':'<em>摄影 · '+esc(p.author)+' · '+esc(p.lic)+' · Wikimedia Commons</em>')
 $('cineCount').textContent=String(frame+1).padStart(2,'0')+' / '+reel.length
 barAnim?.cancel();barAnim=$('cineBar').firstChild.animate([{width:'0'},{width:'100%'}],{duration:HOLD,fill:'forwards'})
 AtlasMusic.chime(frame)
 reelTimer=setTimeout(()=>project(1),HOLD)
 if(reel[frame+1])new Image().src=reel[frame+1].p.full
 }
 pre.src=src
}
function curtain(){clearTimeout(reelTimer);barAnim?.cancel();cine.classList.remove('open');cine.setAttribute('aria-hidden',true);reel=[]}
cine.onclick=e=>{if(e.target.closest('#cineClose'))return curtain();project(e.clientX<innerWidth*.3?-1:1)}
document.addEventListener('keydown',e=>{if(!cine.classList.contains('open'))return;if(e.key==='Escape')curtain();else if(e.key==='ArrowRight'||e.key===' ')project(1);else if(e.key==='ArrowLeft')project(-1)})
$('away').onclick=()=>goBounds(been().map(t=>ll(t.r)),mobile()?{paddingTopLeft:[40,100],paddingBottomRight:[40,240]}:{paddingTopLeft:[innerWidth>1100?430:80,110],paddingBottomRight:[110,90]})
ready=true
