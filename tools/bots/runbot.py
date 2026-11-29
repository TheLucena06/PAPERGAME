# PaperGame test bot (needs: pip install playwright; python -m playwright install chromium)
# Run from the repo root:  python3 tools/bots/runbot.py ...   (see the usage line below)
import pathlib
INDEX_URL = (pathlib.Path(__file__).resolve().parents[2] / "index.html").as_uri()
import asyncio, sys, json
from playwright.async_api import async_playwright
# Plays whole runs: clears every room (kills enemies), steps on the hatch, buys something in shops,
# picks buffs and paths, kills bosses. Reports page errors, stuck rooms and the furthest point reached.
async def main(path, kit_weapon, mobile):
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":960,"height":640}, has_touch=mobile, is_mobile=mobile)
        pg = await ctx.new_page()
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)+" | "+((e.stack or "").split("\n")[1].strip() if e.stack and "\n" in e.stack else "")))
        await pg.goto(INDEX_URL); await pg.wait_for_timeout(1500)
        async def E(js):
            try: return await pg.evaluate(js)
            except Exception as ex:
                log.append(("evalerr", str(ex).split("\n")[0][:160])); return None
        log=[]
        await E(f"GAME_CONFIG.debug.startSection=null; GAME_CONFIG.debug.testSection=null; GAME_CONFIG.debug.bossNow=false; game.scene.getScene('MainMenuScene').scene.start('GameScene',{{weapons:['{kit_weapon}']}}); 0")
        await pg.wait_for_timeout(1500)
        await E("window.s=game.scene.getScene('GameScene'); window.P=s.players[0]; GAME_CONFIG.debug.god=true; 0")
        last=None; stuck=0
        for it in range(900):
            st = await E("""(()=>{ const s=game.scene.getScene('GameScene'); if(!s||!s.scene.isActive()) return {over:true, scenes: game.scene.getScenes(true).map(x=>x.scene.key)};
              window.s=s; window.P=s.players[0];
              return {mode:s.mode, stage: s.run && s.run.stageId, step: s.run && s.run.step, lvl: s.level, room: s.room && s.room.type, cleared: s.room && s.room.cleared,
                      alive: s.enemies.countActive(), boss: s.boss.active, hatch: s.rooms.hatchActive, arena: !!s.arena, sub: s.stage().name, coins: s.team.coins} })()""")
            if st is None: await pg.wait_for_timeout(300); continue
            if st.get('over'): log.append(("scene", st)); break
            key=(st['stage'],st['step'],st['room'],st['mode'],st['alive'],st['cleared'],st['hatch'])
            stuck = stuck+1 if key==last else 0; last=key
            if stuck>40: log.append(("STUCK", st)); break
            m=st['mode']
            if m=='shop':
                await E("""(()=>{ const sh=s.shop; try { const o=sh.offers.find(o=>!o.sold); if (o && s.team.coins >= ShopLogic.price(o)) ShopLogic.buy(s.team, P, o); } catch(e){} sh.close(); sh.cb.onDone(); })()""")
            elif m=='buffs':
                await E("(()=>{ const mn=s.menu; const id=mn.choices[0][0]; P.buffs.push(id && id.id || id); P.recalcStats(); mn.close(); mn.onDone(); })()")
            elif m=='path':
                await E(f"(()=>{{ const mn=s.menu; const opts=mn.options||RUN_PLAN.stages[s.run.stageNum]; mn.pick(opts.indexOf('{path}')!==-1 ? '{path}' : opts[0]); }})()")
            elif m=='play':
                await E("""(()=>{
                  for (const e of s.enemies.group.getChildren()) if (e.active && !(e.def && e.def.boss && e.state==='intro')) { e.invulnMs=0; s.hitEnemy(e, 1e6, 1,0,0,0,P,'melee'); }
                  for (const bm of [s.boss, s.minorWorms]) for (const w of (bm.worms||[]).slice()) for (const g of w.segs.slice()) { g.surfaced=true; bm.damage(g, 1e7, P, 'melee'); }
                  if (s.arena && s.arena.kind==='survival') s.arena.msLeft = Math.min(s.arena.msLeft, 50);
                  if (s.rooms.hatchActive && s.room.cleared) { const h=s.rooms.hatch; P.sprite.body.reset(h.x, h.y); s.rooms.hatchArmed=true; s.onHatch(); return; }
                  // go to the next room that isn't cleared yet (exit last)
                  if (s.room.cleared || s.room.type==='start') {
                    const rs=s.map.rooms.filter(r=>!r.cleared && r!==s.room && r.type!=='exit');
                    const nx = rs.find(r=>r.type==='normal'||r.type==='arena') || rs[0] || s.map.rooms.find(r=>r.type==='exit' && r!==s.room) ;
                    if (nx) { nx.visited=true; s.enterRoom(nx,'left'); }
                    else if (s.room.type==='exit' && !s.rooms.hatchActive) { s.rooms.showHatch(); }
                  }
                })()""")
            else:
                log.append(("mode?", m)); await E("s.menu && s.menu.close && s.menu.close(); s.setMode('play'); 0")
            await pg.wait_for_timeout(250)
            if it%40==0: log.append(("at", {k:st[k] for k in ('stage','step','lvl','room','mode','sub','coins')}))
        print("PATH", path, kit_weapon, "mobile" if mobile else "")
        seen=[]
        for l in log:
            if l[0]=='at':
                k=(l[1]['stage'],l[1]['lvl'],l[1]['sub'])
                if k in seen: continue
                seen.append(k)
            print(" ", l)
        print("  errors:", list(dict.fromkeys(errs))[:8])
        await b.close()
# usage: runbot.py <sewer|castle> <starting weapon id> [mobile]
args=sys.argv[1:]
asyncio.run(main(args[0], args[1], len(args)>2))
