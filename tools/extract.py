import json
from playwright.sync_api import sync_playwright
out={}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader'])
    for lang in ['en','fr']:
        pg=b.new_page(); pg.route('**/space/explain.html*', lambda r: r.fulfill(body=open('/home/claude/space/docs/explain.html').read().replace('function kits() {','window.__X={KIT,GO,PHO,VID,get fr(){return fr}};\nfunction kits() {',1), content_type='text/html')); pg.add_init_script(f"try{{localStorage.setItem('ss_lang','{lang}')}}catch(e){{}}")
        pg.goto(f'http://localhost:8767/space/explain.html?lang={lang}'); pg.wait_for_timeout(2500)
        d=pg.evaluate("""()=>{ const ids=[...document.querySelectorAll('main section[id], section[id]')].map(s=>s.id).filter(i=>document.querySelector('#'+i+' .kit')||['seasons','moon','stars','hole','inside','volcano','quake','moons','eclipse','comet','rings','lightyear','exoplanet','orbit'].includes(i));
          const {KIT,GO,PHO,VID}=window.__X; const fr=window.__X.fr; const K=KIT(); const r={};
          for(const id of [...new Set(ids)]){ const s=document.getElementById(id); const h=s.querySelector('h2'), p=s.querySelector('p.lead')||s.querySelector('h2+p');
            r[id]={h:h?.textContent.trim(), p:p?.textContent.trim(), k:K[id]||null, go:GO[id]||null, pho:PHO[id]||null, vid:VID[id]?[VID[id][0], fr?VID[id][2]:VID[id][1], VID[id][3], fr?VID[id][5]:VID[id][4]]:null,
              text:[...s.querySelectorAll('.wrap > p, .wrap .note, .wrap figcaption')].map(e=>e.textContent.trim()).filter(t=>t.length>40).slice(0,6)}; }
          return {order:ids, L:r, title:document.title, intro:document.getElementById('intro')?.textContent}; }""")
        out[lang]=d; pg.close()
    b.close()
json.dump(out, open('/home/claude/build/lessons.json','w'), ensure_ascii=False, indent=1)
print(out['en']['order']); print(json.dumps(out['fr']['L']['hole'], ensure_ascii=False)[:900])
