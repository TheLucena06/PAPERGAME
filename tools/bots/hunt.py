# PaperGame test bot (needs: pip install playwright; python -m playwright install chromium)
# Run from the repo root:  python3 tools/bots/hunt.py ...   (see the usage line below)
import pathlib
INDEX_URL = (pathlib.Path(__file__).resolve().parents[2] / "index.html").as_uri()
import asyncio, json, sys
from playwright.async_api import async_playwright
URL=INDEX_URL
REPORT=[]
async def main(which):
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"]); pg = await b.new_page(viewport={"width":960,"height":640})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)+" @ "+(e.stack or "").split("\n")[1].strip() if e.stack else str(e)))
        await pg.goto(INDEX_URL); await pg.wait_for_timeout(1500)
        E = lambda js: pg.evaluate(js)
        async def step(label, js, wait=600):
            n=len(errs)
            try:
                await E(js)
            except Exception as ex:
                errs.append("EVAL "+str(ex).split("\n")[0])
            await pg.wait_for_timeout(wait)
            if len(errs)>n:
                REPORT.append((label, list(dict.fromkeys(errs[n:]))[:3]))
        async def test(sec='notebook', w='sword'):
            await E(f"GAME_CONFIG.debug.testSection='{sec}'; GAME_CONFIG.debug.startSection=null; GAME_CONFIG.debug.bossNow=false; (game.scene.getScene('GameScene') && game.scene.getScene('GameScene').scene.isActive() ? game.scene.getScene('GameScene') : game.scene.getScene('MainMenuScene')).scene.start('GameScene',{{weapons:['{w}'], test:true}}); 0")
            await pg.wait_for_timeout(1300)
            await E("window.s=game.scene.getScene('GameScene'); window.P=s.players[0]; GAME_CONFIG.debug.god=true; window.HOLD=false; s.input.activePointer.leftButtonDown=()=>HOLD; s.testPanel&&s.testPanel.root&&s.testPanel.root.setVisible(false); 0")
        if which in ('all','weapons'):
            await test()
            ids = await E("Object.keys(WEAPON_TYPES)")
            for id in ids:
                await step("weapon "+id, f"""s.enemies.clearAll(); for(let i=0;i<3;i++) s.enemies.spawn('tank', P.sprite.x+110+i*30, P.sprite.y-40+i*40);
                  P.weaponStates[P.activeWeapon||0]=WeaponSystem.createState('{id}'); P.weapon=P.weaponStates[P.activeWeapon||0]; P.mana=P.stats.maxMana; HOLD=true; 0""", 900)
                await step("weapon release "+id, "HOLD=false; 0", 500)
        if which in ('all','skills'):
            await test()
            ids = await E("Object.keys(SKILL_TYPES)")
            for id in ids:
                await step("skill "+id, f"""s.enemies.clearAll(); for(let i=0;i<3;i++) s.enemies.spawn('runner', P.sprite.x+150+i*30, P.sprite.y-40+i*40);
                  P.skills[0]='{id}'; P.skillCdMs[0]=0; P.mana=999; P.input.aimX=1; P.input.aimY=0; SkillSystem.tryUse(P,0,s.combatContext); 0""", 1100)
        if which in ('all','armor'):
            await test()
            ids = await E("Object.keys(ARMOR_TYPES)")
            for id in ids:
                await step("armor "+id, f"""ShopLogic.give(s.team, P, 'armor', '{id}'); const st=P.stats; for (const k in st) if (typeof st[k]==='number' && isNaN(st[k])) throw new Error('NaN stat '+k); 0""", 150)
            ids = await E("Object.keys(CONSUMABLE_TYPES)")
            for id in ids:
                await step("consumable "+id, f"""try{{ShopLogic.give(s.team, P, 'consumable', '{id}');}}catch(e){{}} P.consumableCdMs=0; s.useConsumable(P); 0""", 500)
        if which in ('all','enemies'):
            for sec in ['notebook','sewer','castle','prison','necrotery']:
                await test(sec)
                ids = await E("Object.keys(ENEMY_TYPES).filter(k=>{const d=ENEMY_TYPES[k]; return (d.ai||d.pair) && !d.boss && !d.bossPart})")
                if sec!='necrotery': ids = ids[:0] + [i for i in ids if i in ('guard','maceGuard','brigadeGuard','prisoners','bomber','warlock','charger','tank','gnome','runner','shooter')] if sec!='notebook' else ids
                for id in ids:
                    await step(f"enemy {id} @{sec}", f"""s.enemies.clearAll(); window.EN=s.enemies.spawn('{id}', P.sprite.x+160, P.sprite.y); 0""", 2600)
                    await step(f"enemy kill {id} @{sec}", """for (const e of s.enemies.group.getChildren()) if (e.active) s.hitEnemy(e, 99999, 1,0,0,0,P,'melee'); 0""", 700)
                    await step(f"enemy kill2 {id} @{sec}", """for (const e of s.enemies.group.getChildren()) if (e.active) s.hitEnemy(e, 99999, 1,0,0,0,P,'melee'); 0""", 3200)
        if which in ('all','bosses'):
            bosses = await E("['bookworm'].concat(Object.keys(ENEMY_TYPES).filter(k=>ENEMY_TYPES[k].boss))")
            for bid in bosses:
                await test('notebook')
                await step("boss start "+bid, f"s.enemies.clearAll(); s.startBoss('{bid}'); 0", 4000)
                for k in range(25):
                    await step("boss kill "+bid, """if (s.boss.active) { for (const w of s.boss.worms) for (const g of w.segs.slice()) { g.surfaced=true; s.boss.damage(g, 1e7, P, 'melee'); } }
                      for (const e of s.enemies.group.getChildren()) if (e.active) { e.invulnMs=0; s.hitEnemy(e, 1e7, 1,0,0,0,P,'melee'); } 0""", 400)
                    if await E("!s.boss.active && !s.enemies.group.getChildren().some(e=>e.active&&e.def&&e.def.boss)"): break
                REPORT.append(("boss "+bid+" done", [await E("[s.boss.active, s.enemies.group.getChildren().filter(e=>e.active).map(e=>e.typeId).join(), s.mode]")]))
        await b.close()
# usage: hunt.py [all|weapons|skills|armor|enemies|bosses]
which = sys.argv[1] if len(sys.argv)>1 else 'all'
asyncio.run(main(which))
for r in REPORT: print(r)
print("DONE", which, len(REPORT))
