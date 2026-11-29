# PaperGame test bot (needs: pip install playwright; python -m playwright install chromium)
# Run from the repo root:  python3 tools/bots/stuck.py ...   (see the usage line below)
import pathlib
INDEX_URL = (pathlib.Path(__file__).resolve().parents[2] / "index.html").as_uri()
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"]); pg = await b.new_page(viewport={"width":960,"height":640})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(INDEX_URL); await pg.wait_for_timeout(1500)
        E = lambda js: pg.evaluate(js)
        tot={}
        for sec in ['notebook','sewer','town','prison','necrotery']:
            for lvl in range(2):
                await E(f"GAME_CONFIG.debug.startSection='{sec}'; (game.scene.getScenes(true)[0]).scene.start('GameScene',{{weapons:['sword']}}); 0"); await pg.wait_for_timeout(1300)
                await E("window.s=game.scene.getScene('GameScene'); window.P=s.players[0]; GAME_CONFIG.debug.god=true; 0")
                n = await E("s.map.rooms.length")
                for i in range(n):
                    t = await E(f"(()=>{{ const r=s.map.rooms[{i}]; if (r.type!=='normal' && r.type!=='exit') return null; s.enterRoom(r,'left'); return r.type }})()")
                    if not t: continue
                    await pg.wait_for_timeout(1600)
                    r = await E("""(()=>{ const out=[]; const R=s.rooms;
                       for (const e of s.enemies.group.getChildren()) { if (!e.active || (e.def&&e.def.ghost)) continue;
                         if (e.x<0||e.y<0||e.x>R.W||e.y>R.H) out.push(['outside', e.typeId, Math.round(e.x), Math.round(e.y)]);
                         else if (R.solidAt(e.x, e.y)) out.push(['inWall', e.typeId, Math.round(e.x), Math.round(e.y), s.room.section||s.room.prisonLayout||'']); }
                       if (P.sprite.x<0||P.sprite.y<0||P.sprite.x>R.W||P.sprite.y>R.H||R.solidAt(P.sprite.x,P.sprite.y)) out.push(['PLAYER stuck', Math.round(P.sprite.x), Math.round(P.sprite.y), s.room.cols+'x'+s.room.rows]);
                       for (const e of s.enemies.group.getChildren()) if (e.active) s.hitEnemy(e,1e6,1,0,0,0,P,'melee');
                       return out })()""")
                    if r:
                        for x in r: tot.setdefault(sec,[]).append(x)
        for k,v in tot.items(): print(k, len(v), v[:8])
        print("ERRS", errs[:5]); await b.close()
asyncio.run(main())
