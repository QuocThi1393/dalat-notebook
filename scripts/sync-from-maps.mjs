// Tạm: tìm định dạng gọi đúng để đọc danh sách "Want to go" công khai của chủ repo
const H={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36','Accept-Language':'vi-VN,vi;q=0.9,en;q=0.8'};
const r=await fetch('https://maps.app.goo.gl/pYQRpzhp3ZhPBeAY8',{headers:H});const h=await r.text();
console.log('PROBE url',r.status,r.url.slice(0,200),h.length);
const id=r.url.match(/!2s([A-Za-z0-9_-]{15,})!3e/)?.[1]||'qtFm5N2Bqs__NCGe7Z_MI7P1lt9y_Q';
const inHtml=[...h.matchAll(/[^"']*entitylist\/getlist[^"']*/g)].map(m=>m[0].replace(/&amp;/g,'&'));
inHtml.forEach(x=>console.log('PROBE html',x.slice(0,400)));
const c=[...inHtml.slice(0,1).map(x=>new URL(x,'https://www.google.com').href),...['!1m4!1sID!2e1!3m1!1e1!2e2!3e2!4i500!16b1','!1m1!1sID!2e2!3e2!4i500!16b1'].map(p=>'https://www.google.com/maps/preview/entitylist/getlist?authuser=0&hl=vi&gl=vn&pb='+p.replace('ID',id))];
for(const u of c){const q=await fetch(u,{headers:H});const t=await q.text();let n,s;try{const j=JSON.parse(t.replace(/^\)\]\}'\s*/,''));n=j?.[0]?.[8]?.length;s=JSON.stringify(j?.[0]?.[8]?.[0]).slice(0,500)}catch{}console.log('PROBE try',q.status,t.length,'items',n,u.slice(60,330));if(n)console.log('PROBE item',s)}
