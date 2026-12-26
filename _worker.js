const SB="https://sisuyylxmizltomiuufs.supabase.co";
const KEY="sb_publishable_ri0o5elRpeXJTZTBlGTA0A_1uJhVI8Q";
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function rpc(name,body){const r=await fetch(SB+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+KEY,"Content-Type":"application/json"},body:JSON.stringify(body)});if(!r.ok)return null;return r.json();}
export default{async fetch(request,env){
 const url=new URL(request.url),origin=url.origin;
 if(url.pathname==="/robots.txt")return new Response("User-agent: *\nAllow: /\nSitemap: "+origin+"/sitemap.xml\n",{headers:{"content-type":"text/plain"}});
 if(url.pathname==="/sitemap.xml"){
  let urls=[origin+"/"];
  const rows=await rpc("list_public_institutions",{});
  (rows||[]).forEach(x=>{if(x.slug)urls.push(origin+"/i/"+x.slug);});
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>"<url><loc>"+u+"</loc></url>").join("\n")+"\n</urlset>",{headers:{"content-type":"application/xml;charset=utf-8","cache-control":"public,max-age=3600"}});
 }
 const m=url.pathname.match(/^\/i\/([a-z0-9-]+)\/?$/i);
 if(m){
  const slug=m[1].toLowerCase();
  const id=await rpc("resolve_admission_slug",{p_slug:slug});
  if(!id)return new Response("প্রতিষ্ঠান পাওয়া যায়নি",{status:404,headers:{"content-type":"text/html;charset=utf-8"}});
  const rows=await rpc("get_admission_institution",{p_id:id});
  const i=Array.isArray(rows)?rows[0]:rows;
  if(!i)return new Response("প্রতিষ্ঠান পাওয়া যায়নি",{status:404,headers:{"content-type":"text/html;charset=utf-8"}});
  const addr=[i.address,i.upazila,i.district,i.division].filter(Boolean).join(", ");
  const desc=esc(i.name_bn)+" — অনলাইনে ভর্তি আবেদন করুন। "+esc(addr)+(i.mobile?" যোগাযোগ: "+esc(i.mobile):"");
  const ld={"@context":"https://schema.org","@type":"EducationalOrganization",name:i.name_bn,alternateName:i.name_en||undefined,address:addr||undefined,telephone:i.mobile||undefined,url:origin+"/i/"+slug,logo:i.logo_url||undefined};
  const html=`<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(i.name_bn)} — অনলাইন ভর্তি আবেদন | ONLINE ADMISSION</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${origin}/i/${esc(slug)}">
<meta property="og:title" content="${esc(i.name_bn)} — ভর্তি চলছে">
<meta property="og:description" content="${desc}"><meta property="og:type" content="website">${i.logo_url?`<meta property="og:image" content="${esc(i.logo_url)}">`:""}
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,"\\u003c")}<\/script>
<style>body{font-family:system-ui,sans-serif;margin:0;background:#f3f7f4;color:#123}main{max-width:640px;margin:auto;padding:32px 20px;text-align:center}img{width:120px;height:120px;object-fit:contain}h1{color:#046c3c;font-size:30px}.btn{display:inline-block;background:#046c3c;color:#fff;padding:16px 34px;border-radius:14px;text-decoration:none;font-size:20px;font-weight:700;margin-top:18px}p{font-size:17px;line-height:1.7}small{color:#567}</style></head>
<body><main>${i.logo_url?`<img src="${esc(i.logo_url)}" alt="${esc(i.name_bn)} লোগো">`:""}
<h1>${esc(i.name_bn)}</h1>${i.name_en?`<p>${esc(i.name_en)}</p>`:""}
${addr?`<p>📍 ${esc(addr)}</p>`:""}${i.mobile?`<p>📞 <a href="tel:${esc(i.mobile)}">${esc(i.mobile)}</a></p>`:""}
<p>এই প্রতিষ্ঠানে অনলাইনে ভর্তি আবেদন করা যাচ্ছে।</p>
<a class="btn" href="${origin}/?a=${encodeURIComponent(slug)}">✍️ অনলাইনে ভর্তি আবেদন করুন</a>
<p><small>Powered by ONLINE ADMISSION</small></p></main></body></html>`;
  return new Response(html,{headers:{"content-type":"text/html;charset=utf-8","cache-control":"public,max-age=3600"}});
 }
 return env.ASSETS.fetch(request);
}};
