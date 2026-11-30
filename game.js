/* ============================================================================
   9 REALMS — a roguelike kingdom-builder (homage to "9 Kings")
   Single-file HTML5/Canvas engine. Runs in any browser; mobile-friendly.
   Systems: original factions, deckbuilding, grid placement, autobattle + trebuchet,
   gold economy, shop, loot, perks (meta), decrees (relics), diplomacy,
   events, quest / endless / joker / async-PvP modes, save/load.
   ============================================================================ */
(function () {
  "use strict";

  /* ============================ UTIL ============================ */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const ce = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = (n) => Math.round(n).toLocaleString();
  let UID = 1; const uid = () => "u" + (UID++);

  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function load(key, def) { try { const v = localStorage.getItem(key); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }

  /* ============================ SPRITES ============================ */
  // Procedural pixel-art creatures drawn on a 10x10 cell grid.
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = clamp(r + amt, 0, 255); g = clamp(g + amt, 0, 255); b = clamp(b + amt, 0, 255);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function drawCreature(ctx, cx, cy, sz, role, tint, enemy, phase, variant, asset) {
    // Original procedural pixel art: layered silhouettes, masonry, banners and equipment.
    ctx.save();
    if(projecting && ctx.getTransform){const m=ctx.getTransform();if(m&&Number.isFinite(m.a)){const px=m.a*cx+m.c*cy+m.e,py=m.b*cx+m.d*cy+m.f;ctx.setTransform(1,0,0,1,0,0);cx=px;cy=py;sz*=.92;}}
    ctx.translate(cx-sz/2, cy-sz/2); const k=sz/32; ctx.scale(k,k);
    const p=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const dark=shade(tint,-60), light=shade(tint,55), ink='#17202a', cream='#f6d5a2';
    p(4,28,24,3,'rgba(0,0,0,.25)');
    // Hand-drawn procedural silhouettes for signature units and buildings.
    if(asset && CARD[asset] && CARD[asset].type==='spell'){
      const spell=CARD[asset].spell.kind;const ink2='#4c3b31';
      p(5,4,22,24,'#5e4c3e');p(7,3,18,23,'#d7c399');p(9,5,14,19,'#f2e2b8');p(5,4,3,4,'#a28b6e');p(24,23,3,4,'#8a735b');
      if(spell==='migration'){p(10,13,11,2,'#477586');p(18,10,3,8,'#477586');p(20,12,3,4,'#477586');}
      else if(spell==='coat'){p(11,8,10,3,'#627d88');p(10,11,12,7,'#6d8994');p(12,18,8,3,'#4a6677');p(15,20,3,3,'#4a6677');p(15,10,2,8,'#deecdf');}
      else if(spell==='sacrifice'||spell==='overhaul'||spell==='mortgage'){p(10,9,12,2,'#9d4d3a');p(15,8,2,14,'#9d4d3a');p(12,18,8,3,'#6e4e42');}
      else if(spell==='static'||spell==='nuke'){p(16,6,5,6,'#dfaa4a');p(13,11,7,4,'#dfaa4a');p(12,15,5,7,'#dfaa4a');}
      else if(spell==='procreate'||spell==='echo'){p(14,9,4,12,'#598a58');p(10,13,12,4,'#598a58');}
      else{p(13,8,6,2,ink2);p(11,10,10,7,ink2);p(13,17,6,2,ink2);p(15,6,2,15,'#d1a14a');}
      ctx.restore();return;
    }
    // Each throne gets a recognisable faction silhouette and coloured standard.
    if(role==='capital'&&['order','greed','stone','arcane','progress','time'].includes(variant)){
      const base=SPRITES[['order','greed','stone'].includes(variant)?'castle':'tower'];
      if(base&&base.complete&&base.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(base,0,0,32,32);
        p(22,4,1,12,'#282a29');p(23,4,7,5,tint);p(24,5,4,1,light);p(23,9,5,1,dark);
        if(variant==='greed'){p(12,15,8,6,'#a77320');p(14,16,4,3,'#ffdd79');}
        else if(variant==='stone'){p(4,21,4,7,'#999d9b');p(24,21,4,7,'#999d9b');p(5,19,3,2,'#d5d4c2');p(24,19,3,2,'#d5d4c2');}
        else if(variant==='arcane'){p(13,8,6,9,'#7954ab');p(15,6,2,8,'#e1beff');}
        else if(variant==='progress'){p(12,13,8,7,'#ba8243');p(15,14,2,5,'#f6d48b');p(13,16,6,1,'#f6d48b');}
        else if(variant==='time'){p(13,13,6,8,'#aa8bbf');p(15,14,2,6,'#eee0ef');p(14,17,4,1,'#f3e7ef');}
        ctx.restore();return;
      }
    }
    if(role==='capital'&&variant==='nature'){
      p(10,16,12,13,'#604b39');p(6,25,9,4,'#4d3a2f');p(19,25,8,4,'#4d3a2f');p(4,9,24,10,'#3f6847');p(7,4,18,11,'#56884e');p(11,1,11,7,'#71a65f');p(9,9,7,3,'#8abc76');p(13,18,7,11,'#312a25');ctx.restore();return;
    }
    if(role==='capital'&&(variant==='nomads'||variant==='blood')){
      const roof=variant==='nomads'?'#ba8d5f':'#8a3f3e';
      p(3,23,27,6,'#574039');p(6,13,20,12,'#b8a18a');p(3,13,26,3,'#45312d');p(6,9,20,4,roof);p(10,5,12,4,roof);p(14,2,4,3,'#edc079');p(12,18,8,11,'#3c302c');p(14,19,4,8,'#775443');p(5,16,3,9,'#765949');p(24,16,3,9,'#765949');ctx.restore();return;
    }
    if(role==='capital'&&(variant==='arcane'||variant==='time'||variant==='progress')){
      const glow=variant==='time'?'#cab2e5':variant==='arcane'?'#97c8da':'#dbb670';
      p(7,13,18,16,'#59555a');p(9,10,14,18,'#a6a19b');p(11,5,10,7,'#5c5864');p(14,1,4,5,glow);p(13,13,6,7,glow);p(14,14,4,4,'#f5e9c4');p(13,22,6,7,'#343039');p(5,23,4,6,'#716b67');p(23,23,4,6,'#716b67');ctx.restore();return;
    }
    let spriteName=null;
    if(role==='capital'&&variant==='rainbow')spriteName='rainbow-temple';else if(asset==='r_slime')spriteName='rainbow-slime';else if(asset==='r_temple'||asset==='r_shrine')spriteName='rainbow-temple';else if(asset==='nomad_raptor')spriteName='raptor';else if(asset==='n_boar')spriteName='boar-new';else if(asset==='o_farm')spriteName='farm';
    else if(role==='capital'&&variant==='order')spriteName='castle';
    else if(role==='tower')spriteName='tower';
    else if(!['capital','support','building','tower'].includes(role) && asset!=='b_bomber'){
      if(asset==='n_elf')spriteName='elf-new';else if(asset==='tech_rat')spriteName='lab-rat-new';else if(asset==='o_knight')spriteName='paladin';else if(asset==='b_warband')spriteName='imp';else if(variant==='blood')spriteName=role==='ranged'?'blood-archer':'demon';else if(variant==='progress')spriteName=role==='ranged'?'progress-archer':'automaton';
      else if(variant==='nature')spriteName=asset==='n_treant'?'golem':role==='caster'?'forest-mage':'forest-fighter';else if(variant==='time')spriteName='chronomancer';else if(variant==='greed')spriteName='greed-fighter';
      else if(variant==='nomads')spriteName=role==='ranged'?'nomad-archer':'nomad';else if(variant==='stone')spriteName=role==='tank'?'golem':'stone-fighter';
      else if(role==='caster')spriteName='mage';else if(role==='ranged')spriteName='archer';else spriteName='warrior';
    }
    const sprite=spriteName&&SPRITES[spriteName];
    if(sprite&&sprite.complete&&sprite.naturalWidth){
      ctx.save();if(enemy){ctx.translate(32,0);ctx.scale(-1,1);}
      ctx.imageSmoothingEnabled=false;
      if(phase){
        const step=Math.sin(phase),lift=Math.abs(step)*1.1;ctx.translate(0,-lift);ctx.translate(16,27);ctx.rotate(step*.055);ctx.translate(-16,-27);
        // Separate upper body and alternating feet create a stride rather than a static bob.
        ctx.drawImage(sprite,0,0,96,73,0,0,32,24.33);
        ctx.drawImage(sprite,0,73,48,23,step*1.4,24.33,16,7.67);
        ctx.drawImage(sprite,48,73,48,23,16-step*1.4,24.33,16,7.67);
      }else ctx.drawImage(sprite,0,0,32,32);
      if(!['capital','tower','support','building'].includes(role)&&!['r_slime','nomad_raptor','n_boar'].includes(asset)){
        // Layered equipment moves with the character and differentiates roles in combat.
        if(role==='tank'){p(22,16,7,11,ink);p(23,17,5,8,dark);p(24,18,3,5,light);p(25,18,1,7,ink);}
        else if(role==='ranged'){p(25,11,2,13,dark);p(27,13,1,9,light);p(23,16,7,1,cream);p(29,15,2,3,light);}
        else if(role==='caster'){p(25,9,2,17,ink);p(25,8,2,15,light);p(23,7,6,4,dark);p(25,6,2,4,cream);}
        else {p(22,18,5,2,light);p(25,16,1,7,dark);}
        if(variant==='blood'){p(12,15,3,2,'#ef7656');}else if(variant==='progress'){p(12,15,3,2,'#e9c17a');}else if(variant==='time'){p(12,15,3,2,'#e8c7f8');}
      }else if(role==='tower'){p(23,5,1,10,ink);p(24,5,6,4,tint);p(25,6,3,1,light);}
      ctx.restore();ctx.restore();return;
    }
    if(asset==='b_bomber'){
      const bob=phase?Math.round(Math.sin(phase)*2):0;
      p(6,24,7,5+bob,ink);p(20,24,7,5-bob,ink);p(8,12,18,14,'#6f3030');p(10,13,14,11,'#b74e35');p(11,15,12,2,'#e3854c');p(11,22,12,2,'#532d2a');p(13,5,9,8,'#d8785e');p(12,3,3,4,'#e8b48b');p(21,3,3,4,'#e8b48b');p(14,8,2,2,ink);p(19,8,2,2,ink);p(24,10,2,8,'#543b30');p(24,8,2,3,'#ffdf78');ctx.restore();return;
    }
    if(asset==='n_sprout'||asset==='n_treant'){
      p(13,13,7,15,'#69503c');p(10,25,5,4,'#59402e');p(19,25,5,4,'#59402e');p(7,5,18,13,'#355c3f');p(4,9,24,7,'#4d8a4c');p(9,2,13,7,'#5d9d53');p(11,4,5,2,'#8bc474');p(12,11,2,2,'#efdf9e');p(19,11,2,2,'#efdf9e');p(6,16,6,3,'#735239');p(21,16,6,3,'#735239');ctx.restore();return;
    }
    if(asset==='o_farm'||asset==='n_forest'){
      p(3,21,26,7,'#6b533c');for(let x=5;x<28;x+=5){p(x,16,2,9,'#d2b457');p(x-1,14,4,3,'#e3c86e');}p(5,9,14,8,'#987c5b');p(3,8,18,3,'#49382f');p(7,5,10,4,'#a77454');p(11,12,4,5,'#52392c');ctx.restore();return;
    }
    if(asset==='b_cemetery'){
      p(3,23,26,5,'#57483f');p(7,10,7,14,'#8e8983');p(8,8,5,3,'#aaa49a');p(18,13,7,11,'#77726d');p(20,10,3,4,'#9f9890');p(9,14,3,1,'#494340');p(10,12,1,5,'#494340');p(20,16,3,1,'#494340');p(21,14,1,5,'#494340');ctx.restore();return;
    }
    if(role==='capital' || role==='tower' || role==='support' || role==='building') {
      if(role==='support'||role==='building') {
        p(4,19,24,10,'#756554'); p(6,20,20,8,'#b9a485');
        p(2,18,28,3,ink); p(5,14,22,4,dark); p(8,10,16,4,tint); p(11,7,10,3,light);
        p(8,21,5,5,'#f6ce74'); p(19,21,5,8,'#50372d'); p(10,22,1,4,'#6d4b2f');
        p(23,9,2,8,'#59483a');p(22,6,4,3,'#b9a99a');
        if(variant==='nature' || variant==='swarm'){p(12,3,8,6,dark);p(8,5,16,5,tint);p(11,4,5,2,light);p(15,10,3,9,'#624936');}
        if(variant==='arcane'){p(14,2,5,9,ink);p(15,1,3,8,'#bb9df2');p(16,2,1,5,'#fff1c6');}
        if(variant==='greed'){p(9,20,5,5,'#dfba49');p(18,20,5,5,'#dfba49');p(10,21,3,2,'#fff0a3');}
        if(variant==='blood'){p(13,11,6,8,'#913b35');p(15,9,2,12,'#e98b65');}
        if(variant==='time'){p(12,10,8,8,'#8664a5');p(15,11,2,6,'#ece0ed');p(13,14,6,1,'#ece0ed');}
        if(variant==='progress'){p(12,10,8,8,'#b78b4b');p(15,11,2,6,'#f8db8d');p(13,14,6,1,'#f8db8d');}
        if(asset==='stone_wall'){p(3,20,26,7,'#6e7771');for(let x=3;x<29;x+=6){p(x,17,4,5,'#c0c5b7');p(x,23,4,1,'#c0c5b7');}}
      } else {
        p(4,12,24,17,ink);p(6,13,20,15,'#b8ac96');p(7,15,18,2,'#dfd4b9');
        for(let y=18;y<28;y+=4){p(6,y,20,1,'#8b8176');for(let x=9+(y%3);x<25;x+=7)p(x,y-3,1,4,'#978b7b');}
        p(3,8,6,11,ink);p(5,9,4,9,'#a89781');p(23,8,6,11,ink);p(24,9,3,9,'#a89781');
        p(2,7,3,3,dark);p(7,7,3,3,dark);p(22,7,3,3,dark);p(27,7,3,3,dark);
        p(12,21,8,8,ink);p(14,22,4,6,'#604733');p(15,22,1,6,'#aa8553');
        p(15,2,1,12,'#704d36');p(16,2,9,5,enemy?'#d45253':tint);p(17,3,5,1,light);
        if(role==='tower'){p(12,13,8,7,dark);p(14,14,4,5,'#ffdb88');}
      }
      ctx.restore();return;
    }
    const walk=phase ? Math.round(Math.sin(phase)*2) : 0;
    p(10,23,5,5+walk,ink);p(18,23,5,5-walk,ink);p(10,26+walk,5,3,'#665041');p(18,26-walk,5,3,'#665041');
    p(8,13,17,12,ink);p(10,14,13,10,dark);p(11,15,11,5,tint);p(12,20,9,4,light);p(7,16,4,7,dark);p(23,16,4,7,dark);
    p(10,5,13,10,ink);p(11,7,11,7,cream);p(11,5,11,3,enemy?dark:'#d6dbe0');p(9,7,3,4,dark);p(21,7,3,4,dark);
    p(13,10,2,2,ink);p(19,10,2,2,enemy?'#f84f45':ink);p(14,13,5,1,'#9e6952');
    if(enemy){p(10,3,3,4,'#eee2ca');p(20,3,3,4,'#eee2ca');}
    if(variant==='plague'){p(11,7,11,7,'#dcdac6');p(13,9,2,3,ink);p(19,9,2,3,ink);p(15,13,5,1,ink);}
    if(variant==='swarm'){p(8,9,3,2,dark);p(22,9,3,2,dark);p(11,6,11,3,light);p(9,20,4,2,dark);p(22,20,4,2,dark);}
    if(variant==='nature'){p(8,4,4,5,dark);p(10,2,3,5,light);p(20,3,3,5,dark);p(22,1,3,5,light);}
    if(variant==='arcane'){p(10,4,13,3,dark);p(13,1,7,3,tint);p(16,1,2,2,'#f5d778');}
    if(variant==='greed'){p(10,4,13,3,'#b58933');p(13,3,3,2,'#ffec97');p(18,3,3,2,'#ffec97');p(13,17,7,2,'#edc55a');}
    if(variant==='frost'){p(10,5,12,3,'#c3f4f5');p(9,1,2,5,'#e4ffff');p(22,1,2,5,'#e4ffff');p(13,16,6,2,'#ccffff');}
    if(variant==='blood'){p(10,4,13,4,'#722a35');p(13,15,8,2,'#fd8193');p(15,18,3,5,'#69202c');}
    if(variant==='war'){p(10,3,13,5,'#5e554c');p(14,3,4,2,'#f3a44d');p(11,16,11,2,'#e4aa62');}
    if(variant==='order'){p(10,4,13,4,'#9eaeb7');p(15,4,3,3,'#f4df83');p(13,16,8,2,'#e6e0be');}
    if(variant==='stone'){p(10,4,13,4,'#7f8e86');p(9,14,5,9,'#b4c1b7');p(19,14,5,9,'#b4c1b7');}
    if(variant==='progress'){p(10,4,13,4,'#725b4c');p(12,5,9,2,'#e9bd71');p(13,9,3,2,'#7ae1e2');p(19,9,3,2,'#7ae1e2');}
    if(variant==='time'){p(10,4,13,4,'#634978');p(15,3,4,3,'#edd4ff');p(12,16,10,2,'#dec0ff');}
    if(variant==='nomads'){p(10,5,13,3,'#be9567');p(10,12,13,3,'#d5ac72');p(13,15,8,2,'#fae2a8');}
    if(role==='melee'||role==='tank'){p(25,8,2,14,'#d8e0e1');p(24,7,3,3,'#fff2cf');p(23,19,6,2,'#ccac66');p(25,21,2,4,'#6c4531');}
    if(role==='tank'){p(4,15,7,9,ink);p(5,16,5,7,tint);p(7,17,1,5,'#ecd492');}
    if(role==='ranged'){p(25,9,2,15,'#745033');p(27,11,1,10,'#d0bc8c');p(23,16,7,1,'#e6e0cd');}
    if(role==='caster'){p(25,8,2,17,'#684934');p(23,5,6,5,ink);p(24,5,4,4,'#f6d38e');p(25,5,2,2,'#fff7d8');}
    ctx.restore();
  }

  // Generated sprite assets are independent artwork; procedural art remains a fallback.
  const SPRITES={};let deckArtRefresh=0;
  if(typeof Image!=='undefined')['warrior','archer','mage','demon','nomad','golem','automaton','castle','tower','forest-fighter','chronomancer','greed-fighter','farm','stone-fighter','nomad-archer','blood-archer','progress-archer','forest-mage','paladin','imp','elf-new','lab-rat-new','rainbow-slime','rainbow-temple','raptor','boar-new'].forEach(name=>{
    const img=new Image();SPRITES[name]=img;img.onload=()=>{if(curScreen==='playing'&&S){renderBoard();renderHand();}else if(curScreen==='battle'&&battle)drawBattle();else if(curScreen==='kingdeck'||curScreen==='joker'){clearTimeout(deckArtRefresh);deckArtRefresh=setTimeout(()=>{if(curScreen==='kingdeck')renderKingDeck();else if(curScreen==='joker')renderJoker()},80);}};img.src='assets/'+name+'.png';
  });

  // small card icon (no background)
  function cardIcon(ctx, def, sz) {
    const role = def.role || (def.type === "building" ? "tower" : "melee");
    drawCreature(ctx, sz / 2, sz / 2, sz * 0.92, role, def.color || "#888", false);
  }

  /* ============================ DATA: KINGS ============================ */
  // tint colors per king
  const TINT = {
    order: "#aeb7bd", greed: "#f3c969", plague: "#7fcf6b", blood: "#e0556b",
    nature: "#5fbf6b", frost: "#7fe3e8", war: "#f08a3a", swarm: "#c46bdc", arcane: "#738ee8"
  };

  // card definition helper
  function C(o) { return o; }
  const CARD = {};
  function def(id, o) { o.id = id; o.color = o.color || TINT[o.king] || "#888"; CARD[id] = o; return o; }

  // ---- ORDER (Empire) ----
  def("o_squire", C({ king: "order", type: "unit", role: "melee", rarity: "common", name: "Squire", hp: 26, atk: 7, range: 1, speed: 1.1, cost: 4, desc: "Sturdy frontline footman." }));
  def("o_knight", C({ king: "order", type: "unit", role: "tank", rarity: "rare", name: "Knight", hp: 60, atk: 11, range: 1, speed: 0.9, cost: 8, desc: "Heavily armored, soaks damage." }));
  def("o_archer", C({ king: "order", type: "unit", role: "ranged", rarity: "common", name: "Longbow", hp: 18, atk: 9, range: 2.6, speed: 1.2, cost: 6, desc: "Ranged support." }));
  def("o_keep", C({ king: "order", type: "building", role: "tower", rarity: "common", name: "Keep", hp: 70, atk: 12, range: 3, speed: 1, cost: 7, desc: "Defensive tower." }));
  def("o_banner", C({ king: "order", type: "building", role: "support", rarity: "rare", name: "War Banner", hp: 40, buff: { atk: 0.2, spd: 0.15, hp: 0.1, radius: 1 }, cost: 9, desc: "Buffs adjacent allies (+20% atk)." }));
  def("o_smite", C({ king: "order", type: "spell", rarity: "rare", name: "Smite", target: "global", spell: { kind: "atkBuff", value: 0.3 }, cost: 7, desc: "Next battle: +30% unit atk." }));

  // ---- GREED ----
  def("g_merc", C({ king: "greed", type: "unit", role: "melee", rarity: "common", name: "Mercenary", hp: 30, atk: 10, range: 1, speed: 1.1, cost: 5, desc: "Hired blade." }));
  def("g_cross", C({ king: "greed", type: "unit", role: "ranged", rarity: "common", name: "Crossbow", hp: 20, atk: 11, range: 2.6, speed: 1.3, cost: 6, desc: "Paid marksman." }));
  def("g_vault", C({ king: "greed", type: "building", role: "support", rarity: "common", name: "Vault", hp: 50, income: 4, cost: 7, desc: "+4 gold / year." }));
  def("g_mint", C({ king: "greed", type: "building", role: "support", rarity: "rare", name: "Mint", hp: 50, income: 7, cost: 11, desc: "+7 gold / year." }));
  def("g_champ", C({ king: "greed", type: "unit", role: "tank", rarity: "legendary", name: "Champion", hp: 90, atk: 18, range: 1, speed: 0.95, cost: 14, desc: "Elite bodyguard." }));
  def("g_auction", C({ king: "greed", type: "spell", rarity: "common", name: "Auction", target: "global", spell: { kind: "gold", value: 18 }, cost: 5, desc: "Gain 18 gold now." }));

  // ---- PLAGUE ----
  def("p_skel", C({ king: "plague", type: "unit", role: "melee", rarity: "common", name: "Skeleton", hp: 22, atk: 8, range: 1, speed: 1.2, cost: 4, desc: "Cheap undead." }));
  def("p_archer", C({ king: "plague", type: "unit", role: "ranged", rarity: "common", name: "Bone Archer", hp: 16, atk: 9, range: 2.6, speed: 1.2, cost: 6, desc: "Ranged bones." }));
  def("p_necro", C({ king: "plague", type: "building", role: "support", rarity: "rare", name: "Necropolis", hp: 45, buff: { atk: 0.15, hp: 0.25, radius: 1 }, cost: 9, desc: "Empowers the dead (+25% hp)." }));
  def("p_crypt", C({ king: "plague", type: "building", role: "tower", rarity: "common", name: "Crypt", hp: 55, atk: 10, range: 2.8, speed: 1, cost: 7, desc: "Bone tower." }));
  def("p_horde", C({ king: "plague", type: "unit", role: "melee", rarity: "common", name: "Rot Horde", hp: 18, atk: 7, range: 1, speed: 1.4, cost: 4, desc: "Fast, fragile." }));
  def("p_plague", C({ king: "plague", type: "spell", rarity: "rare", name: "Plague", target: "global", spell: { kind: "enemyAtk", value: -0.3 }, cost: 7, desc: "Next battle: enemies -30% atk." }));

  // ---- BLOOD ----
  def("b_zerk", C({ king: "blood", type: "unit", role: "melee", rarity: "common", name: "Berserker", hp: 24, atk: 16, range: 1, speed: 1.3, cost: 5, desc: "Hits hard, dies fast." }));
  def("b_warrior", C({ king: "blood", type: "unit", role: "melee", rarity: "common", name: "Reaver", hp: 40, atk: 13, range: 1, speed: 1.1, cost: 6, desc: "Balanced fighter." }));
  def("b_altar", C({ king: "blood", type: "building", role: "support", rarity: "rare", name: "Blood Altar", hp: 45, buff: { atk: 0.3, radius: 1 }, income: 2, cost: 10, desc: "+30% atk nearby, +2g." }));
  def("b_knight", C({ king: "blood", type: "unit", role: "tank", rarity: "rare", name: "Crimson Knight", hp: 70, atk: 16, range: 1, speed: 0.9, cost: 10, desc: "Tough bruiser." }));
  def("b_warband", C({ king: "blood", type: "unit", role: "melee", rarity: "common", name: "Imp", hp: 28, atk: 11, range: 1, speed: 1.2, cost: 5, desc: "Small expendable fighter; supports sacrifice engines." }));
  def("b_rage", C({ king: "blood", type: "spell", rarity: "rare", name: "Bloodrage", target: "global", spell: { kind: "atkBuff", value: 0.4 }, cost: 7, desc: "Next battle: +40% atk." }));

  // ---- NATURE ----
  def("n_treant", C({ king: "nature", type: "unit", role: "tank", rarity: "rare", name: "Treant", hp: 95, atk: 12, range: 1, speed: 0.7, cost: 11, desc: "Slow living wall." }));
  def("n_sprout", C({ king: "nature", type: "unit", role: "melee", rarity: "common", name: "Sprout", hp: 24, atk: 8, range: 1, speed: 1.1, cost: 4, desc: "Sapling soldier." }));
  def("n_druid", C({ king: "nature", type: "building", role: "support", rarity: "rare", name: "Druid Grove", hp: 40, buff: { atk: 0.18, spd: 0.2, radius: 1 }, cost: 9, desc: "Speeds & empowers allies." }));
  def("n_thorn", C({ king: "nature", type: "building", role: "tower", rarity: "common", name: "Thornwall", hp: 65, atk: 11, range: 2.6, speed: 1, cost: 7, desc: "Bramble tower." }));
  def("n_grove", C({ king: "nature", type: "building", role: "support", rarity: "rare", name: "Healing Glade", hp: 45, regen: 8, cost: 10, desc: "Heal capital 8 / year." }));
  def("n_entangle", C({ king: "nature", type: "spell", rarity: "rare", name: "Entangle", target: "global", spell: { kind: "enemySpd", value: -0.35 }, cost: 7, desc: "Next battle: enemies -35% speed." }));

  // ---- FROST ----
  def("f_raptor", C({ king: "frost", type: "unit", role: "melee", rarity: "common", name: "Raptor", hp: 28, atk: 12, range: 1, speed: 1.5, cost: 5, desc: "Swift reptile." }));
  def("f_skim", C({ king: "frost", type: "unit", role: "ranged", rarity: "common", name: "Skirmisher", hp: 18, atk: 10, range: 2.7, speed: 1.3, cost: 6, desc: "Hit-and-run." }));
  def("f_yeti", C({ king: "frost", type: "unit", role: "tank", rarity: "rare", name: "Yeti", hp: 100, atk: 15, range: 1, speed: 0.7, cost: 12, desc: "Frozen brute." }));
  def("f_glacier", C({ king: "frost", type: "building", role: "tower", rarity: "common", name: "Glacier", hp: 70, atk: 13, range: 3, speed: 1, cost: 8, desc: "Ice tower." }));
  def("f_totem", C({ king: "frost", type: "building", role: "support", rarity: "rare", name: "Frost Totem", hp: 40, buff: { spd: 0.3, atk: 0.1, radius: 1 }, cost: 9, desc: "+30% attack speed." }));
  def("f_blizzard", C({ king: "frost", type: "spell", rarity: "rare", name: "Blizzard", target: "global", spell: { kind: "enemySpd", value: -0.45 }, cost: 7, desc: "Next battle: enemies -45% speed." }));

  // ---- WAR ----
  def("w_soldier", C({ king: "war", type: "unit", role: "melee", rarity: "common", name: "Soldier", hp: 34, atk: 12, range: 1, speed: 1.1, cost: 5, desc: "Disciplined." }));
  def("w_raider", C({ king: "war", type: "unit", role: "melee", rarity: "common", name: "Raider", hp: 30, atk: 17, range: 1, speed: 1.2, cost: 6, desc: "Aggressive." }));
  def("w_cannon", C({ king: "war", type: "building", role: "tower", rarity: "rare", name: "Cannon", hp: 60, atk: 24, range: 3.2, speed: 0.7, cost: 12, desc: "Heavy splash tower." }));
  def("w_horn", C({ king: "war", type: "building", role: "support", rarity: "rare", name: "War Horn", hp: 40, buff: { atk: 0.28, radius: 1 }, cost: 9, desc: "+28% atk nearby." }));
  def("w_zerk2", C({ king: "war", type: "unit", role: "melee", rarity: "common", name: "Marauder", hp: 26, atk: 14, range: 1, speed: 1.4, cost: 5, desc: "Reckless." }));
  def("w_bomb", C({ king: "war", type: "spell", rarity: "legendary", name: "Bombardment", target: "global", spell: { kind: "nuke", value: 60 }, cost: 10, desc: "Next battle start: 60 dmg to all." }));

  // ---- SWARM ----
  def("s_spore", C({ king: "swarm", type: "unit", role: "melee", rarity: "common", name: "Sporeling", hp: 14, atk: 6, range: 1, speed: 1.5, cost: 3, desc: "Tiny, many." }));
  def("s_beetle", C({ king: "swarm", type: "unit", role: "melee", rarity: "common", name: "Beetle", hp: 22, atk: 9, range: 1, speed: 1.3, cost: 4, desc: "Chitin fighter." }));
  def("s_queen", C({ king: "swarm", type: "building", role: "support", rarity: "rare", name: "Hive Queen", hp: 50, buff: { atk: 0.22, spd: 0.1, hp: 0.15, radius: 1 }, cost: 10, desc: "Empowers brood." }));
  def("s_fungus", C({ king: "swarm", type: "building", role: "support", rarity: "common", name: "Fungus", hp: 40, income: 3, cost: 6, desc: "+3 gold / year." }));
  def("s_spider", C({ king: "swarm", type: "unit", role: "ranged", rarity: "common", name: "Spider", hp: 14, atk: 8, range: 2.5, speed: 1.4, cost: 4, desc: "Web shooter." }));
  def("s_swarm", C({ king: "swarm", type: "spell", rarity: "legendary", name: "Broodcall", target: "global", spell: { kind: "summon", value: 6, role: "melee" }, cost: 9, desc: "Next battle: summon 6 free units." }));

  // ---- ARCANE ----
  def("a_app", C({ king: "arcane", type: "unit", role: "ranged", rarity: "common", name: "Apprentice", hp: 20, atk: 12, range: 2.8, speed: 1.2, cost: 6, desc: "Junior mage." }));
  def("a_mage", C({ king: "arcane", type: "unit", role: "caster", rarity: "rare", name: "Mage", hp: 22, atk: 20, range: 3, speed: 1, cost: 10, desc: "Big magic hits." }));
  def("a_golem", C({ king: "arcane", type: "unit", role: "tank", rarity: "rare", name: "Golem", hp: 110, atk: 14, range: 1, speed: 0.7, cost: 12, desc: "Stone guardian." }));
  def("a_obelisk", C({ king: "arcane", type: "building", role: "tower", rarity: "common", name: "Obelisk", hp: 60, atk: 16, range: 3.2, speed: 1, cost: 8, desc: "Arcane tower." }));
  def("a_enchant", C({ king: "arcane", type: "spell", rarity: "rare", name: "Enchant", target: "global", spell: { kind: "atkBuff", value: 0.35 }, cost: 7, desc: "Next battle: +35% atk." }));
  def("a_mana", C({ king: "arcane", type: "building", role: "support", rarity: "common", name: "Mana Font", hp: 40, income: 5, cost: 7, desc: "+5 gold / year." }));

  // ---- NEUTRAL (loot/shop filler) ----
  def("n_militia", C({ king: "neutral", type: "unit", role: "melee", rarity: "common", name: "Militia", hp: 28, atk: 8, range: 1, speed: 1.1, cost: 4, desc: "Common levy." }));
  def("n_wall", C({ king: "neutral", type: "building", role: "tower", rarity: "common", name: "Wall", hp: 120, atk: 0, range: 0, speed: 1, cost: 5, desc: "Pure blocker." }));
  def("n_gold", C({ king: "neutral", type: "spell", rarity: "common", name: "Tax", target: "global", spell: { kind: "gold", value: 12 }, cost: 4, desc: "Gain 12 gold." }));
  def("n_heal", C({ king: "neutral", type: "spell", rarity: "common", name: "Blessing", target: "global", spell: { kind: "heal", value: 25 }, cost: 5, desc: "Heal capital 25." }));
  def("n_tower", C({ king: "neutral", type: "building", role: "tower", rarity: "common", name: "Guard Tower", hp: 60, atk: 13, range: 3, speed: 1, cost: 7, desc: "Reliable tower." }));

  // KINGS
  const KINGS = [
    { id: "order", name: "King of Order", tag: "Empire · balanced", color: TINT.order,
      desc: "Knights and keeps. A disciplined, all-round army with strong defensive buffers.",
      start: ["o_squire", "o_squire", "o_archer", "o_keep", "o_banner", "o_knight", "o_smite", "o_squire"],
      passive: { income: 2, unitHp: 0.05 }, capital: { name: "Citadel", hp: 110, atk: 26, range: 3.4, speed: 1 } },
    { id: "greed", name: "King of Greed", tag: "Gold · mercenaries", color: TINT.greed,
      desc: "Buy power. Economy buildings fuel a mercenary host and pricy elites.",
      start: ["g_merc", "g_merc", "g_vault", "g_cross", "g_auction", "g_champ", "g_mint", "g_merc"],
      passive: { income: 5, goldFind: 0.25 }, capital: { name: "Bank", hp: 95, atk: 22, range: 3.2, speed: 1 } },
    { id: "plague", name: "King of Plague", tag: "Undead · attrition", color: TINT.plague,
      desc: "Raise the dead. Cheap skeletons and disease that weakens invaders.",
      start: ["p_skel", "p_skel", "p_horde", "p_crypt", "p_necro", "p_archer", "p_plague", "p_skel"],
      passive: { unitHp: 0.1 }, capital: { name: "Necropolis", hp: 100, atk: 24, range: 3.2, speed: 1 } },
    { id: "blood", name: "King of Blood", tag: "Sacrifice · force", color: TINT.blood,
      desc: "Trade lives for overwhelming offense. Glass-cannon aggression.",
      start: ["b_warband", "b_zerk", "b_warrior", "b_altar", "b_knight", "b_rage", "b_warband", "b_zerk"],
      passive: { unitAtk: 0.1 }, capital: { name: "Red Keep", hp: 90, atk: 30, range: 3.2, speed: 1 } },
    { id: "nature", name: "King of Nature", tag: "Growth · regen", color: TINT.nature,
      desc: "Living walls and healing glades. Outlast the enemy.",
      start: ["n_sprout", "n_sprout", "n_thorn", "n_druid", "n_treant", "n_grove", "n_entangle", "n_sprout"],
      passive: { regen: 4, unitHp: 0.05 }, capital: { name: "World Tree", hp: 120, atk: 22, range: 3.2, speed: 1 } },
    { id: "frost", name: "King of Frost", tag: "Nomads · control", color: TINT.frost,
      desc: "Reptilian swiftness and slowing magic. Freeze then shatter.",
      start: ["f_raptor", "f_raptor", "f_skim", "f_glacier", "f_totem", "f_yeti", "f_blizzard", "f_raptor"],
      passive: { unitSpd: 0.1 }, capital: { name: "Glacier Throne", hp: 105, atk: 24, range: 3.4, speed: 1 } },
    { id: "war", name: "King of War", tag: "Aggression · artillery", color: TINT.war,
      desc: "Pure military might and cannons. Break the game with raw damage.",
      start: ["w_soldier", "w_raider", "w_cannon", "w_horn", "w_zerk2", "w_bomb", "w_soldier", "w_raider"],
      passive: { unitAtk: 0.12 }, capital: { name: "Ironhold", hp: 95, atk: 32, range: 3.4, speed: 1 } },
    { id: "swarm", name: "King of Swarm", tag: "Numbers · synergy", color: TINT.swarm,
      desc: "Endless brood. Weak alone, monstrous together under the Hive Queen.",
      start: ["s_spore", "s_spore", "s_beetle", "s_fungus", "s_queen", "s_spider", "s_swarm", "s_spore"],
      passive: { income: 2 }, capital: { name: "Hive", hp: 90, atk: 20, range: 3.2, speed: 1.1 } },
    { id: "arcane", name: "King of Arcane", tag: "Magic · scaling", color: TINT.arcane,
      desc: "Mages and obelisks. Enchantments multiply into absurd late-game power.",
      start: ["a_app", "a_app", "a_obelisk", "a_enchant", "a_mage", "a_mana", "a_golem", "a_app"],
      passive: { unitAtk: 0.08, income: 1 }, capital: { name: "Spire", hp: 95, atk: 28, range: 3.6, speed: 1 } }
  ];
  Object.assign(TINT,{stone:'#a8b2ad',progress:'#55c5c1',time:'#c8a3f0',nomads:'#e5ae6e'});
  // Original prototype factions inspired by fortress, technology, time and nomad strategies.
  const extras=[
    ['stone','stone_warden','unit','tank','Stone Warden',82,9,1,.8,8,'Armoured defensive frontline.'],
    ['stone','stone_slinger','unit','ranged','Rock Slinger',23,10,2.5,1,6,'A ranged guard for the walls.'],
    ['stone','stone_ballista','building','tower','Rampart Ballista',90,19,3.2,.8,9,'Sturdy, long-range tower.'],
    ['stone','stone_wall','building','tower','Granite Wall',175,0,0,1,6,'A tough obstacle for invaders.'],
    ['stone','stone_forge','building','support','Mason Lodge',70,0,0,1,8,'Strengthens neighbouring defenders.'],
    ['stone','stone_heal','spell',null,'Rebuild',0,0,0,0,5,'Restore 25 capital health.'],
    ['progress','tech_scout','unit','ranged','Clockwork Scout',22,10,2.7,1.1,6,'Ranged mechanical infantry.'],
    ['progress','tech_guard','unit','tank','Automaton',75,11,1,.8,8,'A durable iron soldier.'],
    ['progress','tech_cannon','building','tower','Gear Cannon',65,19,3,.8,10,'A heavy mechanical turret.'],
    ['progress','tech_lab','building','support','Workshop',48,0,0,1,8,'Improves neighbouring attack speed.'],
    ['progress','tech_cash','building','support','Foundry',50,0,0,1,8,'Produces 4 gold per year.'],
    ['progress','tech_surge','spell',null,'Overcharge',0,0,0,0,7,'All allies gain attack for the next battle.'],
    ['time','time_blade','unit','melee','Chrono Blade',30,9,1,1.1,5,'A fighter who returns once per battle.'],
    ['time','time_bow','unit','ranged','Hourglass Archer',19,11,2.7,1.1,6,'A ranged fighter who returns once.'],
    ['time','time_guard','unit','tank','Epoch Guardian',75,10,1,.8,9,'A guardian who returns once.'],
    ['time','time_tower','building','tower','Chrono Spire',55,16,3,.9,8,'A long-range time tower.'],
    ['time','time_dial','building','support','Sundial',44,0,0,1,8,'Boosts neighbouring attack speed.'],
    ['time','time_stasis','spell',null,'Stasis',0,0,0,0,7,'Enemies move slower next battle.'],
    ['nomads','nomad_raider','unit','melee','Dune Raider',28,11,1,1.1,5,'Fast mobile fighter.'],
    ['nomads','nomad_rider','unit','tank','Dune Rider',62,12,1,.9,8,'A fast, armoured rider.'],
    ['nomads','nomad_bow','unit','ranged','Sand Bow',20,10,2.7,1.1,6,'Mobile ranged fighters.'],
    ['nomads','nomad_camp','building','support','Rider Camp',45,0,0,1,8,'Strengthens neighbouring troops.'],
    ['nomads','nomad_watch','building','tower','Watch Post',55,13,3,1,7,'A fixed lookout tower.'],
    ['nomads','nomad_call','spell',null,'Rally',0,0,0,0,7,'All troops strike harder next battle.']
  ];
  extras.forEach(([king,id,type,role,name,hp,atk,range,speed,cost,desc])=>{
    const d={king,type,role,name,hp,atk,range,speed,cost,desc,rarity:cost>=8?'rare':'common'};
    if(id==='stone_forge')d.buff={hp:.25,atk:.12,radius:1};if(id==='tech_lab')d.buff={spd:.25,radius:1};if(id==='tech_cash')d.income=4;
    if(id==='time_dial')d.buff={spd:.2,radius:1};if(id==='nomad_camp')d.buff={atk:.2,hp:.1,radius:1};
    if(type==='spell'){d.target='global';d.spell=id==='stone_heal'?{kind:'heal',value:25}:id==='time_stasis'?{kind:'enemySpd',value:-.3}:{kind:'atkBuff',value:.3};}
    def(id,C(d));
  });
  KINGS.push(
    {id:'stone',name:'King of Stone',tag:'Fortress · defense',color:TINT.stone,desc:'Build tough walls and ranged defenses.',start:['stone_warden','stone_wall','stone_slinger','stone_ballista','stone_forge','stone_heal','stone_warden','stone_wall'],passive:{unitHp:.08},capital:{name:'Stone Bastion',hp:125,atk:23,range:3.4,speed:1}},
    {id:'progress',name:'King of Progress',tag:'Engineering · upgrades',color:TINT.progress,desc:'Chain neighbouring plot levels through engineering.',start:['tech_scout','tech_guard','tech_cannon','tech_lab','tech_cash','tech_surge','tech_scout','tech_scout'],passive:{income:2},capital:{name:'Gearworks',hp:105,atk:25,range:3.4,speed:1}},
    {id:'time',name:'King of Time',tag:'Rewind · resilience',color:TINT.time,desc:'Give troops another chance through time magic.',start:['time_blade','time_bow','time_guard','time_tower','time_dial','time_stasis','time_blade','time_blade'],passive:{unitHp:.04},capital:{name:'Clock Citadel',hp:105,atk:24,range:3.4,speed:1}},
    {id:'nomads',name:'King of Nomads',tag:'Mobility · raids',color:TINT.nomads,desc:'Fast infantry rush into the field.',start:['nomad_raider','nomad_rider','nomad_bow','nomad_camp','nomad_watch','nomad_call','nomad_raider','nomad_raider'],passive:{unitAtk:.05},capital:{name:'Desert Camp',hp:100,atk:25,range:3.4,speed:1}}
  );
  const KING_BY_ID = {}; KINGS.forEach(k => KING_BY_ID[k.id] = k);
  const PLAYABLE_ORDER=['order','arcane','greed','blood','nature','nomads','stone','progress','time'];
  KINGS.splice(0,KINGS.length,...PLAYABLE_ORDER.map(id=>KING_BY_ID[id]));
  const JOKER={id:'joker',name:'The Joker',tag:'Custom deck · special ruler',color:'#dbd4e1',desc:'Choose a base and mix nine cards from across the nine kingdoms.'};
  // This extra ruler is a custom playable mode, not one of the nine historical kings.
  const RAINBOW_KING={id:'rainbow',name:'Rainbow King',tag:'Prismatic · Rainbow-only',color:'#dda9f3',desc:'Lead a kingdom built entirely from Rainbow cards.',start:[],passive:{},capital:{name:'Prismatic Throne',hp:105,atk:26,range:3.4,speed:1}};
  KING_BY_ID.rainbow=RAINBOW_KING;
  const SELECTABLE_KINGS=[...KINGS,RAINBOW_KING,JOKER];
  KING_BY_ID.order.name='King of Nothing';KING_BY_ID.order.capital.name='Castle';
  KING_BY_ID.arcane.name='King of Spells';KING_BY_ID.arcane.capital.name='Citadel';
  KING_BY_ID.order.tag='Balanced · growth';KING_BY_ID.arcane.tag='Magic · enchantments';
  KING_BY_ID.order.desc='Grow troops with farms, strengthen nearby plots and apply protective enchantments.';
  KING_BY_ID.arcane.desc='Enchant your troops and spread damage between targets.';
  KING_BY_ID.blood.desc='Command bombers and a cemetery that replaces fallen troops with imps.';
  KING_BY_ID.time.desc='Deploy Warpers, summon echoes, and give time troops a second chance.';
  KING_BY_ID.nomads.desc='Move plots to new positions and improve their stats.';

  // New, deliberately simplified takes on the published card mechanics.
  const additions=[
   {id:'o_farm',king:'order',type:'building',role:'support',name:'Farm',hp:45,cost:7,annual:'farm',desc:'Each year add 1 fighter per level to one adjacent troop.'},
   {id:'o_smith',king:'order',type:'building',role:'support',name:'Blacksmith',hp:48,cost:8,annual:'smith',desc:'Each year permanently increases adjacent plots’ attack by 2% per level.'},
   {id:'o_wild',king:'order',type:'spell',name:'Wildcard',target:'plot',spell:{kind:'upgrade'},cost:9,desc:'Level up one occupied plot.'},
   {id:'o_coat',king:'order',type:'spell',name:'Steel Coat',target:'plot',spell:{kind:'coat'},cost:8,desc:'Give a troop one permanent coat stack; each stack blocks one hit per battle.'},
   {id:'n_forest',king:'nature',type:'building',role:'support',name:'Forest',hp:55,cost:8,annual:'forest',desc:'Each year adjacent troops permanently gain 5% health per level.'},
   {id:'n_procreate',king:'nature',type:'spell',name:'Procreate',target:'plot',spell:{kind:'procreate'},cost:9,desc:'Add 3 permanent fighters to one troop plot (max squad 30).'},
   {id:'g_mortgage',king:'greed',type:'spell',name:'Mortgage',target:'plot',spell:{kind:'mortgage'},cost:8,desc:'Destroy a plot and gain 12 gold for each level.'},
   {id:'g_invest',king:'greed',type:'spell',name:'Investment',target:'plot',spell:{kind:'invest'},cost:8,desc:'Spend 10 gold to permanently give a plot +30% attack and health.'},
   {id:'b_bomber',king:'blood',type:'unit',role:'melee',name:'Bomber',hp:17,atk:12,range:1,speed:1.2,cost:6,ability:'bomber',desc:'Charges an enemy and explodes, dealing twice its attack to nearby foes.'},
   {id:'b_cemetery',king:'blood',type:'building',role:'support',name:'Cemetery',hp:50,cost:9,ability:'cemetery',desc:'When an adjacent non-summoned fighter dies, summon a small blood imp.'},
   {id:'b_sacrifice',king:'blood',type:'spell',name:'Sacrifice',target:'plot',spell:{kind:'sacrifice'},cost:9,desc:'Destroy one plot to level up its adjacent occupied plots.'},
   {id:'nomad_migration',king:'nomads',type:'spell',name:'Migration',target:'plot',spell:{kind:'migration'},cost:8,desc:'Select a plot, then an empty adjacent plot: move it and gain +20% attack and health.'},
   {id:'a_static',king:'arcane',type:'spell',name:'Static',target:'plot',spell:{kind:'static'},cost:8,desc:'Enchant a troop: its attacks also zap a nearby enemy for 30% damage.'},
   {id:'tech_overhaul',king:'progress',type:'spell',name:'Overhaul',target:'plot',spell:{kind:'overhaul'},cost:9,desc:'Destroy one plot; all other occupied plots gain one level (up to level 5).'},
   {id:'time_warper',king:'time',type:'unit',role:'caster',name:'Warper',hp:25,atk:8,range:2.5,speed:.9,cost:9,ability:'warper',desc:'Every 8 seconds each Warper summons a melee echo with half its stats, up to 3 echoes per battle.'},
   {id:'time_echo',king:'time',type:'spell',name:'Echo',target:'plot',spell:{kind:'echo'},cost:8,desc:'Add 2 permanent fighters (max squad 30) and +15% attack to a troop.'},
   {id:'stone_trap',king:'stone',type:'building',role:'tower',name:'Trapper',hp:75,atk:10,range:2.8,speed:.8,cost:8,ability:'trap',desc:'Shots slow enemies for 2 seconds.'}
  ];
  additions.forEach(d=>def(d.id,C({...d,rarity:'rare'})));
  // Jack of Chaos tomes are available in Joker's custom sandbox. Values below
  // follow documented card descriptions where available; retained engine caps apply.
  def('g_thief',{king:'greed',type:'unit',role:'assassin',rarity:'rare',name:'Thief',hp:10,atk:9,range:1,speed:1.1,baseSquad:9,levelAtk:1.25,levelHp:1.25,cost:8,ability:'assassin',desc:'Fast assassin that jumps to the enemy backline at the start of battle.'});
  const chaosCards=[
    ['wildcard','Chaos Wildcard','Level up a plot beyond the normal level 3 cap.'],
    ['earthworks','Chaos Earthworks','Destroy the four adjacent plots and add their levels to this plot, beyond its cap.'],
    ['overhaul','Chaos Overhaul','Destroy a plot and raise up to three random other plots beyond their cap.'],
    ['sacrifice','Chaos Sacrifice','Destroy a plot and add its attack and health to each orthogonally adjacent plot.'],
    ['mortgage','Chaos Mortgage','Destroy a plot to gain 9 gold multiplied by the current year.'],
    ['offering','Chaos Offering','Destroy a plot and gain three random Chaos cards.'],
    ['procreate','Chaos Procreate','Add 9% of the current troop count, rounded up; squad safety cap applies.'],
    ['shields','Chaos Shields','Add 999 raw health to a plot.'],
    ['swords','Chaos Swords','Add 333 raw attack to a plot.'],
    ['invest','Chaos Over-invest','Spend 999 gold for +99.9% permanent attack and health.'],
    ['migration','Chaos Migration','Move a plot to a random empty unlocked plot and add 10% attack and health.'],
    ['clone','Chaos Clone','Add three copies of the target plot card to your hand.'],
    ['regression','Chaos Regression','Return a plot to level 1 while preserving its current stats and troop count.'],
    ['oblation','Chaos Oblation','Discard into the pit to add 3 units per discarded card to each troop.'],
    ['rewind','Chaos Rewind','Discard into the pit to replace the rest of your hand with Chaos cards.']
  ];
  chaosCards.forEach(([kind,name,desc])=>def('chaos_'+kind,{king:'chaos',type:'spell',rarity:'legendary',name,color:'#df6ab8',cost:30,target:['oblation','rewind'].includes(kind)?'pit':'plot',spell:{kind:'chaos_'+kind},desc}));
  const CHAOS_IDS=chaosCards.map(([kind])=>'chaos_'+kind);
  const factionName=id=>id==='rainbow'?'Rainbow Army':id==='chaos'?'Jack of Chaos':(KING_BY_ID[id]||{name:'Unknown'}).name;
  CARD.stone_wall.name='Wallmaker';CARD.stone_wall.role='support';CARD.stone_wall.ability='wallmaker';CARD.stone_wall.annual='wallmaker';CARD.stone_wall.desc='Builds a wall around all unlocked plots. Segment health doubles per level and grows 10% yearly.';
  CARD.g_vault.desc='Generates 4 gold per level each year; automatically levels up yearly (max level 3).';CARD.tech_overhaul.desc='Destroy a plot and level the other plots, up to their normal level 3 cap.';
  CARD.n_grove.regen=0;delete CARD.n_grove.wallGrowth;CARD.n_grove.name='Forest';CARD.n_grove.annual='forest';CARD.n_grove.desc='Each year adjacent troops gain 2% health per level.';
  CARD.n_heal.spell={kind:'wall',value:25};CARD.n_heal.desc='Permanently strengthen wall segments by 25 HP.';
  CARD.stone_heal.spell={kind:'wall',value:25};CARD.stone_heal.desc='Permanently strengthen wall segments by 25 HP.';
  CARD.o_squire.name='Soldier';CARD.o_archer.name='Archer';CARD.o_knight.name='Paladin';CARD.o_keep.name='Scout Tower';
  Object.assign(CARD.o_squire,{hp:24,atk:4,speed:.5,baseSquad:9,levelAtk:1.25,levelHp:1.2,desc:'Balanced melee troop. Gains damage as new units join.'});
  Object.assign(CARD.o_archer,{hp:14,atk:2,speed:.625,baseSquad:9,levelAtk:1.25,levelHp:1.25,desc:'Weak but fast ranged attacks.'});
  Object.assign(CARD.o_knight,{hp:30,atk:8,speed:.25,baseSquad:3,levelAtk:1.5,levelHp:1.1,desc:'Melee tank. Permanent damage bonuses also increase its health.'});
  CARD.n_procreate.desc='Add 9 permanent fighters to one troop plot (squad safety cap 120).';CARD.n_forest.desc='Each year adjacent troops gain 2% health per level.';CARD.nomad_migration.desc='Move a plot to an adjacent empty plot and gain 10% attack and health.';
  KING_BY_ID.order.start=['o_squire','o_archer','o_farm','o_smith','o_keep','o_wild','o_coat','o_knight'];
  KING_BY_ID.arcane.start=['a_app','a_mage','a_obelisk','a_static','a_enchant','a_mana','a_golem','a_app'];
  KING_BY_ID.greed.start=['g_merc','g_vault','g_cross','g_mortgage','g_invest','g_mint','g_champ','g_merc'];
  KING_BY_ID.blood.start=['b_warband','b_bomber','b_cemetery','b_sacrifice','b_altar','b_zerk','b_warrior','b_bomber'];
  KING_BY_ID.nature.start=['n_sprout','n_thorn','n_forest','n_procreate','n_druid','n_treant','n_grove','n_sprout'];
  KING_BY_ID.nomads.start=['nomad_raider','nomad_bow','nomad_camp','nomad_migration','nomad_watch','nomad_rider','nomad_call','nomad_raider'];
  KING_BY_ID.progress.start=['tech_scout','tech_guard','tech_lab','tech_overhaul','tech_cannon','tech_cash','tech_surge','tech_scout'];
  KING_BY_ID.time.start=['time_warper','time_bow','time_dial','time_echo','time_guard','time_tower','time_stasis','time_blade'];
  KING_BY_ID.stone.start=['stone_warden','stone_wall','stone_trap','stone_ballista','stone_forge','stone_heal','stone_slinger','stone_wall'];

  // Compendium additions with explicit effects. Numbers not specified there are
  // intentionally prototype defaults; each mechanic is independent of artwork.
  def('n_elf',C({king:'nature',type:'unit',role:'ranged',rarity:'rare',name:'Elf',hp:18,atk:12,range:8,speed:.8,cost:8,ability:'farthest',desc:'Long-range archer prioritising the most distant enemy in range.'}));
  def('n_clone',C({king:'nature',type:'spell',rarity:'rare',name:'Clone',target:'plot',spell:{kind:'clone'},cost:8,desc:'Add a copy of the target plot’s card to your hand.'}));
  def('b_vampirism',C({king:'blood',type:'spell',rarity:'rare',name:'Vampirism',target:'plot',spell:{kind:'vampirism'},cost:8,desc:'Enchanted units heal for 25% of damage dealt per stack.'}));
  def('b_carnage',C({king:'blood',type:'spell',rarity:'rare',name:'Carnage',target:'plot',spell:{kind:'carnage'},cost:8,desc:'On death each enchanted unit deals 10% of its maximum health in an area per stack.'}));
  def('tech_rat',C({king:'progress',type:'unit',role:'melee',rarity:'rare',name:'Lab Rat',hp:20,atk:7,range:1,speed:1.1,cost:7,ability:'labrat',desc:'No normal level cap. Gains a level when an orthogonally adjacent plot levels up; chain reactions are bounded.'}));
  def('n_poison',C({king:'nature',type:'spell',rarity:'rare',name:'Poison Vial',target:'plot',spell:{kind:'poison_vial'},cost:8,desc:'Each hit adds a poison stack. In this prototype each stack deals 1 damage per second for 3 seconds.'}));
  def('nomad_swords',C({king:'nomads',type:'spell',rarity:'rare',name:'Swords',target:'plot',spell:{kind:'swords'},cost:8,desc:'Permanently add the higher of 5 attack or 5% of current attack.'}));
  def('nomad_shields',C({king:'nomads',type:'spell',rarity:'rare',name:'Shields',target:'plot',spell:{kind:'shields'},cost:8,desc:'Permanently add the higher of 5 health or 5% of current health.'}));
  def('stone_quarry',C({king:'stone',type:'building',role:'support',rarity:'rare',name:'Quarry',hp:45,cost:8,annual:'quarry',desc:'Each year all towers and the base gain 2% attack per level.'}));
  def('tech_defender',C({king:'progress',type:'unit',role:'tank',rarity:'rare',name:'Defender',hp:60,atk:0,range:1,speed:.8,cost:8,ability:'reflect',desc:'Defensive troop with no attack; reflects damage taken to its attacker.'}));
  def('tech_executioner',C({king:'progress',type:'unit',role:'ranged',rarity:'rare',name:'Executioner',hp:18,atk:12,range:4,speed:.8,cost:8,ability:'lowesthp',desc:'Ranged fighter prioritising the enemy with the lowest current health in range.'}));
  def('tech_recycler',C({king:'progress',type:'building',role:'support',rarity:'rare',name:'Recycler',hp:45,cost:8,ability:'recycler',desc:'Each pit discard gives adjacent plots +2% attack and health.'}));
  Object.assign(CARD.g_vault,{income:3,desc:'Generates 3 gold per level each year.'});
  CARD.g_merc.desc='One fighter per 15 gold held, per level; prototype formation cap 120.';
  Object.assign(CARD.g_invest,{name:'Over-Invest',desc:'Spend 30 gold to permanently increase attack, health and attack speed by 15%.'});
  CARD.g_mortgage.desc='Destroy a plot and receive 30 gold per plot level.';CARD.tech_overhaul.desc='Destroy a plot to level up two random plots; each later Overhaul affects one more.';
  KING_BY_ID.greed.capital.name='Palace';KING_BY_ID.blood.capital.name='Pagoda';KING_BY_ID.nature.capital.name='Treant';
  KING_BY_ID.nomads.capital.name='Warlord';KING_BY_ID.stone.capital.name='Stronghold';KING_BY_ID.progress.capital.name='Mothership';KING_BY_ID.time.capital.name='Bastion';
  KING_BY_ID.nature.start=['n_elf','n_elf','n_forest','n_procreate','n_clone','n_poison','n_treant','n_sprout'];
  KING_BY_ID.progress.start=['tech_rat','tech_defender','tech_executioner','tech_recycler','tech_overhaul','tech_cannon','tech_cash','tech_scout'];
  KING_BY_ID.blood.start=['b_warband','b_bomber','b_cemetery','b_sacrifice','b_vampirism','b_carnage','b_warrior','b_bomber'];
  KING_BY_ID.greed.start=['g_merc','g_thief','g_vault','g_mortgage','g_invest','g_mint','g_champ','g_merc'];
  KING_BY_ID.stone.start=['stone_warden','stone_wall','stone_trap','stone_ballista','stone_quarry','stone_heal','stone_slinger','stone_wall'];
  KING_BY_ID.nomads.start=['nomad_raider','nomad_bow','nomad_camp','nomad_migration','nomad_swords','nomad_shields','nomad_rider','nomad_raider'];

  // The user-supplied compendium is the canonical pool for new games. Legacy
  // definitions stay in CARD solely so previously saved games can be migrated.
  TINT.rainbow='#dda9f3';
  const originalDef=(id,king,type,role,name,hp,atk,range,speed,extra={})=>def(id,{king,type,role,name,hp,atk,range,speed,cost:8,rarity:'rare',...extra});
  const U=(id,k,n,h,a,r,sp,count,ability,desc)=>originalDef(id,k,'unit',r,n,h,a,r==='ranged'||r==='caster'?4:1,sp,{baseSquad:count,ability,desc});
  const B=(id,k,n,atk,range,sp,ability,desc,annual)=>originalDef(id,k,'building',ability==='support'?'support':'tower',n,45,atk,range,sp,{ability,desc,annual});
  const T=(id,k,n,kind,desc,target='plot')=>originalDef(id,k,'spell',null,n,0,0,0,0,{target,spell:{kind},desc});
  U('a_wizard','arcane','Wizard',15,12,'caster',.5,9,'wizard','Ranged caster gains 20% attack per enchantment stack.');
  U('a_warlock','arcane','Warlock',27,2,'tank',.5,3,'warlock','Melee area attack; gains 2 maximum HP each time a Tome is played.');
  U('a_shaman','arcane','Shaman',13,4,'caster',.5,6,'shaman','Buffs other allied troops by 10% of its attack during battle.');
  B('a_spire','arcane','Spire',5,5,1,'healer','Heals the most injured friendly troop in range.');
  B('a_library','arcane','Library',0,0,1,'support','Each year has a 50% chance to duplicate an enchantment on one adjacent troop.','library');
  T('a_combustion','arcane','Combustion','combustion','Enemies killed by the bearer explode for 20% attack per stack.');
  T('a_offering','arcane','Offering','offering','Destroy a plot and receive three random Tome cards.');
  B('g_dispenser','greed','Dispenser',8,3.4,1,'dispenser','Gains 1% attack speed per gold earned while placed.');
  B('g_beacon','greed','Beacon',0,0,1,'support','Each year adds 2% attack speed per level to adjacent plots.','beacon');
  T('g_midas','greed','Midas Touch','midas','Each kill has a 2% chance per stack to grant 1 gold.');
  B('b_mangler','blood','Mangler',9,3,.8,'mangler','Each year consumes adjacent fighters to gain 2 attack each; fires area attacks.','mangler');
  B('b_demonaltar','blood',"Demon’s Altar",0,0,1,'demonaltar','Summons one Demon per level; gains 0.5% attack and health per allied death.');
  U('n_boar','nature','Boar',50,6,'tank',.7,3,'mount','Adjacent troops can ride Boars and gain 1% of their stats per Boar HP.');
  B('n_mycelium','nature','Mycelium',5,2,1,'mycelium','Summons a spore every 9 seconds; spores accumulate between battles.');
  B('n_orchard','nature','Orchard',4,4,.4,'orchard','Roots up to three enemies per level during battle.');
  Object.assign(CARD.stone_ballista,{name:'Ballista',type:'unit',role:'ranged',hp:45,atk:12,range:5,speed:.6,baseSquad:3,ability:'pierce',desc:'Siege troops fire bolts through multiple enemies.'});
  Object.assign(CARD.stone_trap,{name:'Trapper',type:'unit',role:'melee',hp:22,atk:6,range:1,speed:.8,baseSquad:3,ability:'trapper',desc:'Places traps before fighting; untriggered traps carry over.'});
  B('stone_trebuchet','stone','Trebuchet',12,5,.45,'trebuchet_tower','Fires an extra projectile per construction on your board.');
  B('stone_flame','stone','Flametower',6,1.5,1,'flame','Mobile tower deals area fire damage.');
  B('stone_cauldron','stone','Cauldron',0,0,1,'cauldron','Grants nearby troops and towers poison on their attacks.');
  T('stone_earthworks','stone','Earthworks','earthworks','Unlock adjacent plots and gain up to three copies of the target card.');
  B('tech_converter','progress','Converter',8,4,.3,'converter','Converts non-boss enemies into allied Rats with the Converter’s stats.');
  B('tech_concabulator','progress','Concabulator',0,0,1,'concabulator','When first reaching level 3, all other plots gain a level.');
  T('tech_reinforce','progress','Reinforce','reinforce','Bearer gains +1% attack each time a plot levels up.');
  T('tech_precision','progress','Precision','precision','Bearer’s first attack deals +100% damage per stack.');
  U('nomad_mob','nomads','Mob',18,4,'melee',.8,9,'mob','Large formation of fast melee fighters.');
  U('nomad_raptor','nomads','Raptor',24,7,'melee',.9,6,'mount','Mount adjacent troops; riders and raptors combine stats.');
  B('nomad_den','nomads',"Dragon’s Den",12,5,.5,'dragon','Summons a dragon; permanently gains 20% strength when a plot is destroyed.');
  Object.assign(CARD.nomad_camp,{name:'Camp',buff:null,ability:'camp',desc:'When a new plot is placed, adjacent plots gain 2% to supported stats.'});
  T('nomad_frost','nomads','Frost','frost','Hits slow enemy movement and attacks by 20%.');
  U('time_orbiter','time','Orbiter',18,8,'caster',.7,6,'orbiter','Area attacks; copies enchantments placed on adjacent plots.');
  B('time_hourglass','time','Hourglass',25,12,.08,'hourglass','Slowly charges a battlefield-wide damaging blast.');
  B('time_portal','time','Portal',0,0,1,'portal','On first reaching level 3, rewind two years.');
  B('time_amplifier','time','Amplifier',0,0,1,'amplifier','Copies received stat buffs to nearby plots.');
  T('time_adrenaline','time','Adrenaline','adrenaline','Bearer gains attack speed as battle time passes.');
  T('time_rewind','time','Rewind','rewind','Replace your remaining hand with the most recently played cards this year.','global');
  T('time_regression','time','Regression','regression','Lose one plot level while keeping current stats and unit count.');
  U('r_slime','rainbow','Slime',30,5,'melee',.7,3,'slime','Each year duplicates itself to one empty adjacent unlocked plot.');CARD.r_slime.annual='slime';
  U('r_hermit','rainbow','Lonely',45,8,'tank',.6,3,'hermit','Each year gains 10% stats per adjacent unlocked empty plot.');CARD.r_hermit.annual='hermit';
  U('r_leech','rainbow','Leech',24,4,'melee',.5,9,'leech','Every year steals 5% attack and HP from adjacent plots.');CARD.r_leech.annual='leech';
  B('r_temple','rainbow','Temple',0,0,1,'support','Each year gives one random plot +10% attack, health or speed.','temple');
  B('r_shrine','rainbow','Shrine',0,0,1,'support','Each year spends 9 gold, minus 3 per level above 1, to upgrade one random plot.','shrine');
  B('r_codex','rainbow','Broken Codex',0,0,1,'codex','On reaching level 3, gain one random Rainbow card.');
  B('r_hall','rainbow','Great Hall',0,0,1,'hall','Summons a champion inheriting half of the base’s combat stats.');
  B('r_reflector','rainbow','Reflector',11,4,.8,'reflector','Receives supported non-destructive Tome effects used on adjacent plots.');
  B('r_reactor','rainbow','Reactor',9,4,.2,'reactor','Summons Rainbow troops; gains one extra summon when a Rainbow card is used.');
  B('r_factory','rainbow','Factory',0,0,1,'support','On odd years adds one Piece of Trash per level to your hand.','factory');
  T('r_trash','rainbow','Piece of Trash','trash','Discard this card for gold.','pit');
  T('r_unify','rainbow','Unify','unify','Sacrifice adjacent troops and add their fighters to the target troop.');
  T('r_haste','rainbow','Haste','haste','Permanently increase troop movement speed by 200%.');
  T('r_echoform','rainbow','Echoform','echoform','Copy the selected plot and all its stats to an adjacent empty plot.');
  T('r_gigantify','rainbow','Gigantify','gigantify','Double the target troop’s size, attack and health.');
  T('r_patronage','rainbow','Patronage','patronage','Level the base three times. Select the base plot.');
  T('r_xray','rainbow','X-Ray','xray','Level up all plots diagonally adjacent to the target, beyond the cap.');
  T('r_mantra','rainbow','Mantra','mantra','Gain 3% attack and HP per stack whenever any plot levels up.');
  Object.assign(CARD.b_warband,{baseSquad:9,hp:12,atk:4,desc:'Fast expendable Imp swarm.'});
  Object.assign(CARD.time_warper,{baseSquad:5,hp:22,atk:10,desc:'Summons melee echoes that inherit half its stats.'});
  CARD.a_static.desc='Attacks chain +1 damage to one nearby target per Static stack.';
  // Starter decks contain exclusively the original cards listed in the compendium.
  const ORIGINAL_POOLS={
    order:['o_squire','o_knight','o_archer','o_keep','o_farm','o_smith','o_coat','o_wild'],
    arcane:['a_wizard','a_warlock','a_shaman','a_spire','a_library','a_static','a_combustion','a_offering'],
    greed:['g_merc','g_thief','g_dispenser','g_vault','g_beacon','g_midas','g_mortgage','g_invest'],
    blood:['b_warband','b_bomber','b_mangler','b_cemetery','b_demonaltar','b_carnage','b_vampirism','b_sacrifice'],
    nature:['n_elf','n_boar','n_mycelium','n_orchard','n_forest','n_poison','n_clone','n_procreate'],
    stone:['stone_ballista','stone_trap','stone_trebuchet','stone_flame','stone_cauldron','stone_quarry','stone_wall','stone_earthworks'],
    progress:['tech_defender','tech_executioner','tech_rat','tech_converter','tech_concabulator','tech_recycler','tech_reinforce','tech_precision','tech_overhaul'],
    nomads:['nomad_mob','nomad_raptor','nomad_den','nomad_camp','nomad_frost','nomad_migration','nomad_swords','nomad_shields'],
    time:['time_orbiter','time_warper','time_hourglass','time_portal','time_amplifier','time_adrenaline','time_rewind','time_regression'],
    rainbow:['r_unify','r_temple','r_shrine','r_slime','r_hermit','r_haste','r_echoform','r_gigantify','r_patronage','r_xray','r_codex','r_hall','r_mantra','r_reflector','r_reactor','r_factory','r_leech']
  };
  KINGS.forEach(k=>k.start=ORIGINAL_POOLS[k.id].slice());RAINBOW_KING.start=ORIGINAL_POOLS.rainbow.slice();
  const ORIGINAL_CARD_IDS=new Set(Object.values(ORIGINAL_POOLS).flat());

  /* ============================ DECREES (relics) ============================ */
  const DECREES = [
    { id: "d_atk", name: "Decree of Might", desc: "+12% unit attack.", eff: { unitAtk: 0.12 } },
    { id: "d_hp", name: "Decree of Vitality", desc: "+15% unit health.", eff: { unitHp: 0.15 } },
    { id: "d_gold", name: "Royal Treasury", desc: "+3 gold every year.", eff: { income: 3 } },
    { id: "d_heal", name: "Masons’ Decree", desc: "+6 wall HP each year.", eff: { wallGrowth: 6 } },
    { id: "d_draw", name: "Foresight", desc: "Draw +1 card each year.", eff: { draw: 1 } },
    { id: "d_treb", name: "Master Artillery", desc: "+2 trebuchet shots / battle.", eff: { treb: 2 } },
    { id: "d_enemy", name: "Plague Edict", desc: "Enemies have -10% health.", eff: { enemyHp: -0.1 } },
    { id: "d_shield", name: "Aegis", desc: "+20 wall HP each battle.", eff: { wallShield: 20 } }
  ];
  // Implemented compendium decrees only. Legacy entries remain available to old saves.
  DECREES.push(
    {id:'dc_artillery',name:'Artillery',desc:'Towers gain +50% attack speed.',eff:{towerSpeed:.5},max:20},
    {id:'dc_feast',name:'Feast',desc:'Double troop maximum health.',eff:{feast:1},max:20},
    {id:'dc_strength',name:'Strength',desc:'Troops and towers gain +30% attack damage.',eff:{unitAtk:.3},max:20},
    {id:'dc_loan',name:'Loan',desc:'Immediately gain 99 gold.',eff:{},max:20},
    {id:'dc_explore',name:'Exploration',desc:'Unlock up to 3 random plots adjacent to your kingdom.',eff:{},max:20},
    {id:'dc_logistics',name:'Logistics',desc:'Receive 9 free rerolls.',eff:{},max:20},
    {id:'dc_overwork',name:'Overwork',desc:'Annual support effects trigger one additional time.',eff:{overwork:1},max:2},
    {id:'dc_supplies',name:'Supplies',desc:'Receive copies of your king’s starter cards.',eff:{},max:20},
    {id:'dc_armory',king:'order',name:'Armory',desc:'All active troops gain 3 Steel Coat stacks.',eff:{},max:20},
    {id:'dc_twinshot',king:'order',name:'Twinshot',desc:'Archers fire one extra projectile per attack.',eff:{twinshot:1},max:20},
    {id:'dc_freshmen',king:'order',name:'Freshmen',desc:'Newly placed troops begin with double attack and health.',eff:{freshmen:1},max:1},
    {id:'dc_development',king:'order',name:'Development',desc:'Gain one Wildcard for each unlocked empty plot.',eff:{},max:20},
    {id:'dc_staticfields',king:'arcane',name:'Static Fields',desc:'Double the Citadel’s attack speed.',eff:{staticfields:1},max:20},
    {id:'dc_reenchant',king:'arcane',name:'Re-enchant',desc:'Double the existing enchantment stacks on your troops.',eff:{},max:2},
    {id:'dc_salvage',king:'greed',name:'Salvage',desc:'Triple gold from pit discards for each stack.',eff:{salvage:1},max:3},
    {id:'dc_mecenate',king:'greed',name:'Mecenate',desc:'Halve merchant prices for each stack.',eff:{mecenate:1},max:2},
    {id:'dc_fertility',king:'nature',name:'Fertility',desc:'Receive 3 Procreate cards.',eff:{},max:3},
    {id:'dc_nettle',king:'nature',name:'Nettle',desc:'Your Treant healing zone also damages enemies.',eff:{nettle:1},max:1},
    {id:'dc_engineering',king:'stone',name:'Engineering',desc:'Double tower attack damage.',eff:{engineering:1},max:1},
    {id:'dc_barricade',king:'stone',name:'Barricade',desc:'Walls reflect 10% of damage to the attacker.',eff:{barricade:1},max:1},
    {id:'dc_dynamites',king:'stone',name:'Dynamites',desc:'Double Trapper attack damage.',eff:{dynamites:1},max:1},
    {id:'dc_futurism',king:'progress',name:'Futurism',desc:'Progress troop plots can exceed level 3.',eff:{futurism:1},max:1},
    {id:'dc_mutate',king:'progress',name:'Mutate',desc:'Double the level of each active Lab Rat.',eff:{},max:2}
  );
  DECREES.push(
    {id:'dc_fireball',king:'order',name:'Fireball',desc:'Castle attacks leave a damaging fire area.',eff:{fireball:1},max:1},
    {id:'dc_abracadabra',king:'arcane',name:'Abracadabra',desc:'10% of enemies become harmless frogs at the start of battle.',eff:{frogs:1},max:1},
    {id:'dc_glass',king:'arcane',name:'Glass Staffs',desc:'Wizards gain 100 attack but have 1 HP.',eff:{glass:1},max:1},
    {id:'dc_spiremania',king:'arcane',name:'Spiremania',desc:'Double the number of Spire healing rays.',eff:{spiremania:1},max:20},
    {id:'dc_burglary',king:'greed',name:'Burglary',desc:'All active troops gain 2 Midas Touch stacks.',eff:{},max:20},
    {id:'dc_insurance',king:'greed',name:'Insurance',desc:'Gain 1 gold for every 9 allied deaths.',eff:{insurance:1},max:20},
    {id:'dc_scimitars',king:'greed',name:'Scimitars',desc:'Thief attacks always critically strike.',eff:{scimitars:1},max:1},
    {id:'dc_covenant',king:'blood',name:'Covenant',desc:'Double the stats of active Demon’s Altars.',eff:{},max:20},
    {id:'dc_embalming',king:'blood',name:'Embalming',desc:'10% of slain enemies become allied Imps.',eff:{embalming:1},max:1},
    {id:'dc_evilpact',king:'blood',name:'Evil Pact',desc:'Double the Pagoda Imp summon limit.',eff:{evilpact:1},max:3},
    {id:'dc_fireworks',king:'blood',name:'Fireworks',desc:'Double Bomber explosion radius.',eff:{fireworks:1},max:2},
    {id:'dc_transmutation',king:'blood',name:'Transmutation',desc:'Replace all active troop plots with level 3 Imps.',eff:{},max:1},
    {id:'dc_populate',king:'nature',name:'Populate',desc:'Add one extra fighter whenever fighters are recruited.',eff:{populate:1},max:2},
    {id:'dc_revitalize',king:'nature',name:'Revitalize',desc:'Double healing effects.',eff:{revitalize:1},max:2},
    {id:'dc_towerdome',king:'stone',name:'Towerdome',desc:'Stronghold summons turrets twice as fast.',eff:{towerdome:1},max:3},
    {id:'dc_gentrify',king:'progress',name:'Gentrify',desc:'Each year level one random plot.',eff:{gentrify:1},max:1},
    {id:'dc_ultragravity',king:'progress',name:'Ultragravity',desc:'Double Mothership attack range.',eff:{ultragravity:1},max:1},
    {id:'dc_frankenstein',king:'progress',name:'Frankensteinian',desc:'Converters gain Bomber attack and HP.',eff:{frankenstein:1},max:1},
    {id:'dc_pillage',king:'nomads',name:'Pillage',desc:'Mortgage and Offering trigger an additional time; Dragon’s Dens grow twice per destruction.',eff:{pillage:1},max:1},
    {id:'dc_smithy',king:'nomads',name:'Smithy',desc:'Swords and Shields apply double their usual effect.',eff:{smithy:1},max:1},
    {id:'dc_cryoflame',king:'nomads',name:'Cryoflame',desc:'Dragons fire one additional blast.',eff:{cryoflame:1},max:1},
    {id:'dc_frostbite',king:'nomads',name:'Frostbite',desc:'Frost also applies damage over time.',eff:{frostbite:1},max:1},
    {id:'dc_settlement',king:'nomads',name:'Settlement',desc:'Newly placed troops and towers have double attack and HP.',eff:{settlement:1},max:1},
    {id:'dc_devolve',king:'time',name:'Devolve',desc:'Enemies start with 20% less health and damage.',eff:{devolve:1},max:1},
    {id:'dc_fracture',king:'time',name:'Fracture',desc:'Enemy scaling lags two years behind.',eff:{fracture:1},max:1},
    {id:'dc_temporalshift',king:'time',name:'Temporal Shift',desc:'Portals rewind one additional year.',eff:{temporalshift:1},max:20},
    {id:'dc_catharsis',name:'Catharsis',desc:'All troops match your highest troop attack in battle.',eff:{catharsis:1},max:1},
    {id:'dc_eyeglass',name:'Eyeglass',desc:'Troops and towers gain +20% critical chance.',eff:{eyeglass:1},max:5},
    {id:'dc_gunpowder',name:'Gunpowder',desc:'Explosion radius increases by 30%.',eff:{gunpowder:.3},max:5},
    {id:'dc_ironfist',name:'Iron Fist',desc:'Double critical damage.',eff:{ironfist:1},max:1},
    {id:'dc_poisonthorns',name:'Poison Thorns',desc:'Attackers receive poison when hitting troops.',eff:{poisonthorns:1},max:20},
    {id:'dc_rebirth',name:'Rebirth',desc:'Restore all lost lives.',eff:{},max:20},
    {id:'dc_venom',name:'Venom',desc:'Double poison stacks applied.',eff:{venom:1},max:3},
    {id:'dc_warhorns',name:'War Horns',desc:'Summoned units gain 50% attack and HP.',eff:{warhorns:.5},max:20},
    {id:'dc_weakspot',name:'Weakspot',desc:'Poisoned, slowed or rooted enemies take 50% more damage.',eff:{weakspot:1},max:1},
    {id:'dc_gambling',name:'Gambling',desc:'After victory receive two random cards instead of choosing loot.',eff:{gambling:1},max:1},
    {id:'dc_longterm',name:'Longtermism',desc:'Choose three decrees at the next Royal Council.',eff:{},max:20},
    {id:'dc_payroll',name:'Payroll',desc:'The first hand reroll each year gives 10 gold instead of costing gold.',eff:{payroll:1},max:1},
    {id:'dc_refraction',name:'Refraction',desc:'Replace your hand with random Rainbow cards.',eff:{},max:20},
    {id:'dc_wishing',name:'Wishing Well',desc:'Get three copies of the next card discarded into the Pit.',eff:{wishingwell:1},max:20},
    {id:'dc_havoc',name:'Havoc',desc:'Pit discards gain an extra 9 gold.',eff:{havoc:1},max:20}
  );

  const DECREE_BY_ID = {}; DECREES.forEach(d => DECREE_BY_ID[d.id] = d);
  function decreePool(s){return DECREES.filter(d=>d.id.startsWith('dc_')&&(!d.king||s.isJoker||d.king===s.kingId) && s.decrees.filter(x=>x.id===d.id).length<(d.max||1));}
  function immediateDecree(s,d){
    if(d.id==='dc_loan'){s.gold+=99;s.stats.goldEarned+=99;onGoldReceived(s,99);}
    if(d.id==='dc_rebirth')s.lives=3;
    if(d.id==='dc_longterm')s._nextCouncilPicks=3;
    if(d.id==='dc_refraction')s.hand=s.hand.map(()=>makeCard(pick(ORIGINAL_POOLS.rainbow)));
    if(d.id==='dc_logistics')s.freeRerollLeft=(s.freeRerollLeft||0)+9;
    if(d.id==='dc_explore')for(let i=0;i<3;i++){const candidates=[];for(let r=0;r<s.gridSize;r++)for(let c=0;c<s.gridSize;c++)if(canUnlock(s,c,r))candidates.push({c,r});if(!candidates.length)break;const q=pick(candidates);s.unlocked[plotKey(q.c,q.r)]=true;}
    if(d.id==='dc_supplies')KING_BY_ID[s.kingId].start.forEach(id=>addCard(s,id));
    if(d.id==='dc_fertility')for(let i=0;i<3;i++)addCard(s,'n_procreate');
    if(d.id==='dc_development')for(let r=0;r<s.gridSize;r++)for(let c=0;c<s.gridSize;c++)if(s.unlocked[plotKey(c,r)]&&!s.board[r][c]&&!(c===s.capital.c&&r===s.capital.r))addCard(s,'o_wild');
    s.board.forEach(row=>row.forEach(z=>{if(!z)return;
      if(d.id==='dc_armory'&&defOf(z).type==='unit')z.coats=(z.coats||0)+3;
      if(d.id==='dc_burglary'&&defOf(z).type==='unit')z.midas=(z.midas||0)+2;
      if(d.id==='dc_covenant'&&z.defId==='b_demonaltar')buffStats(z,1);
      if(d.id==='dc_transmutation'&&defOf(z).type==='unit'){z.defId='b_warband';z.level=3;}
      if(d.id==='dc_reenchant'&&defOf(z).type==='unit')['coats','static','vampirism','carnage','poison_vial','combustion','midas','reinforce','precision','frost','adrenaline','mantra'].forEach(k=>{if(z[k])z[k]*=2;});
      if(d.id==='dc_mutate'&&z.defId==='tech_rat')z.level=(z.level||1)*2;
    }));
  }


  /* ============================ PERKS (meta) ============================ */
  // king-specific + shared. cost in perk points.
  const PERKS = [
    // shared
    { id: "p_startgold", name: "War Chest", desc: "Start each run with +20 gold.", king: "shared", cost: 1, eff: { startGold: 20 } },
    { id: "p_caphp", name: "Fortified Walls", desc: "+30 wall HP.", king: "shared", cost: 1, eff: { capHP: 30 } },
    { id: "p_draw", name: "Keen Eye", desc: "+1 card drawn per year.", king: "shared", cost: 1, eff: { draw: 1 } },
    { id: "p_treb", name: "Siege Engineer", desc: "+2 trebuchet shots.", king: "shared", cost: 1, eff: { treb: 2 } },
    { id: "p_income", name: "Tax Reform", desc: "+2 gold / year.", king: "shared", cost: 1, eff: { income: 2 } },
    { id: "p_atk", name: "Drill Sergeant", desc: "+8% unit attack.", king: "shared", cost: 2, eff: { unitAtk: 0.08 } },
    { id: "p_hp", name: "Field Medic", desc: "+10% unit health.", king: "shared", cost: 2, eff: { unitHp: 0.10 } },
    { id: "p_reroll", name: "Diplomat", desc: "First reroll each year is free.", king: "shared", cost: 1, eff: { freeReroll: 1 } }
  ];
  // a couple per-king signature perks
  KINGS.forEach((k, i) => {
    PERKS.push({ id: "pk_" + k.id + "_1", name: k.name + "'s Doctrine", desc: "+15% attack for " + k.name + " cards.", king: k.id, cost: 2, eff: { kingAtk: { king: k.id, v: 0.15 } } });
    PERKS.push({ id: "pk_" + k.id + "_2", name: k.name + "'s Legacy", desc: "+15% health for " + k.name + " cards.", king: k.id, cost: 2, eff: { kingHp: { king: k.id, v: 0.15 } } });
  });
  const PERK_BY_ID = {}; PERKS.forEach(p => PERK_BY_ID[p.id] = p);

  /* ============================ EVENTS ============================ */
  const EVENTS = [
    { id: "e_merc", title: "Mercenary Band", text: "A ragged band offers service — for a price.",
      choices: [
        { label: "Hire them (-15 gold)", desc: "Gain a Mercenary card.", eff: s => { s.gold -= 15; addCard(s, "g_merc"); toast("Hired a Mercenary."); } },
        { label: "Send them away", desc: "Keep your gold.", eff: s => toast("They leave grumbling.") }
      ] },
    { id: "e_shrine", title: "Ancient Shrine", text: "A shrine hums with power. Pray, or loot it?",
      choices: [
        { label: "Pray", desc: "Gain a random Decree.", eff: s => { grantDecree(s); toast("A Decree empowers you."); } },
        { label: "Loot", desc: "+25 gold.", eff: s => { s.gold += 25; toast("+25 gold."); } }
      ] },
    { id: "e_famine", title: "Hard Winter", text: "Food is scarce this year.",
      choices: [
        { label: "Ration (-10 wall HP)", desc: "Save gold.", eff: s => { s.wallBonus=(s.wallBonus||0)-10; toast("Walls weakened."); } },
        { label: "Buy grain (-12 gold)", desc: "Stay strong.", eff: s => { s.gold -= 12; toast("Grain bought."); } }
      ] },
    { id: "e_wanderer", title: "Wandering Mage", text: "A mage offers a lesson in exchange for lodging.",
      choices: [
        { label: "Accept", desc: "Gain an Arcane card.", eff: s => { addCard(s, pick(ORIGINAL_POOLS.arcane)); toast("Learned arcane arts."); } },
        { label: "Decline", desc: "Nothing happens.", eff: s => {} }
      ] },
    { id: "e_revolt", title: "Tax Revolt", text: "Your people demand relief.",
      choices: [
        { label: "Lower taxes", desc: "-15 gold, strengthen walls by 15.", eff: s => { s.gold -= 15; s.wallBonus=(s.wallBonus||0)+15; toast("Walls strengthened."); } },
        { label: "Crush it", desc: "+20 gold, -10 wall HP.", eff: s => { s.gold += 20; s.wallBonus=(s.wallBonus||0)-10; toast("Dissidents silenced."); } }
      ] },
    { id: "e_relic", title: "Battlefield Relic", text: "You find a relic among the corpses.",
      choices: [
        { label: "Take it", desc: "Gain a random Decree.", eff: s => { grantDecree(s); toast("Decree acquired."); } },
        { label: "Sell it", desc: "+30 gold.", eff: s => { s.gold += 30; toast("+30 gold."); } }
      ] }
  ];

  /* ============================ QUESTS ============================ */
  const QUESTS = [
    { id: "q_default", name: "Royal Campaign", desc: "The standard 33-year road to become King of Kings.", mods: {} },
    { id: "q_paci", name: "Pacifist", desc: "Start with no gold and reduced income. Outlast on cunning alone.", mods: { startGold: 0, incomeMalus: 4, startDeckTrim: true } },
    { id: "q_glass", name: "Glass Cannon", desc: "Walls have half health, but units hit +40% harder.", mods: { wallScale: 0.5, unitAtk: 0.4 } },
    { id: "q_swarm", name: "Swarmlord", desc: "Nature cards in an endless campaign.", mods: { forceKing: "nature", endless: true } },
    { id: "q_marathon", name: "Marathon (King III)", desc: "Endless on the hardest scaling.", mods: { endless: true, difficulty: 3 } },
    { id: "q_beggar", name: "Beggar King", desc: "Start with 0 gold, but loot gives 2 cards each year.", mods: { startGold: 0, doubleLoot: true } }
  ];

  /* ============================ DIFFICULTY ============================ */
  const DIFF = {
    1: { name: "King I", wave: 1.08, hp: 1.6, atk: 1.5 },
    2: { name: "King II", wave: 1.17, hp: 2.1, atk: 1.9 },
    3: { name: "King III", wave: 1.27, hp: 2.7, atk: 2.4 }
  };

  // Campaign calendar: planned events are mechanical, not merely decorative.
  const CALENDAR = {4:'Council',6:'Prophecy',8:'War',10:'Merchant',12:'Free plot',14:'Council',16:'Blessing',19:'Free plot',21:'Council',23:'Peace',25:'Merchant',27:'Free plot',29:'Council',31:'Merchant',33:'Final'};
  function eventAt(year) {
    if(year>33 && year%33===0)return 'Final';
    if (CALENDAR[year]) return CALENDAR[year];
    if (year>=34) { const k=(year-34)%11; return ({1:'War',3:'Council',6:'Merchant',8:'Peace',10:'Chaos'})[k] || 'Battle'; }
    return 'Battle';
  }
  function isShopYear(s){ return eventAt(s.year)==='Merchant'; }
  const STYLE = {
    order:'Disciplined line: +5% unit health.',
    greed:'Wealth hires mercenaries: +1 Mercenary fighter per 20 gold (up to 3 extra).',
    plague:'Plague attacks poison enemies for 3 damage per second for 3 seconds.',
    blood:'Blood troops heal 12% of the damage they deal.',
    nature:'Living troops regenerate 1 health per second.',
    frost:'Frost attacks slow opponents by 30% for 2 seconds.',
    war:'War projectiles splash nearby enemies for 25% damage.',
    swarm:'Brood units deploy 2 extra fighters per plot.',
    arcane:'Arcane casters deal 20% extra damage.',
    stone:'Wallmaker surrounds the unlocked kingdom with breakable walls.',
    progress:'Upgrading a Progress plot also levels adjacent occupied plots by one (up to level 3).',
    time:'Time troops recover 35% health the first time they fall each battle.',
    nomads:'Nomad troops move 50% faster.',
    rainbow:'Custom ruler: all deck, loot and merchant cards come from the Rainbow Army pool.'
  };
  /* ============================ STATE ============================ */
  let S = null;          // current run
  let preferredSpeed=load('9realms_speed',1);if(![1,2,4].includes(preferredSpeed))preferredSpeed=1;
  let META = load("9realms_meta", { xp: {}, spent: 0, perks: {}, best: { year: 0, kings: 0, score: 0 }, settings: { sfx: true } });
  let selectedKing = null;
  let selectedPerks = {}; // kingId -> [perkId]
  const app = () => document.getElementById("app");

  /* ============================ META HELPERS ============================ */
  function totalXP() { let t = 0; for (const k in META.xp) t += META.xp[k]; return t; }
  function availPoints() { return Math.floor(totalXP() / 8) - (META.spent || 0); }
  function gatherPerkEff(s) {
    const e = { startGold: 0, capHP: 0, draw: 0, treb: 0, income: 0, unitAtk: 0, unitHp: 0, freeReroll: 0, kingAtk: {}, kingHp: {} };
    const owned = META.perks || {};
    for (const id in owned) {
      const p = PERK_BY_ID[id]; if (!p) continue;
      applyEff(e, p.eff);
    }
    // quest/run modifiers counted separately
    return e;
  }
  function applyEff(e, eff) {
    if (!eff) return;
    for (const k in eff) {
      if (k === "kingAtk" || k === "kingHp") { e[k][eff[k].king] = (e[k][eff[k].king] || 0) + eff[k].v; }
      else e[k] = (e[k] || 0) + eff[k];
    }
  }

  /* ============================ CARD INSTANCES ============================ */
  function makeCard(defId, level) {
    return { uid: uid(), defId: defId, level: level || 1 };
  }
  function addCard(s, defId, level) { if(s.kingId==='rainbow'&&defId!=='r_trash'&&!ORIGINAL_POOLS.rainbow.includes(defId))defId=pick(ORIGINAL_POOLS.rainbow);const c = makeCard(defId, level); s.hand.push(c); return c; }
  function defOf(c) { return CARD[c.defId]; }
  function isUnit(c) { const d = defOf(c); return d.type === "unit"; }
  function isBuilding(c) { const d = defOf(c); return d.type === "building"; }
  function isSpell(c) { const d = defOf(c); return d.type === "spell"; }

  // computed combat stats for a placed card given level + buffs + global mults
  function computeStats(s, inst, buff) {
    const d = defOf(inst);
    const lvl = inst.level || 1;
    const lm = 1 + 0.25 * (lvl - 1);
    let atk = (d.atk || 0) * (d.levelAtk?Math.pow(d.levelAtk,lvl-1):lm), hp = (d.hp || 1) * (d.levelHp?Math.pow(d.levelHp,lvl-1):lm);
    let spd = d.speed || 1, range = d.range || 0;
    const pe = s._perkEff, de = s._decreeEff;
    if (d.type === "unit" || (d.type === "building" && (d.atk || 0) > 0)) {
      let atkMul = 1 + (s._questUnitAtk || 0), hpMul = 1;
      const passive=KING_BY_ID[s.kingId].passive || {}; atkMul += passive.unitAtk || 0; hpMul += passive.unitHp || 0;
      if(d.king === "arcane" && d.role === "caster") atkMul += .2;if(d.ability==='wizard')atkMul+=.2*['coats','static','vampirism','carnage','poison_vial','combustion','midas','reinforce','precision','frost','adrenaline','mantra'].reduce((n,k)=>n+(inst[k]||0),0);
      if(d.king === "order" && d.type === "unit") hpMul += .05;
      if (s.prophecy && s.prophecy.active && s.prophecy.c === inst.c && s.prophecy.r === inst.r) atkMul += .25;
      if (pe) { atkMul += (pe.unitAtk || 0); hpMul += (pe.unitHp || 0); if (pe.kingAtk && pe.kingAtk[d.king]) atkMul += pe.kingAtk[d.king]; if (pe.kingHp && pe.kingHp[d.king]) hpMul += pe.kingHp[d.king]; }
      if (de) { atkMul += (de.unitAtk || 0); hpMul += (de.unitHp || 0); }
      atk *= atkMul; hp *= hpMul;
    }
    spd *= 1+(inst.growthSpd||0);if(d.type==='building'&&d.role==='tower'){spd*=1+(de.towerSpeed||0);if(de.engineering)atk*=2;if(de.dynamites&&d.ability==='trap')atk*=2;}if(d.type==='unit')hp*=Math.pow(2,de.feast||0);
    atk *= 1+(inst.growthAtk||0); hp *= 1+(inst.growthHp||0)+(inst.defId==='o_knight'?(inst.growthAtk||0):0);atk+=(inst.flatAtk||0);hp+=(inst.flatHp||0);
    if(inst.defId==='o_squire')atk*=1+Math.max(0,squadCount(s,inst)-9)*.01;
    if(inst.defId==='o_knight')hp+=(inst.flatAtk||0);if(inst.defId==='a_wizard'&&de.glass){atk+=100;hp=1;}if(inst.defId==='tech_converter'&&de.frankenstein){atk=CARD.b_bomber.atk;hp=CARD.b_bomber.hp;}
    if (buff) { atk *= (1 + (buff.atk || 0)); spd *= (1 + (buff.spd || 0)); hp *= (1 + (buff.hp || 0)+(inst.defId==='o_knight'?(buff.atk||0):0)); }
    hp=Math.max(1,hp);atk=Math.max(0,atk);return { atk: atk, hp: hp, maxHp: hp, spd: spd, range: range, d: d };
  }

  /* ============================ NEW RUN ============================ */
  function newRun(opts) {
    opts = opts || {};
    const mode = opts.mode || "campaign";
    const king = KING_BY_ID[opts.king || "order"];
    const quest = QUESTS.find(q => q.id === (opts.quest || "q_default")) || QUESTS[0];
    const difficulty = quest.mods.difficulty || opts.difficulty || 1;
    const diff = DIFF[difficulty];
    const pe = gatherPerkEff();
    const de = {}; // decree effs accumulated during run

    let startKing = king.id;
    if (quest.mods.forceKing) startKing = quest.mods.forceKing;
    if (opts.joker) startKing = opts.joker.king;
    const sk = KING_BY_ID[startKing];

    let gridSize = opts.joker ? opts.joker.grid : 5;
    let startGold = (opts.joker ? opts.joker.gold : (quest.mods.startGold !== undefined ? quest.mods.startGold : 22)) + (pe.startGold || 0);
    let capHP = (opts.joker ? opts.joker.capHP : (quest.mods.capHP !== undefined ? quest.mods.capHP : sk.capital.hp + 15)) + (pe.capHP || 0);
    let drawN = 3 + (pe.draw || 0) + (quest.mods.draw || 0);
    let trebMax = 3 + (pe.treb || 0) + (de.treb || 0);
    let income = (sk.passive.income || 0) + (pe.income || 0) - (quest.mods.incomeMalus || 0);

    // build starting deck
    let deckIds = sk.start.slice();
    if(opts.joker && Array.isArray(opts.joker.cards) && opts.joker.cards.length===9 && new Set(opts.joker.cards).size===9 && opts.joker.cards.every(id=>CARD[id]&&ORIGINAL_CARD_IDS.has(id)))deckIds=opts.joker.cards.slice();
    if (quest.mods.startDeckTrim) deckIds = deckIds.slice(0, 5);
    if (quest.mods.forceKing === "swarm") deckIds = ORIGINAL_POOLS.nature.slice();

    const s = {
      mode, questId: quest.id, kingId: sk.id, kingName: sk.name, color: sk.color, isJoker: mode==='joker', jokerDeck: opts.joker&&opts.joker.cards?opts.joker.cards.slice():null,
      difficulty, diff,
      wallBonus: opts.joker?(opts.joker.wallBonus||0):0, wallScale: quest.mods.wallScale || 1, lives: 3, chaos: 0, year: 1, maxYear: (opts.endless || mode === "endless" || quest.mods.endless || mode === "pvp") ? 9999 : 33,
      gold: startGold, capitalHP: capHP, capitalMax: capHP,
      gridSize, board: null, unlocked: {}, expansionCredits: 0, shopYear: 0, councilChoices: [], diplomat: null, prophecy: null, deck: [], hand: [],
      decrees: [], blessings: [],
      diplomacy: {}, warring: [],
      log: [], stats: { kingsDefeated: 0, enemiesKilled: 0, goldEarned: 0, battles: 0 },
      trebMax, trebUsed: 0, freeRerollLeft: pe.freeReroll || 0,
      incomeBase: income,
      drawN,
      _perkEff: pe, _decreeEff: de, _questUnitAtk: quest.mods.unitAtk || 0,
      shop: [], rerolls: 0,
      leaderboard: null,
      pendingSpell: null, doubleLoot: !!quest.mods.doubleLoot,
      over: false, won: false
    };
    // deck
    deckIds.forEach(id => s.deck.push(makeCard(id)));
    // diplomacy: war with 3 random other kings initially
    const others = KINGS.filter(k => k.id !== s.kingId).map(k => k.id);
    shuffle(others);
    s.warring = others.slice(0, mode === "pvp" ? 8 : 3);
    others.forEach(k => { s.diplomacy[k] = s.warring.includes(k) ? "war" : "peace"; });
    s.diplomacy[s.kingId] = "self";
    if (mode === "pvp") {
      // simulated rivals leaderboard
      s.leaderboard = others.slice(0, 8).map(k => ({ id: k, name: KING_BY_ID[k].name, score: ri(8, 30), alive: true }));
    }
    // board init
    initBoard(s, !opts.joker || !!opts.joker.centralOnly);
    // initial decrees from quest? none
    logMsg(s, "Reign of " + s.kingName + " begins. Year 1.");
    return s;
  }

  function plotKey(c,r) { return c + "," + r; }
  function initBoard(s, centralOnly) {
    const n=s.gridSize; s.board=[]; s.unlocked={};
    for(let r=0;r<n;r++){const row=[];for(let c=0;c<n;c++){row.push(null);if(!centralOnly || n!==5 || (c>=1&&c<=3&&r>=1&&r<=3))s.unlocked[plotKey(c,r)]=true;}s.board.push(row);}
    s.capital={c:centralOnly?1:0,r:Math.floor(n/2)};
  }
  function canUnlock(s,c,r) {
    if(c<0||r<0||c>=s.gridSize||r>=s.gridSize||s.unlocked[plotKey(c,r)])return false;
    return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>!!s.unlocked[plotKey(c+dx,r+dy)]);
  }
  function unlockPlot(s,c,r) {
    if(!s.expansionCredits || !canUnlock(s,c,r))return false;
    s.unlocked[plotKey(c,r)]=true;s.expansionCredits--;s._placingExpansion=false;
    logMsg(s,'Free plot unlocked!', 'g');toast('Free plot unlocked');renderBoard();renderHUD();renderSide();const b=$('#expandBtn');if(b){b.disabled=!s.expansionCredits;b.textContent='🏰 Free Plot'+(s.expansionCredits?' ('+s.expansionCredits+')':'');}saveRun(s);return true;
  }

  function logMsg(s, m, cls) { s.log.unshift({ m, cls: cls || "" }); if (s.log.length > 60) s.log.pop(); }

  /* ============================ DECREES / BLESSINGS ============================ */
  function grantDecree(s) {
    const owned = s.decrees.map(d => d.id);
    const pool = decreePool(s);
    const d = pool.length ? pick(pool) : pick(DECREES);
    s.decrees.push(d);
    applyDecreeEff(s, d); immediateDecree(s,d);
    return d;
  }
  function applyDecreeEff(s, d) {
    const e = s._decreeEff;
    for (const k in d.eff) {
      if (k === "kingAtk" || k === "kingHp") e[k][d.eff[k].king] = (e[k][d.eff[k].king] || 0) + d.eff[k].v;
      else e[k] = (e[k] || 0) + d.eff[k];
    }
    if (d.eff.treb) s.trebMax += d.eff.treb;
  }

  /* ============================ TURN / DRAFT ============================ */
  function startYear(s) {
    s.trebUsed = 0;s._playedThisYear=[];
    s.freeRerollLeft = Math.max(s.freeRerollLeft||0,s._perkEff.freeReroll||0);
    // Vault growth and income are tracked at the year boundary.
    s._annualFx=[];

    // income
    let inc = s.incomeBase;
    s.board.forEach(row => row.forEach(inst => { if (inst) { const d = defOf(inst); if (d.income) inc += d.income*(inst.defId==='g_vault'?(inst.level||1):1)*(1+(s._decreeEff.overwork||0)); if (d.wallGrowth) s.wallBonus=(s.wallBonus||0)+d.wallGrowth; } }));
    if (s._decreeEff.income) inc += s._decreeEff.income;
    if (s._decreeEff.wallGrowth) s.wallBonus=(s.wallBonus||0)+s._decreeEff.wallGrowth;
    const delta=Math.max(-s.gold,inc);s.gold += delta; s.stats.goldEarned += delta;onGoldReceived(s,delta);
    logMsg(s, "Year " + s.year + ": " + (delta>=0?"+":"") + Math.round(delta) + " gold (income).", "g");
    // Retain two cards between years; rewards and purchases join the hand.
    if (s.year === 1) drawHand(s);
    else {
      const extra = (s._perkEff.draw || 0) + (s._decreeEff.draw || 0);
      for (let i = 0; i < extra; i++) s.hand.push(makeCard(pick(cardsOfKing(s.kingId))));
    }
    const ev=eventAt(s.year);
    if(ev==='Chaos') {s.chaos=(s.chaos||0)+1;logMsg(s,'Chaos grows: enemy health and attack rise by 12%.','r');}
    if(ev==='Free plot') { s.expansionCredits=(s.expansionCredits||0)+1; logMsg(s,'The Tower grants a free plot. Select Unlock Plot to choose it.','g'); }
    if(ev==='Council') { s.councilPicks=s._nextCouncilPicks||1;s._nextCouncilPicks=0;const pool=shuffle(decreePool(s)); s.councilChoices=pool.slice(0,3).map(d=>d.id); }
    if(ev==='Merchant') {if(!s.merchantOrder)s.merchantOrder=shuffle(['unit','building','spell']);s.merchantKind=s.year<=33?s.merchantOrder[([10,25,31].indexOf(s.year)+3)%3]:pick(['unit','building','spell']);s.merchantBuys=0;rollShop(s);s.shopYear=s.year; }
    if(ev==='Prophecy') { const cells=[];for(let r=0;r<s.gridSize;r++)for(let c=0;c<s.gridSize;c++)if(s.unlocked[plotKey(c,r)] && !(c===s.capital.c&&r===s.capital.r))cells.push({c,r}); s.prophecy={...pick(cells),active:false}; logMsg(s,'Prophecy: the marked plot gains +25% attack in year 16.','g'); }
    if(ev==='Blessing' && s.prophecy) { s.prophecy.active=true; logMsg(s,'The prophecy awakens: +25% attack on the marked plot.','g'); }
    if((ev==='War'||ev==='Peace') && s.mode!=='pvp'){const target=ev==='War'?'peace':'war';const candidates=shuffle(Object.keys(s.diplomacy).filter(k=>s.diplomacy[k]===target)).slice(0,2);s.diplomat=candidates.length?{type:ev,choices:candidates}:null;}
    s.nextAttacker = s.warring.length ? pick(s.warring) : s.kingId;
    refreshWave(s);
    s.awaitingBattle = true;
  }

  // Yearly neighbouring effects resolve once, after the player finishes placing cards.
  function applyAnnualGrowth(s){
    if(s._annualAppliedYear===s.year)return;s._annualAppliedYear=s.year;s._annualFx=[];
    const developments=[];s.board.forEach((row,r)=>row.forEach((inst,c)=>{if(inst&&defOf(inst).annual)developments.push({inst,c,r,kind:defOf(inst).annual});}));
    if(s._decreeEff.gentrify){const z=pick(allPlots(s).filter(z=>(z.level||1)<3));if(z)upgradePlot(s,z.c,z.r);}
    for(let activation=0;activation<1+(s._decreeEff.overwork||0);activation++)developments.forEach(({inst,c,r,kind})=>{
      if(activation>0&&defOf(inst).type!=='building')return;
      const adjacent=[];for(let y=Math.max(0,r-1);y<=Math.min(s.gridSize-1,r+1);y++)for(let x=Math.max(0,c-1);x<=Math.min(s.gridSize-1,c+1);x++)if((x!==c||y!==r)&&s.board[y][x])adjacent.push(s.board[y][x]);
      const lv=inst.level||1;
      if(kind==='farm'){const eligible=adjacent.filter(z=>defOf(z).type==='unit');if(eligible.length){const z=pick(eligible);z.extraUnits=(z.extraUnits||0)+lv+(s._decreeEff.populate||0);s._annualFx.push({uid:z.uid,c:z.c,r:z.r,text:'+'+lv+' UNITS',color:'#b5ef9c'});logMsg(s,'Farm trained +'+lv+' '+defOf(z).name+' fighter(s) (squad capped at 120).','gr');}}
      if(kind==='smith')adjacent.forEach(z=>{z.growthAtk=(z.growthAtk||0)+.02*lv;s._annualFx.push({uid:z.uid,c:z.c,r:z.r,text:'+'+(2*lv)+'% ATK',color:'#ffe69c'});});
      if(kind==='quarry'){s.capitalGrowth=(s.capitalGrowth||0)+.02*lv;s.board.forEach(row=>row.forEach(z=>{if(z&&defOf(z).type==='building'&&defOf(z).role==='tower')z.growthAtk=(z.growthAtk||0)+.02*lv;}));}
      if(kind==='wallmaker')inst.wallYears=(inst.wallYears||0)+1;
      if(kind==='beacon')adjacent.forEach(z=>z.growthSpd=(z.growthSpd||0)+.02*lv);
      if(kind==='library'&&Math.random()<.5){const cand=adjacent.filter(z=>['coats','static','vampirism','carnage','poison_vial','combustion','midas','reinforce','precision','frost','adrenaline','mantra'].some(k=>z[k]));if(cand.length){const z=pick(cand),keys=['coats','static','vampirism','carnage','poison_vial','combustion','midas','reinforce','precision','frost','adrenaline','mantra'].filter(k=>z[k]);let key=pick(keys);z[key]++;}}
      if(kind==='mangler'){let n=lv;shuffle(adjacent.filter(z=>defOf(z).type==='unit')).forEach(z=>{if(n>0&&squadCount(s,z)>1){z.extraUnits=(z.extraUnits||0)-1;inst.flatAtk=(inst.flatAtk||0)+2;n--;}});}
      if(kind==='temple'){const choices=allPlots(s).filter(z=>z!==inst);if(choices.length){const z=pick(choices),key=pick(['growthAtk','growthHp','growthSpd']);z[key]=(z[key]||0)+.1;}}
      if(kind==='shrine'){const cost=Math.max(0,9-3*(lv-1)),choices=allPlots(s).filter(z=>z!==inst&&(z.level||1)<3);if(choices.length&&s.gold>=cost){s.gold-=cost;const z=pick(choices);upgradePlot(s,z.c,z.r);}}
      if(kind==='slime'){const cells=emptyAdjacent(s,c,r);if(cells.length){const q=pick(cells);s.board[q.r][q.c]={...inst,uid:uid(),c:q.c,r:q.r};}}
      if(kind==='hermit'){const bonus=.1*emptyAdjacent(s,c,r).length;buffStats(inst,bonus);}
      if(kind==='leech'){adjacent.forEach(z=>{const st=computeStats(s,z,null);const a=st.atk*.05,h=st.hp*.05;z.flatAtk=(z.flatAtk||0)-a;z.flatHp=(z.flatHp||0)-h;inst.flatAtk=(inst.flatAtk||0)+a;inst.flatHp=(inst.flatHp||0)+h;});}
      if(kind==='factory'&&s.year%2===1)for(let i=0;i<lv;i++)addCard(s,'r_trash');
      if(kind==='forest')adjacent.filter(z=>defOf(z).type==='unit').forEach(z=>{z.growthHp=(z.growthHp||0)+.02*lv;s._annualFx.push({uid:z.uid,c:z.c,r:z.r,text:'+'+(2*lv)+'% HP',color:'#a7e4bc'});});
    });syncAmplifiers(s);
  }

  function drawHand(s, overrideCount) {
    // return any cards still in hand back to the deck first (handles rerolls)
    if (s.hand.length) { s.deck = s.deck.concat(s.hand); s.hand = []; }
    let n = overrideCount == null ? s.drawN + (s._decreeEff.draw || 0) : overrideCount;
    // draw from your own deck (the cards you own / looted / bought)
    shuffle(s.deck);
    const taken = s.deck.splice(0, Math.min(n, s.deck.length));
    s.hand = taken;
    // if the deck is thin, fill the rest with draft picks from warring kings
    let need = n - taken.length;
    const sources = s.kingId==='rainbow'?['rainbow']:[s.kingId].concat(s.warring);
    while (need-- > 0) { const kid = pick(sources); s.hand.push(makeCard(pick(cardsOfKing(kid)))); }
    // Ensure the special ruler has a usable opening without adding non-Rainbow cards.
    if(s.kingId==='rainbow'&&s.year===1&&!s.board.flat().some(z=>z&&defOf(z).type==='unit')&&!s.hand.some(c=>defOf(c).type==='unit')){const i=s.deck.findIndex(c=>defOf(c).type==='unit');if(i>=0&&s.hand.length){s.deck.push(s.hand[0]);s.hand[0]=s.deck.splice(i,1)[0];}}
  }
  function cardsOfKing(kid) {
    if (kid === "neutral") return [];
    return ORIGINAL_POOLS[kid]?ORIGINAL_POOLS[kid].slice():[];
  }
  function reroll(s) {
    if(s._decreeEff.payroll&&s._payrollYear!==s.year){s._payrollYear=s.year;s.gold+=10;onGoldReceived(s,10);s.rerolls++;drawHand(s,s.hand.length);selCard=null;renderHand();renderHUD();return;}
    if (s.freeRerollLeft > 0) { s.freeRerollLeft--; logMsg(s, "Rerolled (free)."); }
    else { const cost = 6 + s.rerolls * 2; if (s.gold < cost) { toast("Not enough gold to reroll."); return; } s.gold -= cost; s.stats.goldEarned -= cost; logMsg(s, "Rerolled (-" + cost + "g).", "g"); }
    s.rerolls++; drawHand(s, s.hand.length); selCard = null; renderHand(); renderHUD();
  }

  /* ============================ PLACEMENT ============================ */
  function isFinalBattle(s) { return s.year===33 || (s.maxYear>=9000 && s.year>33 && s.year%33===0); }
  function handLimit(s) { return isFinalBattle(s) ? 0 : 2; }
  function mayPlay(s) { if (s.hand.length <= handLimit(s)) { toast("Ready for battle — save the remaining cards."); return false; } return true; }
  function placeCard(s, card, c, r) {
    if (!mayPlay(s) || !s.hand.includes(card)) return false;
    if (c < 0 || r < 0 || c >= s.gridSize || r >= s.gridSize || (c === s.capital.c && r === s.capital.r)) { toast("Choose a tile outside the capital."); return false; }
    if(!s.unlocked || !s.unlocked[plotKey(c,r)]) { toast("That plot is locked. Unlock one during a free-plot event."); return false; }
    const d = defOf(card);
    // spells are cast, not placed on the board
    if (d.type === "spell") { castSpell(s, card); return !s.hand.includes(card); }
    const cur = s.board[r][c];
    if (cur) {
      // Existing plots are permanent unless a destructive card clears them.
      if (cur.defId !== card.defId) { toast('Occupied plot: upgrade with the same card or clear it with a destructive spell.'); return false; }
      if(!upgradePlot(s,c,r)){toast('This plot is already level 3. A cap-breaking card is required.');return false;}
      removeFromHand(s, card);
      logMsg(s, d.name + " upgraded to Lv" + cur.level + ".");
      toast(d.name + " → Lv" + cur.level);
    } else {
      s.board[r][c] = makePlaced(card); s.board[r][c].c=c; s.board[r][c].r=r;if((s._decreeEff.freshmen&&d.type==='unit')||(s._decreeEff.settlement&&(d.type==='unit'||d.role==='tower'))){s.board[r][c].growthAtk=1;s.board[r][c].growthHp=1;}
      allPlots(s).filter(z=>defOf(z).ability==='camp'&&Math.max(Math.abs(z.c-c),Math.abs(z.r-r))<=1).forEach(camp=>{adjacentPlots(s,camp.c,camp.r).forEach(z=>buffStats(z,.02*(camp.level||1)));});
      removeFromHand(s, card);
      logMsg(s, "Placed " + d.name + ".");
      toast("Placed " + d.name);
    }
    if(d.king==='rainbow')s._rainbowPlayed=(s._rainbowPlayed||0)+1;rememberPlayed(s,card);sfx("place");
    renderBoard(); renderHand(); renderSide(); renderHUD();return true;
  }
  function allPlots(s){return s.board.flat().filter(Boolean);}
  function adjacentPlots(s,c,r){return allPlots(s).filter(z=>z.c!=null&&Math.max(Math.abs(z.c-c),Math.abs(z.r-r))===1);}
  function emptyAdjacent(s,c,r){const cells=[];for(let y=Math.max(0,r-1);y<=Math.min(s.gridSize-1,r+1);y++)for(let x=Math.max(0,c-1);x<=Math.min(s.gridSize-1,c+1);x++)if((x!==c||y!==r)&&s.unlocked[plotKey(x,y)]&&!s.board[y][x]&&!(x===s.capital.c&&y===s.capital.r))cells.push({c:x,r:y});return cells;}
  function buffStats(z,v){z.growthAtk=(z.growthAtk||0)+v;z.growthHp=(z.growthHp||0)+v;z.growthSpd=(z.growthSpd||0)+v;}
  function rememberPlayed(s,card){s._playedThisYear=s._playedThisYear||[];s._playedThisYear.push(card.defId);}
  function syncAmplifiers(s){allPlots(s).filter(z=>z.defId==='time_amplifier').forEach(z=>{const delta={};['growthAtk','growthHp','growthSpd','flatAtk','flatHp'].forEach(k=>{const now=z[k]||0,old=(z._amplified&&z._amplified[k])||0;delta[k]=Math.max(0,now-old);});z._amplified={};Object.keys(delta).forEach(k=>z._amplified[k]=z[k]||0);if(Object.values(delta).some(v=>v>0))shuffle(adjacentPlots(s,z.c,z.r)).slice(0,1+(z.level||1)).forEach(a=>Object.keys(delta).forEach(k=>a[k]=(a[k]||0)+delta[k]));});}
  function onTomeUsed(s){allPlots(s).filter(z=>z.defId==='a_warlock').forEach(z=>z.flatHp=(z.flatHp||0)+2);}
  function onGoldReceived(s,n){if(n<=0)return;allPlots(s).filter(z=>z.defId==='g_dispenser').forEach(z=>z.growthSpd=(z.growthSpd||0)+.01*n);}
  function onDestroyed(s,z){allPlots(s).filter(x=>x.defId==='nomad_den'&&x!==z).forEach(x=>buffStats(x,.2*(s._decreeEff.pillage?2:1)));}
  function onLevel(s,z){allPlots(s).forEach(x=>{if(x.mantra)buffStats(x,.03*x.mantra);if(x.reinforce)x.growthAtk=(x.growthAtk||0)+.01*x.reinforce;});
    if(z.defId==='time_portal'&&z.level>=3&&!z._triggered){z._triggered=true;s.year=Math.max(1,s.year-2-(s._decreeEff.temporalshift||0));s._annualAppliedYear=null;refreshWave(s);logMsg(s,'Portal rewinds the calendar to year '+s.year+'.','g');}
    if(z.defId==='tech_concabulator'&&z.level>=3&&!z._triggered){z._triggered=true;allPlots(s).filter(x=>x!==z).forEach(x=>upgradePlot(s,x.c,x.r));}
    if(z.defId==='r_codex'&&z.level>=3&&!z._triggered){z._triggered=true;addCard(s,pick(ORIGINAL_POOLS.rainbow));logMsg(s,'Broken Codex grants a random Rainbow card.','g');}
  }
  function upgradePlot(s,c,r,breakCap=false){
    const inst=s.board[r]&&s.board[r][c];if(!inst)return false;
    const d=defOf(inst),unlimited=breakCap||d.ability==='labrat'||(s._decreeEff.futurism&&d.king==='progress'&&d.type==='unit');
    if(!unlimited&&(inst.level||1)>=3)return false;
    inst.level=(inst.level||1)+1;
    // Each rat reacts once per source upgrade: avoids infinite adjacent-rat loops.
    const queue=[{c,r}],seen=new Set([c+','+r]);
    while(queue.length){const q=queue.shift();[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const x=q.c+dx,y=q.r+dy,key=x+','+y,z=s.board[y]&&s.board[y][x];if(z&&defOf(z).ability==='labrat'&&!seen.has(key)){seen.add(key);z.level=(z.level||1)+1;queue.push({c:x,r:y});}});}
    onLevel(s,inst);return true;
  }
  function makePlaced(card) { const d = defOf(card); return { uid: card.uid, defId: card.defId, level: card.level || 1, c: null, r: null }; }
  function removeFromHand(s, card) { const i = s.hand.indexOf(card); if (i >= 0) s.hand.splice(i, 1); }
  function discardCard(s,card){if(!mayPlay(s)||!s.hand.includes(card))return false;const kind=defOf(card).spell&&defOf(card).spell.kind;removeFromHand(s,card);const earned=9*Math.pow(3,s._decreeEff.salvage||0)+9*(s._decreeEff.havoc||0);s.gold+=earned;onGoldReceived(s,earned);if(s._decreeEff.wishingwell){for(let i=0;i<3;i++)addCard(s,card.defId);s._decreeEff.wishingwell=0;}s._discardCount=(s._discardCount||0)+1;
    s.board.forEach((row,r)=>row.forEach((z,c)=>{if(z&&defOf(z).ability==='recycler')for(let y=Math.max(0,r-1);y<=Math.min(s.gridSize-1,r+1);y++)for(let x=Math.max(0,c-1);x<=Math.min(s.gridSize-1,c+1);x++){const o=s.board[y][x];if(o&&(x!==c||y!==r)){o.growthAtk=(o.growthAtk||0)+.02;o.growthHp=(o.growthHp||0)+.02;}}}));
    if(kind==='chaos_oblation')s.board.forEach(row=>row.forEach(inst=>{if(inst&&defOf(inst).type==='unit')inst.extraUnits=(inst.extraUnits||0)+3*s._discardCount;}));
    if(kind==='chaos_rewind')s.hand=s.hand.map(()=>makeCard(pick(CHAOS_IDS)));
    s._migrationSource=null;return true;}

  function castSpell(s, card) {
    if (!mayPlay(s) || !s.hand.includes(card)) return;
    const d = defOf(card);
    if (d.type !== "spell") return;
    if(d.target==='pit'){toast('Discard this card into the pit to activate it.');return;}
    if(d.target==='plot'){toast("Select an occupied plot on the battlefield.");return;}
    const sp = d.spell;
    if(sp.kind==='rewind'){const history=s._playedThisYear||[];const others=s.hand.filter(x=>x!==card);if(!history.length){toast('Play another card before using Rewind.');return;}s.hand=others.map((x,i)=>makeCard(history[Math.max(0,history.length-1-i)%history.length]));onTomeUsed(s);renderHand();renderSide();renderHUD();toast('Rewind restored earlier cards');return;}
    if (sp.kind === "gold") { s.gold += sp.value; s.stats.goldEarned += sp.value; logMsg(s, d.name + ": +" + sp.value + " gold.", "g"); }
    else if (sp.kind === "wall") { s.wallBonus=(s.wallBonus||0)+sp.value;logMsg(s,d.name+": wall segments +"+sp.value+" HP.","gr"); }
    else if (sp.kind === "atkBuff") { s.blessings.push({ kind: "atkBuff", value: sp.value, years: 1 }); logMsg(s, d.name + ": +" + Math.round(sp.value * 100) + "% atk next battle.", "g"); }
    else if (sp.kind === "enemyAtk") { s.blessings.push({ kind: "enemyAtk", value: sp.value, years: 1 }); logMsg(s, d.name + ": enemies " + Math.round(sp.value * 100) + "% atk.", "g"); }
    else if (sp.kind === "enemySpd") { s.blessings.push({ kind: "enemySpd", value: sp.value, years: 1 }); logMsg(s, d.name + ": enemies slowed.", "g"); }
    else if (sp.kind === "nuke") { s.pendingNuke = (s.pendingNuke || 0) + sp.value; logMsg(s, d.name + ": " + sp.value + " dmg to all next battle.", "g"); }
    else if (sp.kind === "summon") { s.pendingSummon = (s.pendingSummon || 0) + sp.value; s.pendingSummonRole = sp.role; logMsg(s, d.name + ": summon " + sp.value + " next battle.", "g"); }
    if(s.wave && (sp.kind === "enemyAtk" || sp.kind === "enemySpd")) {const total=s.blessings.filter(b=>b.kind===sp.kind).reduce((a,b)=>a+b.value,0);const ratio=(1+total)/(1+total-sp.value);s.wave.spawn.forEach(x=>{if(sp.kind === "enemyAtk")x.atk*=ratio;else x.spd*=ratio;});}
    removeFromHand(s, card);
    onTomeUsed(s);rememberPlayed(s,card);sfx("cast");
    renderHand(); renderSide(); renderHUD();
    toast(d.name + " cast");
  }

  // Targeted tomes/enchantments affect persistent plots rather than the whole army.
  function castTargetSpell(s,card,c,r){
    if(!mayPlay(s)||!s.hand.includes(card)||!s.unlocked[plotKey(c,r)])return 'invalid';
    const d=defOf(card),kind=d.spell.kind, inst=s.board[r]&&s.board[r][c];
    if(kind==='patronage'&&c===s.capital.c&&r===s.capital.r){s.capitalLevel=(s.capitalLevel||1)+3;removeFromHand(s,card);onTomeUsed(s);rememberPlayed(s,card);toast('Base +3 levels');return 'done';}
    if((kind==='migration'||kind==='echoform') && s._migrationSource){
      const from=s._migrationSource,source=s.board[from.r]&&s.board[from.r][from.c];
      if(!source||inst||(c===s.capital.c&&r===s.capital.r)||Math.max(Math.abs(c-from.c),Math.abs(r-from.r))!==1){toast('Choose an empty adjacent unlocked plot.');return 'invalid';}
      if(kind==='echoform'){s.board[r][c]={...source,uid:uid(),c,r};}else{s.board[from.r][from.c]=null;s.board[r][c]=source;source.c=c;source.r=r;source.growthAtk=(source.growthAtk||0)+.1;source.growthHp=(source.growthHp||0)+.1;}s._migrationSource=null;
    } else {
      if(!inst){toast('Choose an occupied plot.');return 'invalid';}
      const unit=defOf(inst).type==='unit';
      if(['coat','procreate','static','echo','vampirism','carnage','poison_vial','combustion','midas','reinforce','precision','frost','adrenaline','mantra','haste','gigantify','unify'].includes(kind)&&!unit){toast('Choose a troop plot.');return 'invalid';}
      if(kind==='invest'&&s.gold<30){toast('Over-Invest needs 30 gold.');return 'invalid';}
      if(kind==='migration'||kind==='echoform'){if(!emptyAdjacent(s,c,r).length){toast('No empty adjacent plot.');return 'invalid';}s._migrationSource={c,r};toast('Now select an empty adjacent plot.');return 'pending';}
      if(kind==='upgrade'){if(!upgradePlot(s,c,r)){toast('This plot is already level 3.');return 'invalid';}}
      else if(kind.startsWith('chaos_')){if(!applyChaos(s,card,inst,c,r))return 'invalid';}
      else if(kind==='coat')inst.coats=(inst.coats||0)+1;
      else if(kind==='procreate')inst.extraUnits=(inst.extraUnits||0)+9+(s._decreeEff.populate||0);
      else if(kind==='static')inst.static=(inst.static||0)+1;
      else if(['vampirism','carnage','poison_vial','combustion','midas','reinforce','precision','frost','adrenaline','mantra'].includes(kind))inst[kind]=(inst[kind]||0)+1;
      else if(kind==='haste')inst.moveBonus=(inst.moveBonus||0)+2;
      else if(kind==='gigantify'){inst.giant=(inst.giant||0)+1;inst.growthAtk=(1+(inst.growthAtk||0))*2-1;inst.growthHp=(1+(inst.growthHp||0))*2-1;}
      else if(kind==='unify'){adjacentPlots(s,c,r).filter(z=>defOf(z).type==='unit').forEach(z=>{inst.extraUnits=(inst.extraUnits||0)+squadCount(s,z);onDestroyed(s,z);s.board[z.r][z.c]=null;});}
      else if(kind==='xray'){[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([dx,dy])=>upgradePlot(s,c+dx,r+dy,true));}
      else if(kind==='earthworks'){for(let y=Math.max(0,r-1);y<=Math.min(s.gridSize-1,r+1);y++)for(let x=Math.max(0,c-1);x<=Math.min(s.gridSize-1,c+1);x++)s.unlocked[plotKey(x,y)]=true;for(let i=0;i<Math.min(3,inst.level||1);i++)addCard(s,inst.defId);}
      else if(kind==='offering'){onDestroyed(s,inst);s.board[r][c]=null;const pool=[...ORIGINAL_CARD_IDS].filter(id=>CARD[id].type==='spell'&&CARD[id].target==='plot'&&!['chaos','rainbow'].includes(CARD[id].king));for(let i=0;i<3*(s._decreeEff.pillage?2:1);i++)addCard(s,pick(pool));}
      else if(kind==='regression'){if((inst.level||1)<=1){toast('Plot is already level 1.');return 'invalid';}const before=computeStats(s,inst,null),count=unit?squadCount(s,inst):0;inst.level--;if(unit)inst.extraUnits=(inst.extraUnits||0)+Math.max(0,count-squadCount(s,inst));let after=computeStats(s,inst,null);inst.flatAtk=(inst.flatAtk||0)+(before.atk-after.atk);inst.flatHp=(inst.flatHp||0)+(before.hp-after.hp);}
      else if(kind==='swords'){let v=computeStats(s,inst,null).atk;inst.flatAtk=(inst.flatAtk||0)+Math.max(5,v*.05)*(s._decreeEff.smithy?2:1);}
      else if(kind==='shields'){let v=computeStats(s,inst,null).hp;inst.flatHp=(inst.flatHp||0)+Math.max(5,v*.05)*(s._decreeEff.smithy?2:1);}
      else if(kind==='clone')addCard(s,inst.defId);
      else if(kind==='echo'){inst.extraUnits=(inst.extraUnits||0)+2;inst.growthAtk=(inst.growthAtk||0)+.15;}
      else if(kind==='invest'){s.gold-=30;inst.growthAtk=(1+(inst.growthAtk||0))*1.15-1;inst.growthHp=(1+(inst.growthHp||0))*1.15-1;inst.growthSpd=(1+(inst.growthSpd||0))*1.15-1;inst.moveBonus=(1+(inst.moveBonus||0))*1.15-1;}
      else if(kind==='mortgage'){const earned=30*(inst.level||1)*(s._decreeEff.pillage?2:1);s.gold+=earned;onGoldReceived(s,earned);onDestroyed(s,inst);s.board[r][c]=null;}
      else if(kind==='sacrifice'||kind==='overhaul'){
        onDestroyed(s,inst);s.board[r][c]=null;if(kind==='sacrifice')allPlots(s).filter(z=>Math.abs(z.c-c)+Math.abs(z.r-r)===1).forEach(z=>{upgradePlot(s,z.c,z.r);if(s._decreeEff.pillage)upgradePlot(s,z.c,z.r);});else{const targets=shuffle(allPlots(s));targets.slice(0,(2+(s._overhauls||0))*(s._decreeEff.pillage?2:1)).forEach(z=>upgradePlot(s,z.c,z.r));s._overhauls=(s._overhauls||0)+1;}
      } else {toast('This spell has no target effect.');return 'invalid';}
    }
    // Orbiters copy nearby enchantments; Reflectors mirror supported non-destructive tomes.
    if(inst&&['coat','static','vampirism','carnage','poison_vial','combustion','midas','reinforce','precision','frost','adrenaline','mantra'].includes(kind))adjacentPlots(s,c,r).filter(z=>z.defId==='time_orbiter').forEach(z=>{const key=kind==='coat'?'coats':kind;z[key]=(z[key]||0)+1;});
    if(inst&&['swords','shields','invest'].includes(kind))adjacentPlots(s,c,r).filter(z=>z.defId==='r_reflector').forEach(z=>{if(kind==='swords')z.flatAtk=(z.flatAtk||0)+5;else if(kind==='shields')z.flatHp=(z.flatHp||0)+5;else buffStats(z,.15);});
    syncAmplifiers(s);if(d.king==='rainbow')s._rainbowPlayed=(s._rainbowPlayed||0)+1;if(!['coat','static','vampirism','carnage','poison_vial','combustion','midas','reinforce','precision','frost','adrenaline','mantra'].includes(kind))onTomeUsed(s);rememberPlayed(s,card);removeFromHand(s,card);s._migrationSource=null;logMsg(s,d.name+' used on a plot.','g');toast(d.name+' applied');sfx('cast');return 'done';
  }

  function applyChaos(s,card,inst,c,r){
    const kind=card.defId.slice(6),around=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:c+dx,y:r+dy})).filter(q=>s.board[q.y]&&s.board[q.y][q.x]);
    const all=[];s.board.forEach((row,y)=>row.forEach((z,x)=>{if(z&&z!==inst)all.push({z,x,y});}));
    if(kind==='wildcard')return upgradePlot(s,c,r,true);
    if(kind==='earthworks'){let levels=0;around.forEach(q=>{levels+=s.board[q.y][q.x].level||1;s.board[q.y][q.x]=null;});for(let i=0;i<levels;i++)upgradePlot(s,c,r,true);return true;}
    if(kind==='overhaul'){s.board[r][c]=null;shuffle(all).slice(0,3).forEach(q=>upgradePlot(s,q.x,q.y,true));return true;}
    if(kind==='sacrifice'){const st=computeStats(s,inst,null);s.board[r][c]=null;around.forEach(q=>{const z=s.board[q.y][q.x];z.flatAtk=(z.flatAtk||0)+st.atk;z.flatHp=(z.flatHp||0)+st.hp;});return true;}
    if(kind==='mortgage'){s.board[r][c]=null;s.gold+=9*s.year;return true;}
    if(kind==='offering'){s.board[r][c]=null;for(let i=0;i<3;i++)addCard(s,pick(CHAOS_IDS));return true;}
    if(kind==='procreate'){if(defOf(inst).type!=='unit'){toast('Choose a troop plot.');return false;}inst.extraUnits=(inst.extraUnits||0)+Math.ceil(squadCount(s,inst)*.09);return true;}
    if(kind==='shields'){inst.flatHp=(inst.flatHp||0)+999;return true;}
    if(kind==='swords'){inst.flatAtk=(inst.flatAtk||0)+333;return true;}
    if(kind==='invest'){if(s.gold<999){toast('Chaos Over-invest needs 999 gold.');return false;}s.gold-=999;inst.growthAtk=(1+(inst.growthAtk||0))*1.999-1;inst.growthHp=(1+(inst.growthHp||0))*1.999-1;return true;}
    if(kind==='migration'){const free=[];for(let y=0;y<s.gridSize;y++)for(let x=0;x<s.gridSize;x++)if(s.unlocked[plotKey(x,y)]&&!s.board[y][x]&&!(x===s.capital.c&&y===s.capital.r))free.push({x,y});if(!free.length){toast('No empty unlocked plot.');return false;}const q=pick(free);s.board[r][c]=null;s.board[q.y][q.x]=inst;inst.c=q.x;inst.r=q.y;inst.growthAtk=(1+(inst.growthAtk||0))*1.1-1;inst.growthHp=(1+(inst.growthHp||0))*1.1-1;return true;}
    if(kind==='clone'){for(let i=0;i<3;i++)addCard(s,inst.defId);return true;}
    if(kind==='regression'){const before=computeStats(s,inst,null),count=defOf(inst).type==='unit'?squadCount(s,inst):0;inst.level=1;if(count)inst.extraUnits=(inst.extraUnits||0)+Math.max(0,count-squadCount(s,inst));let after=computeStats(s,inst,null),oldFlat=inst.flatAtk||0;inst.flatAtk=oldFlat+1;const atkStep=computeStats(s,inst,null).atk-after.atk;inst.flatAtk=oldFlat+(before.atk-after.atk)/(atkStep||1);after=computeStats(s,inst,null);const hpFlat=inst.flatHp||0;inst.flatHp=hpFlat+1;const hpStep=computeStats(s,inst,null).hp-after.hp;inst.flatHp=hpFlat+(before.hp-after.hp)/(hpStep||1);return true;}
    return false;
  }

  /* ============================ BATTLE PREP ============================ */
  function squadCount(s,inst) {
    const d=defOf(inst);let n=d.baseSquad?d.baseSquad*(inst.level||1):Math.min(5,2+(inst.level||1));
    if(d.king==='swarm') n+=2;
    if(inst.defId==='g_merc') n=Math.floor(Math.max(0,s.gold)/15)*(inst.level||1);
    return Math.max(0,Math.min(120,n+(inst.extraUnits||0))); 
  }
  function squadPosition(c,r,i,count){
    // Bounded formation: every fighter fits its plot, even at the 120-unit cap.
    const cols=Math.min(6,Math.ceil(Math.sqrt(count*1.5))),rows=Math.ceil(count/cols);
    const dx=Math.min(15,TILE*.68/Math.max(1,cols-1)),dy=Math.min(13,TILE*.60/Math.max(1,rows-1));
    return {x:tileCenter(c)+(i%cols-(cols-1)/2)*dx,y:tileCenter(r)+(Math.floor(i/cols)-(rows-1)/2)*dy};
  }
  function summonPosition(s,i){const c=(i*2+1)%s.gridSize,r=(Math.floor(i/Math.max(1,s.gridSize))+1)%s.gridSize;return {c,r,x:tileCenter(c)+(i%3-1)*8,y:tileCenter(r)+((i%2)*2-1)*6};}
  function prepCombat(s) {
    // gather units + supports, compute buffs
    const units = [];
    const supports = [];
    for (let r = 0; r < s.gridSize; r++) for (let c = 0; c < s.gridSize; c++) {
      const inst = s.board[r][c]; if (!inst) continue;
      const st = computeStats(s, inst, null);
      const px = tileCenter(c), py = tileCenter(r);
      const u = { inst, c, r, x: px, y: py, atk: st.atk, hp: st.hp, maxHp: st.maxHp, spd: st.spd, range: st.range, role: st.d.role, color: st.d.color, kind: st.d.type, cd: 0, dead: false, buff: { atk: 0, spd: 0, hp: 0 }, regen: st.d.regen || 0 };
      if (st.d.type==='building'&&(st.d.buff || st.d.annual || st.d.ability==='cemetery'||['cauldron','demonaltar','hall','reactor','mycelium'].includes(st.d.ability))) supports.push(u); else if (st.d.type === "building" && (st.d.atk || 0) <= 0 && !st.d.buff) { u.kind = "blocker"; units.push(u); }
      else if (st.d.type === "unit") {
        const count = squadCount(s, inst);
        for (let i=0; i<count; i++){const pos=squadPosition(c,r,i,count);units.push({...u, x:pos.x,y:pos.y,formationIndex:i, hp:u.hp*(st.d.baseSquad?1:.72), maxHp:u.maxHp*(st.d.baseSquad?1:.72), atk:u.atk*(st.d.baseSquad?1:.48), coats:inst.coats||0, squadSize:count, buff:{atk:0,spd:0,hp:0}});}
      } else units.push(u);
    }
    // apply supports
    supports.forEach(sup => {
      const b = defOf(sup.inst).buff; if (!b) return;
      const rad = b.radius || 1;
      [...units, ...supports].forEach(u => {
        if (u === sup) return;
        if (Math.max(Math.abs(u.c - sup.c), Math.abs(u.r - sup.r)) <= rad) {
          u.buff.atk += (b.atk || 0); u.buff.spd += (b.spd || 0); u.buff.hp += (b.hp || 0);
        }
      });
    });
    // apply buffs to stats
    units.forEach(u => { const st = computeStats(s, u.inst, u.buff); u.atk = st.atk * (u.squadSize&&!st.d.baseSquad ? 0.48 : 1); u.hp = st.hp * (u.squadSize&&!st.d.baseSquad ? 0.72 : 1); u.maxHp = u.hp; u.spd = st.spd; });
    supports.forEach(u => { const st = computeStats(s, u.inst, u.buff); u.atk = st.atk; u.hp = st.hp; u.maxHp = st.maxHp; u.spd = st.spd; });

    // global atk buff from blessings/decrees
    let gAtk = 1;
    s.blessings.forEach(b => { if (b.kind === "atkBuff") gAtk += b.value; });
    units.concat(supports).forEach(u => { if (u.kind !== "blocker") u.atk *= gAtk; });

    if(s._decreeEff.catharsis){const max=Math.max(0,...units.filter(x=>x.kind==='unit').map(x=>x.atk));units.filter(x=>x.kind==='unit').forEach(x=>x.atk=max);}
    // capital
    const k = KING_BY_ID[s.kingId];
    let capAtk = k.capital.atk*(1+(s.capitalGrowth||0))*(1+.25*((s.capitalLevel||1)-1)), capRange = k.capital.range, capSpd = k.capital.speed;if(s.kingId==='arcane')capSpd*=Math.pow(2,s._decreeEff.staticfields||0);if(s.kingId==='progress'&&s._decreeEff.ultragravity)capRange*=2;
    if (s._perkEff.unitAtk) capAtk *= (1 + s._perkEff.unitAtk);
    if (s._decreeEff.unitAtk) capAtk *= (1 + s._decreeEff.unitAtk);
    const capital = { x: tileCenter(s.capital.c), y: tileCenter(s.capital.r), atk: capAtk * gAtk, range: capRange, spd: capSpd, isCapital: true, cd: 0 };

    // Mounts enhance nearby riders while preserving previewed squad members.
    units.filter(u=>u.kind==='unit'&&defOf(u.inst).ability==='mount').forEach(m=>{if(m.formationIndex!==0)return;units.filter(u=>u.kind==='unit'&&u.inst!==m.inst&&Math.max(Math.abs(u.c-m.c),Math.abs(u.r-m.r))<=1).forEach(u=>{const mult=m.inst.defId==='n_boar'?1+m.maxHp*.01:1.25;u.atk*=mult;u.hp*=mult;u.maxHp*=mult;});});
    units.filter(u=>defOf(u.inst).ability==='shaman').forEach(sh=>units.filter(u=>u!==sh&&u.kind==='unit').forEach(u=>u.atk+=sh.atk*.1));
    supports.filter(z=>defOf(z.inst).ability==='cauldron').forEach(z=>units.filter(u=>Math.max(Math.abs(u.c-z.c),Math.abs(u.r-z.r))<=1).forEach(u=>u.cauldron=(u.cauldron||0)+(z.inst.level||1)));
    function prepareSummon(id,x,y,c,r,hp,atk){const inst=makeCard(id),d=defOf(inst),bonus=1+(s._decreeEff.warhorns||0);hp*=bonus;atk*=bonus;units.push({inst,c,r,x,y,hp,maxHp:hp,atk,spd:d.speed||1,range:d.range||1,role:d.role||'melee',color:d.color,kind:'unit',cd:0,dead:false,temp:true,buff:{atk:0,spd:0,hp:0}});}
    supports.forEach(z=>{const lv=z.inst.level||1,ability=defOf(z.inst).ability;
      if(ability==='demonaltar')for(let i=0;i<lv;i++)prepareSummon('b_warband',z.x+i*6,z.y,z.c,z.r,50*(1+(z.inst.growthHp||0)),20*(1+(z.inst.growthAtk||0)));
      if(ability==='hall')prepareSummon('o_knight',z.x,z.y,z.c,z.r,Math.max(1,k.capital.hp*.5),capAtk*.5);
      if(ability==='mycelium')for(let i=0;i<Math.min(30,z.inst.spores||0);i++)prepareSummon('r_slime',z.x+i*2,z.y,z.c,z.r,z.maxHp*.5,z.atk);
      if(ability==='reactor')for(let i=0;i<Math.min(10,1+(s._rainbowPlayed||0));i++)prepareSummon('r_slime',z.x+i*5,z.y,z.c,z.r,25,z.atk);
    });
    if(s.kingId==='nomads')for(let i=0;i<3;i++)prepareSummon('nomad_mob',capital.x+i*6,capital.y,s.capital.c,s.capital.r,40,capAtk*.35);
    // pending summon
    if (s.pendingSummon) {
      for (let i = 0; i < s.pendingSummon; i++) {
        const {c,r,x,y}=summonPosition(s,i);
        const inst = makeCard(s.pendingSummonRole === "melee" ? "s_spore" : "s_spider");
        const st = computeStats(s, inst, null);
        units.push({ inst, c, r, x, y, atk: st.atk * gAtk, hp: st.hp, maxHp: st.maxHp, spd: st.spd, range: st.range, role: st.d.role, color: TINT.swarm, kind: "unit", cd: 0, dead: false, buff: { atk: 0, spd: 0, hp: 0 }, temp: true });
      }
      logMsg(s, "Broodcall summoned " + s.pendingSummon + " units!", "g");
    }

    return { units, supports, capital };
  }

  function buildWalls(s){
    let strength=0;s.board.forEach(row=>row.forEach(inst=>{if(inst&&defOf(inst).ability==='wallmaker')strength+=Math.pow(2,(inst.level||1)-1)*Math.pow(1.1,inst.wallYears||0);}));
    if(!strength)return [];
    const maxHp=Math.max(1,(80*strength+(s.wallBonus||0)+(s._perkEff.capHP||0)+(s._decreeEff.wallShield||0))*(s.wallScale||1)), walls=[];
    for(let r=0;r<s.gridSize;r++)for(let c=0;c<s.gridSize;c++)if(s.unlocked[plotKey(c,r)]){
      const x=c*TILE,y=r*TILE;
      [[0,-1,x,y,x+TILE,y],[1,0,x+TILE,y,x+TILE,y+TILE],[0,1,x,y+TILE,x+TILE,y+TILE],[-1,0,x,y,x,y+TILE]].forEach(([dx,dy,x1,y1,x2,y2])=>{if(!s.unlocked[plotKey(c+dx,r+dy)])walls.push({x1,y1,x2,y2,hp:maxHp,maxHp,dead:false});});
    }return walls;
  }
  function crossingWall(x1,y1,x2,y2,walls){
    const dx=x2-x1,dy=y2-y1;let best=null;
    walls.forEach(w=>{if(w.dead)return;const sx=w.x2-w.x1,sy=w.y2-w.y1,den=dx*sy-dy*sx;if(Math.abs(den)<1e-8)return;const qx=w.x1-x1,qy=w.y1-y1,t=(qx*sy-qy*sx)/den,u=(qx*dy-qy*dx)/den;if(t>=0&&t<=1&&u>=0&&u<=1&&(!best||t<best.t))best={wall:w,t};});return best;
  }
  function strikeWall(e,w){if(e.atkCD>0)return;e.atkCD=1;e._lunge=.18;e._lx=0;e._ly=0;w.hp-=e.atk;if(battle.s._decreeEff.barricade)damageEnemy(e,e.atk*.1,'#d4d3c8');if(w.hp<=0){w.hp=0;w.dead=true;addFloat(e.x,e.y,'WALL BROKEN','#ffce86');}else addFloat(e.x,e.y,'-'+Math.round(e.atk),'#e8cf9b');}

  /* ============================ BATTLE SIMULATION ============================ */
  let battle = null;
  let rafId = null;
  let lastTs = 0;

  function buildWave(s) {
    const attackerId = s.nextAttacker || s.kingId;
    const wp = s.diff.wave, hpM = s.diff.hp, atkM = s.diff.atk;
    let count = Math.min(45, Math.round((2 + s.year * 0.9) * wp) + (attackerId === "swarm" ? 2 : 0));
    let ehp = (12 + Math.max(1,s.year-(s._decreeEff.fracture?2:0)) * 4.2) * hpM*(s._decreeEff.devolve?.8:1);
    let eatk = (2.5 + Math.max(1,s.year-(s._decreeEff.fracture?2:0)) * 0.85) * atkM*(s._decreeEff.devolve?.8:1);
    let espd = 0.30 + s.year * 0.007;
    // enemy atk debuff from blessings/decrees
    let eAtkMul = 1, eSpdMul = 1, eHpMul = 1;
    s.blessings.forEach(b => { if (b.kind === "enemyAtk") eAtkMul += b.value; if (b.kind === "enemySpd") eSpdMul += b.value; });
    if (s._decreeEff.enemyHp) eHpMul += s._decreeEff.enemyHp;
    const chaosScale=1+(s.chaos||0)*.12;
    ehp *= eHpMul*chaosScale; eatk *= eAtkMul*chaosScale; espd *= eSpdMul;

    const atkKing = KING_BY_ID[attackerId];
    const rainbow = !s._rainbowBattleDone && s.year===18;
    const boss = isFinalBattle(s);
    const spawn = [];
    const interval = clamp(4.5 / Math.max(1, count * 0.5), 0.35, 1.2);
    let t = 0.3;
    for (let i = 0; i < count; i++) {
      const pool = cardsOfKing(rainbow?'rainbow':attackerId).filter(id => CARD[id].type === "unit");
      const enemyDef = CARD[pick(pool)] || {role:weightedEnemyRole(attackerId), name:"Invader"};
      const role = enemyDef.role;
      spawn.push({ t: t, role, name: enemyDef.name, defId: enemyDef.id, hp: ehp * (role === "tank" ? 1.5 : role === "ranged" || role === "caster" ? .8 : 1) * (0.9 + Math.random() * 0.2), atk: eatk * (role === "caster" ? 1.3 : role === "ranged" ? 1.15 : 1) * (attackerId === "arcane" && role === "caster" ? 1.2 : 1) * (0.9 + Math.random() * 0.2), spd: espd * (0.9 + Math.random() * 0.2), tint: rainbow?TINT.rainbow:atkKing.color });
      t += interval * (0.6 + Math.random() * 0.8);
    }
    if (boss) {
      spawn.push({ name:"Royal Champion", t: t + 0.5, role: "tank", hp: ehp * (s.difficulty === 1 ? 9 : 6.2), atk: eatk * (s.difficulty === 1 ? 3.5 : 2.6), spd: espd * 0.8, tint: "#e0556b", boss: true });
      count++;
    }

    return { attackerId, spawn, boss, rainbow };
  }
  function enemyPosition(s,i){const rows=Math.max(s.gridSize,Math.ceil(((s.wave&&s.wave.spawn.length)||1)/9));return {x:(s.gridSize+.72+Math.floor(i/rows)*.42)*TILE,y:(.5+(i%rows)*(s.gridSize-1)/Math.max(1,rows-1))*TILE};}
  function refreshWave(s) { s.wave=buildWave(s); }
  function launchBattleWithBuffs(s){
    if((s.councilChoices&&s.councilChoices.length)||s.diplomat||s.hand.length>handLimit(s)){startBattle(s);return;}
    applyAnnualGrowth(s);renderBoard();renderSide();
    const fx=(s._annualFx||[]).map(x=>{const moved=s.board.flat().find(z=>z&&z.uid===x.uid);return moved?{...x,c:moved.c,r:moved.r}:null}).filter(x=>x&&Number.isFinite(x.c)&&Number.isFinite(x.r));s._annualFx=[];
    const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!fx.length||reduced||!canvas){startBattle(s);return;}
    const layer=ce('div','buff-cue-layer');layer.setAttribute('aria-label','Annual building bonuses applied');const box=canvas.getBoundingClientRect();
    fx.slice(0,24).forEach((f,i)=>{const p=projectPoint(tileCenter(f.c),tileCenter(f.r)),label=ce('span','buff-cue',f.text);label.style.left=(box.left+p.x/canvas.width*box.width)+'px';label.style.top=(box.top+p.y/canvas.height*box.height-(i%3)*15)+'px';label.style.color=f.color;label.style.animationDelay=(i%3)*.08+'s';layer.appendChild(label)});
    document.body.appendChild(layer);const button=$('#battleBtn');if(button)button.disabled=true;
    setTimeout(()=>{layer.remove();if(curScreen==='playing'&&S===s)startBattle(s);},1100);
  }
  function startBattle(s) {
    // must leave <=2 in hand (9 Kings rule)
    if(s.councilChoices && s.councilChoices.length){toast("Choose a Royal Council decree before battle.");return;}
    if(s.diplomat){toast("Choose a diplomat option before battle.");return;}
    if (s.hand.length > handLimit(s)) { toast("Play or discard until " + handLimit(s) + " cards remain."); flashHand(); return; }
    applyAnnualGrowth(s);s._annualFx=[];
    s.stats.battles++;
    selCard = null;
    s.awaitingBattle = false;
    const prepped = prepCombat(s);
    if(!s.wave || s.wave.attackerId!==s.nextAttacker || s.wave.boss !== isFinalBattle(s)) refreshWave(s);
    const attackerId=s.wave.attackerId, spawn=s.wave.spawn.map(x=>({...x})), boss=s.wave.boss;
    const atkKing=KING_BY_ID[attackerId], count=spawn.length;
    // Post-preview spells affect the real numbers too; preview panel indicates the modification.
    const mods={atk:1,spd:1}; s.blessings.forEach(b=>{if(b.kind==='enemyAtk')mods.atk+=b.value;if(b.kind==='enemySpd')mods.spd+=b.value;});
    // Enemy multipliers already represented in the generated wave; regeneration is done on casting.

    battle = {
      s, units: prepped.units, supports: prepped.supports, capital: prepped.capital,
      enemies: [], spawn, spawnIdx: 0, spawnTimer: 0,
      projectiles: [], boulders: [], floats: [], effects: [], fires: [], traps: [], walls: buildWalls(s), breached:false,
      time: 0, speed: preferredSpeed, over: false, result: null,
      trebMax: s.trebMax - s.trebUsed, trebCD: 0, trebDmg: 35 + s.year * 6 + (s._perkEff.unitAtk ? 10 : 0),
      totalToSpawn: count, killed: 0, attackerId, attackerName: s.wave.rainbow?'Rainbow Army':atkKing.name, rainbow:!!s.wave.rainbow, boss,
      nuke: s.pendingNuke || 0
    };
    // Every previewed invader is present before the first frame; no hidden delayed wave.
    battle.spawn.forEach((sp,i)=>{const pos=enemyPosition(s,i);const enemy={x:pos.x,y:pos.y,name:sp.name||'Champion',defId:sp.defId,col:i%s.gridSize,hp:sp.hp,maxHp:sp.hp,atk:sp.atk,spd:sp.spd,role:sp.role,tint:sp.tint,dead:false,boss:sp.boss,atkCD:0,reach:false};battle.enemies.push(enemy);if(battle.nuke>0)damageEnemy(enemy,battle.nuke,'#f3c969');});
    if(s._decreeEff.frogs)battle.enemies.slice(0,Math.floor(battle.enemies.length*.1)).forEach(e=>{e.dead=true;});
    battle.spawnIdx=battle.spawn.length;
    allPlots(s).filter(z=>defOf(z).ability==='trapper').forEach(z=>{const count=(z.savedTraps||0)+3*(z.level||1);for(let i=0;i<Math.min(60,count);i++)battle.traps.push({x:tileCenter(z.c)+TILE*(.7+(i%5)*.45),y:tileCenter(z.r)+(Math.floor(i/5)%3-1)*25,inst:z,damage:computeStats(s,z,null).atk*2});z.savedTraps=0;});
    s.pendingNuke = 0; s.pendingSummon = 0;
    logMsg(s, "Battle! " + atkKing.name + " attacks (Year " + s.year + (boss ? ", BOSS" : "") + ").", "r");
    setScreen("battle");
    lastTs = performance.now();
    loop();
  }

  function weightedEnemyRole(kingId) {
    const w = { melee: 5, ranged: 2, caster: 1, tank: 1 };
    if (kingId === "greed" || kingId === "order") w.ranged += 2;
    if (kingId === "plague" || kingId === "swarm") w.melee += 3;
    if (kingId === "frost") w.ranged += 2;
    if (kingId === "war") w.tank += 2;
    if (kingId === "arcane") w.caster += 2;
    const tot = Object.values(w).reduce((a, b) => a + b, 0);
    let r = Math.random() * tot;
    for (const k in w) { r -= w[k]; if (r <= 0) return k; }
    return "melee";
  }

  let projecting=false;
  const ISO_A=.75,ISO_B=.32,ISO_C=-.47,ISO_D=.36;
  function projectionOrigin(){const w=canvas.width,h=canvas.height,worldWidth=w-2*TILE;return {x:-ISO_C*h+(w-(ISO_A*worldWidth-ISO_C*h))/2,y:Math.max(18,(h-(ISO_B*worldWidth+ISO_D*h))/2)};}
  function projectPoint(x,y){const o=projectionOrigin();x+=.5*TILE;y+=TILE;return {x:ISO_A*x+ISO_C*y+o.x,y:ISO_B*x+ISO_D*y+o.y};}
  function screenToWorld(x,y){const o=projectionOrigin(),det=ISO_A*ISO_D-ISO_B*ISO_C,dx=x-o.x,dy=y-o.y;return {x:(ISO_D*dx-ISO_C*dy)/det-.5*TILE,y:(-ISO_B*dx+ISO_A*dy)/det-TILE};}
  function beginWorld(){const o=projectionOrigin();ctx.save();ctx.transform(ISO_A,ISO_B,ISO_C,ISO_D,o.x,o.y);ctx.translate(.5*TILE,TILE);projecting=true;}
  function endWorld(){projecting=false;ctx.restore();}
  function tileCenter(i) { return TILE * (i + 0.5); }
  const TILE = 78, TREBUCHET_RADIUS = .8;

  function loop() {
    rafId = requestAnimationFrame(loop);
    const now = performance.now();
    let dt = (now - lastTs) / 1000; lastTs = now;
    if (dt > 0.05) dt = 0.05;
    if (battle && !battle.over) updateBattle(dt * battle.speed);
    drawBattle();
  }

  function updateBattle(dt) {
    const b = battle, s = b.s;
    b.time += dt;
    b.trebCD = Math.max(0, b.trebCD - dt);
    // spawn
    b.spawnTimer += dt;
    while (b.spawnIdx < b.spawn.length && b.spawn[b.spawnIdx].t <= b.time) {
      const sp = b.spawn[b.spawnIdx++];
      const col = (b.spawnIdx-1)%s.gridSize; const pos=enemyPosition(s,b.spawnIdx-1);
      const enemy = { x: pos.x, y: pos.y, name: sp.name || "Champion", defId:sp.defId, col, hp: sp.hp, maxHp: sp.hp, atk: sp.atk, spd: sp.spd, role: sp.role, tint: sp.tint, dead: false, boss: sp.boss, atkCD: 0, reach: false };
      b.enemies.push(enemy);
      if (b.nuke > 0) damageEnemy(enemy, b.nuke, "#f3c969");
    }
    // units attack
    const allUnits = b.units.concat(b.supports);
    allUnits.forEach(u => {
      if (u.dead) return;
      if(u.poison>0){const tick=Math.min(dt,u.poison);u.poison-=dt;damageUnit(u,3*tick);if(u.dead)return;}
      if(u.slow>0)u.slow-=dt;
      const ability=defOf(u.inst).ability;
      if(ability==='healer'){u.cd-=dt;if(u.cd<=0){const choices=b.units.filter(x=>!x.dead&&x.hp<x.maxHp&&dist(x.x,x.y,u.x,u.y)<=u.range*TILE).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp);if(choices.length){const rays=Math.min(choices.length,Math.pow(2,s._decreeEff.spiremania||0));choices.slice(0,rays).forEach(x=>{x.hp=Math.min(x.maxHp,x.hp+u.atk*Math.pow(2,s._decreeEff.revitalize||0));b.effects.push({x:x.x,y:x.y,color:'#aafaff',t:0,type:'impact'});});u.cd=1;}}return;}
      if(ability==='mycelium'){u._sporeTimer=(u._sporeTimer==null?9:u._sporeTimer)-dt;if(u._sporeTimer<=0&&b.units.length<160){u._sporeTimer=9;u.inst.spores=(u.inst.spores||0)+1;summonAlly(u,'r_slime',Math.max(1,u.maxHp*.5),u.atk);}}
      if(ability==='reactor'){u._reactorTimer=(u._reactorTimer==null?5:u._reactorTimer)-dt;if(u._reactorTimer<=0){u._reactorTimer=5;for(let i=0;i<Math.min(8,1+(s._rainbowPlayed||0));i++)summonAlly(u,pick(['r_slime','r_leech']),25,u.atk);}return;}
      if(ability==='hall'||ability==='demonaltar'||ability==='cauldron')return;

      if(defOf(u.inst).ability==='warper' && !u.temp){
        if(u.summonTimer==null)u.summonTimer=8;u.summonTimer-=dt;
        if(u.summonTimer<=0 && (u.summons||0)<3 && b.units.length<120){
          u.summonTimer=8;u.summons=(u.summons||0)+1;summonAlly(u,'time_warper',u.maxHp*.5,u.atk*.5,u.x+8,u.y+8);const echo=b.units[b.units.length-1];echo.role='melee';echo.range=1;addFloat(u.x,u.y,'ECHO','#d5bcff');
        }
      }
      u.cd -= dt;
      if(defOf(u.inst).ability==='assassin'&&!u._jumped){u._jumped=true;let back=null;b.enemies.forEach(e=>{if(!e.dead&&(!back||e.x>back.x))back=e;});if(back){u.x=back.x+10+(u.formationIndex%3)*4;u.y=back.y+(u.formationIndex%5-2)*5;b.effects.push({x:u.x,y:u.y,color:'#eac273',t:0,type:'impact'});}}
      // Mobile troops leave their plot and seek the closest opponent. Towers stay behind.
      let closest = null, closestDist = Infinity;
      b.enemies.forEach(e => { if (!e.dead) { const d=dist(u.x,u.y,e.x,e.y); if(d<closestDist){closestDist=d;closest=e;} } });
      u.moving = false;
      if ((u.kind === 'unit'||ability==='flame') && closest) {
        const desired = Math.max(TILE * 0.36, u.range * TILE * 0.72);
        if (closestDist > desired) { const v=Math.min(closestDist-desired, TILE * 0.32 * dt * (1+(u.inst.moveBonus||0)) * (u.slow>0?.7:1) * (defOf(u.inst).king === "nomads" ? 1.5 : 1)); u.x += (closest.x-u.x)/closestDist*v; u.y += (closest.y-u.y)/closestDist*v; u.moving = true; }
      }
      if(u._lunge>0) u._lunge=Math.max(0,u._lunge-dt); if(u.flash>0)u.flash-=dt;if(u._fireFlash>0)u._fireFlash-=dt;
      // find target in range
      let target = null, best = 1e9;
      b.enemies.forEach(e => {
        if (e.dead) return;
        const d = dist(u.x, u.y, e.x, e.y) / TILE;
        if (d <= u.range + 0.4 && (defOf(u.inst).ability==='farthest' ? (!target||d>best) : defOf(u.inst).ability==='lowesthp'?(!target||e.hp<target.hp):d<best)) { best = d; target = e; }
      });
      if (target && u.cd <= 0 && u.atk > 0) {
        u.cd = 1 / Math.max(0.08, u.spd*(1+(u.inst.adrenaline||0)*b.time*.02));
        if(defOf(u.inst).ability==='bomber'){u.dead=true;cemeteryOnDeath(u);b.effects.push({x:u.x,y:u.y,color:'#ff9b47',t:0});addFloat(u.x,u.y,'BOOM','#ffd275');b.enemies.forEach(e=>{if(!e.dead&&dist(e.x,e.y,u.x,u.y)<TILE*.9*Math.pow(2,s._decreeEff.fireworks||0)*(1+(s._decreeEff.gunpowder||0)))damageEnemy(e,u.atk*2,'#ff9b47');});return;}
        if(ability==='hourglass'){b.enemies.forEach(e=>{if(!e.dead)damageEnemy(e,u.atk,u.color,u);});b.effects.push({x:u.x,y:u.y,color:'#d9b5ff',t:0,type:'impact'});return;}
        if(ability==='orchard'){if((u._roots||0)>=3*(u.inst.level||1))return;u._roots=(u._roots||0)+1;target.root=3;target._orchardRooted=true;}
        if(ability==='converter'&&!target.boss){target.dead=true;summonAlly(u,'tech_rat',u.maxHp,u.atk,target.x,target.y);b.effects.push({x:target.x,y:target.y,color:'#9bfaff',t:0,type:'impact'});return;}
        if(ability==='dragon'&&u._dragonFired)return;
        if(ability==='dragon'&&!u._dragonFired){u._dragonFired=true;b.enemies.forEach(e=>{if(!e.dead&&dist(e.x,e.y,target.x,target.y)<TILE*1.3)damageEnemy(e,u.atk*4*(s._decreeEff.cryoflame?2:1),'#ff8e4c',u);});return;}
        if(u.kind==='unit')lunge(u, target);else u._fireFlash=.22;
        if (u.range > 1.2) { // projectile
          let damage=u.atk;if(u.inst.precision&&!u._firstAttack){damage*=1+u.inst.precision;u._firstAttack=true;}if((u.inst.defId==='g_thief'&&s._decreeEff.scimitars)||Math.random()<Math.min(1,(s._decreeEff.eyeglass||0)*.2))damage*=s._decreeEff.ironfist?4:2;
          const shot={ x:u.x,y:u.y,tx:target.x,ty:target.y,target,dmg:damage,spd:9,color:u.color,source:u,faction:defOf(u.inst).king,role:u.kind==='unit'?u.role:(u.role==='tower'?'tower':u.role),ability }; b.projectiles.push(shot);if(u.inst.defId==='o_archer')for(let i=0;i<(s._decreeEff.twinshot||0);i++)b.projectiles.push({...shot});if(ability==='trebuchet_tower')for(let i=0;i<Math.min(12,allPlots(s).filter(z=>defOf(z).type==='building').length);i++)b.projectiles.push({...shot});
        } else { b.effects.push({x:target.x,y:target.y,color:u.role==='assassin'?'#ffe08b':'#fff0c9',t:0,type:u.role==='assassin'?'dagger':'slash',angle:Math.atan2(target.y-u.y,target.x-u.x)});let dmg=u.atk;if(u.inst.precision&&!u._firstAttack){dmg*=1+u.inst.precision;u._firstAttack=true;}if((u.inst.defId==='g_thief'&&s._decreeEff.scimitars)||Math.random()<Math.min(1,(s._decreeEff.eyeglass||0)*.2))dmg*=s._decreeEff.ironfist?4:2;damageEnemy(target,dmg,u.color,u);if(ability==='warlock'||ability==='flame')b.enemies.forEach(e=>{if(e!==target&&!e.dead&&dist(e.x,e.y,target.x,target.y)<TILE*.65)damageEnemy(e,dmg*.5,u.color);}); if(u.kind==='unit')lunge(u, target); }
      }
      // Annual healing buildings trigger at the start of the year, not each frame.
    });
    // Stronghold drops small stationary defensive turrets at bounded intervals.
    if(s.kingId==='stone'){b._turretTimer=(b._turretTimer==null?8:b._turretTimer)-dt;if(b._turretTimer<=0&&(b._turrets||0)<6){b._turretTimer=8/Math.pow(2,s._decreeEff.towerdome||0);b._turrets=(b._turrets||0)+1;const inst=makeCard('o_keep');b.units.push({inst,c:s.capital.c,r:s.capital.r,x:b.capital.x+TILE*.5,y:b.capital.y+(b._turrets-3)*10,hp:1,maxHp:1,atk:5,spd:.6,range:3,role:'tower',color:TINT.stone,kind:'building',cd:0,dead:false,temp:true,buff:{atk:0,spd:0,hp:0}});}}
    // Pagoda periodically summons small temporary Imps. Timing/cap are prototype defaults.
    if(s.kingId==='blood'){
      b._impTimer=(b._impTimer==null?6:b._impTimer)-dt;
      if(b._impTimer<=0&&(b._pagodaImps||0)<9*Math.pow(2,s._decreeEff.evilpact||0)&&b.units.length<120){b._impTimer=6;b._pagodaImps=(b._pagodaImps||0)+1;const inst=makeCard('b_warband');b.units.push({inst,c:s.capital.c,r:s.capital.r,x:b.capital.x+12,y:b.capital.y+12,hp:12,maxHp:12,atk:5,spd:1,range:1,role:'melee',color:TINT.blood,kind:'unit',cd:0,dead:false,temp:true,buff:{atk:0,spd:0,hp:0}});addFloat(b.capital.x,b.capital.y,'IMP','#ff9f9f');}
    }
    // Treant's persistent local healing zone; Nettle damages intruders in it.
    if(s.kingId==='nature'){
      const radius=TILE*2; b.units.forEach(u=>{if(!u.dead&&u.kind==='unit'&&dist(u.x,u.y,b.capital.x,b.capital.y)<radius)u.hp=Math.min(u.maxHp,u.hp+dt*2*Math.pow(2,s._decreeEff.revitalize||0));});
      if(s._decreeEff.nettle)b.enemies.forEach(e=>{if(!e.dead&&dist(e.x,e.y,b.capital.x,b.capital.y)<radius)damageEnemy(e,dt*2,'#a8e588');});
    }
    // Mothership moves independently; the marked base plot remains the breach point.
    if(s.kingId==='progress'){
      const ship=b.capital;ship.flyX=ship.flyX==null?ship.x:ship.flyX;ship.flyY=ship.flyY==null?ship.y:ship.flyY;
      let goal=ship.steer;if(!goal){const enemies=b.enemies.filter(e=>!e.dead).sort((a,b)=>dist(a.x,a.y,ship.flyX,ship.flyY)-dist(b.x,b.y,ship.flyX,ship.flyY));if(enemies.length&&dist(enemies[0].x,enemies[0].y,ship.flyX,ship.flyY)>TILE*2.5)goal=enemies[0];}
      if(goal){let dx=goal.x-ship.flyX,dy=goal.y-ship.flyY,dd=Math.hypot(dx,dy)||1,step=Math.min(dd,dt*TILE*.45);ship.flyX+=dx/dd*step;ship.flyY+=dy/dd*step;if(ship.steer&&dd<TILE*.2)ship.steer=null;}
    }
    // capital attack
    const capX=s.kingId==='progress'?b.capital.flyX:b.capital.x,capY=s.kingId==='progress'?b.capital.flyY:b.capital.y;
    b.capital.cd -= dt;
    if (b.capital.cd <= 0) {
      let target = null, best = 1e9;
      b.enemies.forEach(e => { if (e.dead) return; const d = dist(capX, capY, e.x, e.y) / TILE; if (d <= b.capital.range && d < best) { best = d; target = e; } });
      if (target) {
        b.capital.cd = 1 / Math.max(0.3, b.capital.spd);
        if(s.kingId==='arcane') {const hit=[target,...b.enemies.filter(e=>e!==target&&!e.dead&&dist(e.x,e.y,target.x,target.y)<TILE*1.5).slice(0,2)];hit.forEach(e=>b.projectiles.push({x:b.capital.x,y:b.capital.y,tx:e.x,ty:e.y,target:e,dmg:b.capital.atk,spd:11,color:'#a4cfff'}));}
        else if(s.kingId==='greed'){b.capital.cd=3;b.projectiles.push({x:b.capital.x,y:b.capital.y,tx:target.x,ty:target.y,target,dmg:target.boss?b.capital.atk:Math.max(999,target.hp),spd:15,color:'#ffe572'});}
        else if(s.kingId==='time'&&!target._bastionWarped){target._bastionWarped=true;target.x+=TILE*2;target.wallTarget=null;damageEnemy(target,b.capital.atk,'#c9a1ff');b.effects.push({x:target.x,y:target.y,color:'#d7b0ff',t:0,type:'impact'});}
        else if(s.kingId==='nomads'){const ally=b.units.find(u=>!u.dead&&u.kind==='unit'&&(u.bannerStacks||0)<3);if(ally){ally.atk+=b.capital.atk*.15;ally.maxHp+=b.capital.atk*.15;ally.hp+=b.capital.atk*.15;ally.bannerStacks=(ally.bannerStacks||0)+1;addFloat(ally.x,ally.y,'BANNER','#ffd084');}}
        else if(s.kingId!=='nature')b.projectiles.push({ x:capX,y:capY,tx:target.x,ty:target.y,target,dmg:b.capital.atk,spd:11,color:s.color,fireball:s.kingId==='order'&&!!s._decreeEff.fireball });
      }
    }
    // enemies move + attack
    b.enemies.forEach(e => {
      if (e.dead) return;
      if(e.poison>0){const tick=Math.min(dt,e.poison);e.poison-=dt;damageEnemy(e,(e.poisonStacks||3)*tick,'#b5e878');if(e.dead)return;}
      if(e.slow>0)e.slow-=dt;if(e.root>0)e.root-=dt;
      b.traps.forEach(t=>{if(!t.done&&dist(e.x,e.y,t.x,t.y)<TILE*.3){t.done=true;damageEnemy(e,t.damage*(s._decreeEff.dynamites?2:1),'#ffbf84');}});if(e.dead)return;
      if(b.attackerId==='nature')e.hp=Math.min(e.maxHp,e.hp+dt);
      e.atkCD -= dt;
      if(e.wallTarget && !e.wallTarget.dead){if(e._lunge>0)e._lunge=Math.max(0,e._lunge-dt);strikeWall(e,e.wallTarget);e.moving=false;return;}
      e.wallTarget=null;
      // Only troops and the base are attack targets; buildings are indestructible.
      let adj = null, bd = 1e9;
      allUnits.forEach(u => { if (u.dead || u.kind!=="unit") return; const d = dist(u.x, u.y, e.x, e.y) / TILE; if (d < bd) { bd = d; adj = u; } });
      const capD = dist(b.capital.x, b.capital.y, e.x, e.y) / TILE;
      const atCap = capD <= 0.65;
      if (atCap) {
        b.breached=true;addFloat(b.capital.x,b.capital.y-10,'BREACH!','#e0556b');return;
      } else if (adj && bd <= (e.role === "ranged" || e.role === "caster" ? 1.5 : 0.58) && !crossingWall(e.x,e.y,adj.x,adj.y,b.walls)) {
        e.moving = false;
        if(e.defId==='b_bomber'){e.dead=true;b.effects.push({x:e.x,y:e.y,color:'#ff9b47',t:0});addFloat(e.x,e.y,'BOOM','#ffd275');allUnits.forEach(u=>{if(!u.dead&&dist(u.x,u.y,e.x,e.y)<TILE*.9)damageUnit(u,e.atk*2);});}
        else if(e.atkCD <= 0) { e.atkCD = e.slow>0?1.25:1; e._lunge=0.18; e._lx=adj.x-e.x; e._ly=adj.y-e.y; if(e.role === "ranged" || e.role === "caster") b.projectiles.push({x:e.x,y:e.y,tx:adj.x,ty:adj.y,target:adj,dmg:e.atk,spd:6,color:"#ef5260",hostile:true,source:e,faction:b.attackerId,role:e.role}); else {b.effects.push({x:adj.x,y:adj.y,color:'#ffafa0',t:0,type:'slash',angle:Math.atan2(adj.y-e.y,adj.x-e.x)});damageUnit(adj, e.atk, e);} }
      } else {
        const target = adj && bd < 3.0 ? adj : b.capital;
        const dx=target.x-e.x, dy=target.y-e.y, dd=Math.hypot(dx,dy)||1;
        const step=Math.min(dd, e.spd * TILE * dt * (e.root>0?0:(e.slow>0?.8:1)) * (b.attackerId === "nomads" ? 1.5 : 1));
        const nx=e.x+dx/dd*step,ny=e.y+dy/dd*step,hit=crossingWall(e.x,e.y,nx,ny,b.walls);
        if(hit){e.x+=dx/dd*step*Math.max(0,hit.t-.001);e.y+=dy/dd*step*Math.max(0,hit.t-.001);e.wallTarget=hit.wall;strikeWall(e,hit.wall);e.moving=false;}
        else {e.x=nx;e.y=ny;e.moving=true;}
      }
      if(e._lunge>0) e._lunge=Math.max(0,e._lunge-dt); if(e.flash>0)e.flash-=dt;
    });
    if(b.breached){endBattle(false);return;}
    // projectiles
    b.projectiles.forEach(p => {
      if (p.done) return;
      if(p.target && !p.target.dead){p.tx=p.target.x;p.ty=p.target.y;}
      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
      if (d <= Math.max(6, p.spd * TILE * dt) || (p.target && p.target.dead)) { if (p.target && !p.target.dead) { if(p.hostile) damageUnit(p.target, p.dmg, p.source); else {damageEnemy(p.target,p.dmg,p.color,p.source);if(p.fireball)b.fires.push({x:p.tx,y:p.ty,time:3});if(['mangler','flame','orbiter','pierce'].includes(p.ability))b.enemies.forEach(e=>{if(e!==p.target&&!e.dead&&dist(e.x,e.y,p.target.x,p.target.y)<TILE*(p.ability==='pierce'?1.4:.7))damageEnemy(e,p.dmg*.5,p.color);});} } p.done = true; }
      else { p.x += dx / d * p.spd * TILE * dt; p.y += dy / d * p.spd * TILE * dt; }
    });
    b.projectiles = b.projectiles.filter(p => !p.done);
    b.fires.forEach(f=>{f.time-=dt;b.enemies.forEach(e=>{if(!e.dead&&dist(e.x,e.y,f.x,f.y)<TILE*.6)damageEnemy(e,dt*2,'#ff8735');});});b.fires=b.fires.filter(f=>f.time>0);
    // boulders (visual + already applied)
    b.boulders.forEach(bo => { bo.t += dt; });
    b.boulders = b.boulders.filter(bo => bo.t < 0.5);
    b.effects.forEach(f=>f.t+=dt);b.effects=b.effects.filter(f=>f.t<(f.type==='death'?.55:.24));
    b.floats.forEach(f => { f.t += dt; f.y -= 18 * dt; });
    b.floats = b.floats.filter(f => f.t < 1);
    // cleanup dead enemies
    b.enemies.forEach(e => { if (e.dead) { b.killed++; s.stats.enemiesKilled++; } });
    b.enemies = b.enemies.filter(e => !e.dead);
    // (units are persistent: dead ones merely sit out this battle and revive next year)
    // win / lose
    if (b.spawnIdx >= b.spawn.length && b.enemies.length === 0) { endBattle(true); return; }
    if (b.time > 110) { // Unresolved invaders win on timeout.
      endBattle(false); return;
    }
    updateBattleHUD();
  }

  function summonAlly(source,id,hp,atk,x,y){if(!battle||battle.units.length>=160)return;const inst=makeCard(id),d=defOf(inst),bonus=1+(battle.s._decreeEff.warhorns||0);hp*=bonus;atk*=bonus;battle.units.push({inst,c:source.c,r:source.r,x:x==null?source.x:x,y:y==null?source.y:y,hp,maxHp:hp,atk,spd:d.speed||1,range:d.range||1,role:d.role||'melee',color:d.color,kind:'unit',cd:0,dead:false,temp:true,buff:{atk:0,spd:0,hp:0}});}
  function lunge(u, t) { u._lunge = 0.12; u._lx = (t.x - u.x); u._ly = (t.y - u.y); }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function damageEnemy(e,dmg,color,source){
    if(e.dead)return;if(battle.s._decreeEff.weakspot&&(e.slow>0||e.root>0||e.poison>0))dmg*=1.5;e.hp-=dmg;e.flash=.16;if(dmg>=1)battle.effects.push({x:e.x,y:e.y,color:color||"#ffe7a5",t:0});
    if(source && source.inst){const k=defOf(source.inst).king;
      if(k==='plague')e.poison=3;if(k==='frost'||defOf(source.inst).ability==='trap')e.slow=2;
      if(source.inst.poison_vial||source.cauldron){e.poison=3;e.poisonStacks=(e.poisonStacks||0)+((source.inst.poison_vial||0)+(source.cauldron||0))*Math.pow(2,battle.s._decreeEff.venom||0);}
      if(source.inst.frost){e.slow=3;if(battle.s._decreeEff.frostbite){e.poison=3;e.poisonStacks=(e.poisonStacks||0)+source.inst.frost;}}
      if(source.inst.static){battle.enemies.filter(o=>o!==e&&!o.dead&&dist(o.x,o.y,e.x,e.y)<TILE*1.2).slice(0,source.inst.static).forEach(o=>damageEnemy(o,source.inst.static,'#a5dfff'));}
      if(source.inst.vampirism)source.hp=Math.min(source.maxHp,source.hp+dmg*.25*source.inst.vampirism);
      if(k==='war' && source.range>1.2) battle.enemies.forEach(other=>{if(other!==e&&!other.dead&&dist(e.x,e.y,other.x,other.y)<TILE*.6)damageEnemy(other,dmg*.25,'#ffd28a');});
    }
    if(e.hp<=0){if(battle.attackerId==='legacy-time'&&!e.revived){e.revived=true;e.hp=e.maxHp*.35;addFloat(e.x,e.y,'REWIND','#e6c5ff');}else {e.dead=true;battle.effects.push({x:e.x,y:e.y,color:e.tint||'#e38266',t:0,type:'death'});if(source&&source.inst){if(source.inst.midas&&Math.random()<.02*source.inst.midas){battle.s.gold++;onGoldReceived(battle.s,1);}if(source.inst.combustion)battle.enemies.forEach(o=>{if(o!==e&&!o.dead&&dist(o.x,o.y,e.x,e.y)<TILE*.75*(1+(battle.s._decreeEff.gunpowder||0)))damageEnemy(o,source.atk*.2*source.inst.combustion,'#ffab63');});}if(battle.s._decreeEff.embalming&&Math.random()<.1&&source)summonAlly(source,'b_warband',e.maxHp,e.atk,e.x,e.y);}}
    if(dmg>=1)addFloat(e.x,e.y-6,'-'+Math.round(dmg),color||'#fff');
  }
  function damageUnit(u,dmg,source){
    if(u.dead||u.kind!=="unit")return;if(source&&battle.s._decreeEff.poisonthorns){source.poison=3;source.poisonStacks=(source.poisonStacks||0)+battle.s._decreeEff.poisonthorns;}if(source&&u.inst&&defOf(u.inst).ability==='reflect')damageEnemy(source,dmg,'#9ae9ec');if(u.coats>0){u.coats--;addFloat(u.x,u.y,'BLOCK','#cceaff');return;}u.hp-=dmg;u.flash=.16;if(dmg>=1)battle.effects.push({x:u.x,y:u.y,color:"#ffb7a6",t:0});
    if(source){const k=battle.attackerId;
      if(k==='plague')u.poison=3;if(k==='frost')u.slow=2;
      if(k==='blood')source.hp=Math.min(source.maxHp,source.hp+dmg*.12);
      if(k==='war' && (source.role==='ranged'||source.role==='caster'))battle.units.concat(battle.supports).forEach(o=>{if(o!==u&&!o.dead&&dist(u.x,u.y,o.x,o.y)<TILE*.6)damageUnit(o,dmg*.25);});
    }
    if(dmg>=1)addFloat(u.x,u.y,'-'+Math.round(dmg),'#e0556b');if(u.hp<=0){if(u.inst&&defOf(u.inst).ability==='legacy-revive'&&u.kind==='unit'&&!u.revived){u.revived=true;u.hp=u.maxHp*.35;addFloat(u.x,u.y,'REWIND','#e6c5ff');}else{u.dead=true;allPlots(battle.s).filter(z=>z.defId==='b_demonaltar').forEach(z=>buffStats(z,.005));battle._allyDeaths=(battle._allyDeaths||0)+1;if(battle.s._decreeEff.insurance&&battle._allyDeaths%9===0){battle.s.gold+=battle.s._decreeEff.insurance;onGoldReceived(battle.s,battle.s._decreeEff.insurance);}battle.effects.push({x:u.x,y:u.y,color:u.color||'#a7c8da',t:0,type:'death'});if(u.inst&&u.inst.carnage)battle.enemies.forEach(e=>{if(!e.dead&&dist(e.x,e.y,u.x,u.y)<TILE*.9*(1+(battle.s._decreeEff.gunpowder||0)))damageEnemy(e,u.maxHp*.1*u.inst.carnage,'#ff5959');});u.inst && s_board_set(u);
      cemeteryOnDeath(u);
    }}
  }
  function cemeteryOnDeath(u){
    if(u.kind==='unit'&&!u.temp){const near=battle.supports.find(z=>!z.dead&&defOf(z.inst).ability==='cemetery'&&Math.max(Math.abs(z.c-u.c),Math.abs(z.r-u.r))<=1);if(near&&battle.units.length<120){const inst=makeCard('b_warband');battle.units.push({inst,c:u.c,r:u.r,x:u.x,y:u.y,hp:12,maxHp:12,atk:5,spd:1,range:1,role:'melee',color:TINT.blood,kind:'unit',cd:0,dead:false,temp:true,buff:{atk:0,spd:0,hp:0}});addFloat(u.x,u.y,'IMP','#ff9f9f');}}

  }
  function s_board_set(u) { /* handled in cleanup */ }
  function addFloat(x, y, txt, color) { if (battle) battle.floats.push({ x, y, txt, color, t: 0 }); }

  function trebuchet(tx, ty) {
    const b = battle; if (!b || b.over) return;
    if (b.trebCD > 0) { toast("Trebuchet reloading..."); return; }
    if (b.trebMax <= 0) { toast("No trebuchet shots left."); return; }
    b.trebMax--; b.trebCD = 2.5;
    b.boulders.push({ x: tileCenter(b.s.capital.c), y: tileCenter(b.s.capital.r), tx, ty, t: 0, dmg: b.trebDmg });
    // apply AoE
    const radius = TILE * TREBUCHET_RADIUS;
    b.enemies.forEach(e => { if (!e.dead && dist(e.x, e.y, tx, ty) <= radius) damageEnemy(e, b.trebDmg, "#f3c969"); });
    addFloat(tx, ty, "BOOM", "#f3c969");
    updateBattleHUD();
  }

  function endBattle(win) {
    const b = battle; if (b.over) return; b.over = true; b.result = win;
    const s = b.s;if(b.rainbow)s._rainbowBattleDone=true;b.traps.filter(t=>!t.done).forEach(t=>{t.inst.savedTraps=(t.inst.savedTraps||0)+1;});
    cancelAnimationFrame(rafId); rafId = null;
    if (win) {
      sfx("win");
      const reward = 5 + s.year + Math.floor(b.killed * 0.6);
      s.gold += reward; s.stats.goldEarned += reward;onGoldReceived(s,reward);
      logMsg(s, "Victory! +" + reward + " gold. " + b.killed + " foes slain.", "gr");
      // The remaining cards stay in hand; one loot card is added after battle.
      // loot from attacker
      openLoot(s, b.rainbow?'rainbow':b.attackerId);
    } else {
      sfx("lose");
      s.lives = (s.lives == null ? 3 : s.lives) - 1;
      if (s.lives <= 0 || b.boss) {
        logMsg(s, "The capital has fallen. Your reign ends.", "r");
        setTimeout(() => gameOver(s, false), 600);
      } else {
        s.gold += 9;
        logMsg(s, "The battle is lost: one life spent. Choose a card from your own king.", "r");
        openLoot(s, s.kingId, true);
      }
    }
  }

  /* ============================ LOOT ============================ */
  function openLoot(s, kingId, loss) {
    if(s.kingId==='rainbow')kingId='rainbow';
    if(!loss&&s._decreeEff.gambling){for(let i=0;i<2;i++)addCard(s,pick(cardsOfKing(kingId)));s._lootKing=KING_BY_ID[kingId];s._lootLoss=false;afterYear(s);return;}
    const pool = cardsOfKing(kingId);
    const choices = shuffle(pool.slice()).slice(0, 3);
    const n = s.doubleLoot ? 2 : 1;
    S._lootChoices = choices; S._lootKing = kingId==='rainbow'?{id:'rainbow',name:'Rainbow Army'}:KING_BY_ID[kingId]; S._lootTake = n; S._lootLoss = !!loss;
    setScreen("loot");
  }
  function takeLoot(s, defId) {
    addCard(s, defId);
    S._lootTake--;
    if (S._lootTake <= 0) { afterYear(s); }
    else { renderLoot(); }
  }

  /* ============================ AFTER YEAR ============================ */
  function afterYear(s) {
    // mark king defeated (counts once)
    if (s._lootKing && !s._defeated) { s._defeated = {}; }
    if (s._lootKing && s._lootKing.id!=='rainbow' && !s._lootLoss && !s._defeated[s._lootKing.id]) { s._defeated[s._lootKing.id] = true; s.stats.kingsDefeated++; logMsg(s, "Looted " + s._lootKing.name + "!", "g"); }
    s._lootKing = null;
    // consume 1-year blessings
    s.blessings = s.blessings.filter(b => { b.years--; return b.years > 0; });
    // advance
    s.year++;
    // leaderboard (pvp)
    if (s.leaderboard) {
      s.leaderboard.forEach(l => { if (l.alive && Math.random() < 0.35) { l.score += ri(1, 3); } if (l.score >= s.year && Math.random() < 0.15) l.alive = false; });
    }
    if (s.year > s.maxYear) { victory(s); return; }
    startYear(s);
    setScreen("playing");
    if (s._pendingEvent) { const ev = s._pendingEvent; s._pendingEvent = null; renderEvent(ev); }
    else if(s.councilChoices&&s.councilChoices.length)openCouncil(s);
    else if(s.diplomat)openDiplomat(s);
    else if(isShopYear(s)&&s.shopYear===s.year)openShopModal();
    else if(eventAt(s.year)==='Free plot'&&s.expansionCredits)openTowerNotice(s);
    else if(eventAt(s.year)==='Prophecy')openYearNotice('THE PROPHECY','A plot has been marked. Its attack bonus awakens in year 16.');
    else if(eventAt(s.year)==='Blessing')openYearNotice('THE BLESSING','The foretold plot now gains its attack bonus.');
    saveRun(s);
  }

  /* ============================ SHOP ============================ */
  function rollShop(s) {
    const pool=[...ORIGINAL_CARD_IDS].filter(id=>(s.kingId!=='rainbow'||CARD[id].king==='rainbow')&&CARD[id].king!=='chaos'&&CARD[id].type===(s.merchantKind||'unit'));
    const ids=shuffle(pool.slice()).slice(0,6);while(s.kingId==='rainbow'&&ids.length<6&&pool.length)ids.push(pick(pool));s.shop=ids.map(id=>({defId:id,cost:30+15*(s.merchantBuys||0)}));
  }
  function shopCost(s,it){let cost=it.cost;if(s._decreeEff.mecenate)cost=Math.ceil(cost/Math.pow(2,s._decreeEff.mecenate));if(s._perkEff&&s._perkEff.shopDiscount)cost=Math.round(cost*(1-s._perkEff.shopDiscount));return cost;}
  function buyShop(s, idx) {
    if(!isShopYear(s) || s.shopYear !== s.year) {toast("The merchant is not here this year.");return;}
    const it = s.shop[idx]; if (!it) return;
    let cost = shopCost(s,it);
    if (s.gold < cost) { toast("Not enough gold."); return; }
    s.gold -= cost; s.stats.goldEarned -= cost;
    addCard(s, it.defId);
    s.shop.splice(idx, 1);s.merchantBuys=(s.merchantBuys||0)+1;s.shop.forEach(x=>x.cost=30+15*s.merchantBuys);
    toast("Bought " + CARD[it.defId].name);
    renderShop(); renderHUD();
  }

  /* ============================ DIPLOMACY ============================ */
  function toggleDiplomacy(s, kid) {
    if (kid === s.kingId) return;
    if (s.diplomacy[kid] === "war") {
      // make peace (costs gold)
      const cost = 15 + s.year;
      if (s.gold < cost) { toast("Need " + cost + " gold for peace."); return; }
      s.gold -= cost; s.diplomacy[kid] = "peace"; s.warring = s.warring.filter(k => k !== kid);
      logMsg(s, "Made peace with " + KING_BY_ID[kid].name + " (-" + cost + "g).", "gr");
    } else {
      s.diplomacy[kid] = "war"; if (!s.warring.includes(kid)) s.warring.push(kid);
      logMsg(s, "Declared war on " + KING_BY_ID[kid].name + "!", "r");
    }
    if (!s.warring.includes(s.nextAttacker)) {s.nextAttacker = s.warring.length ? pick(s.warring) : s.kingId;refreshWave(s);}
    renderSide(); renderHUD(); renderBoard();
  }

  /* ============================ EXPAND ============================ */
  function tryExpand(s) {
    if(!s.expansionCredits){toast('Free plot visits: years 12, 19 and 27.');return;}
    s._placingExpansion=!s._placingExpansion;selCard=null;renderHand();renderBoard();
    toast(s._placingExpansion?'Select a glowing locked plot to unlock for free.':'Plot selection cancelled.');
  }

  /* ============================ GAME OVER / VICTORY ============================ */
  function gameOver(s, won) {
    s.over = true;
    // award xp
    const xp = s.year + s.stats.kingsDefeated * 3 + (won ? 20 : 0);
    META.xp[s.kingId] = (META.xp[s.kingId] || 0) + xp;
    META.best.year = Math.max(META.best.year || 0, s.year);
    META.best.kings = Math.max(META.best.kings || 0, s.stats.kingsDefeated);
    const score = s.year * 10 + s.stats.kingsDefeated * 30 + s.stats.enemiesKilled;
    META.best.score = Math.max(META.best.score || 0, score);
    save("9realms_meta", META);
    clearRun();
    setScreen("gameover", { won, xp, score });
  }
  function victory(s) { gameOver(s, true); }

  /* ============================ SAVE / LOAD RUN ============================ */
  function saveRun(s) { try { const data = { s, selectedKing, selectedPerks, ts: Date.now() }; save("9realms_run", data); } catch (e) {} }
  function clearRun() { try { localStorage.removeItem("9realms_run"); } catch (e) {} }
  function hasRun() { return !!load("9realms_run", null); }

  /* ============================ SFX (tiny WebAudio) ============================ */
  let actx = null;
  function sfx(kind) {
    if (!META.settings || !META.settings.sfx) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.connect(g); g.connect(actx.destination);
      const f = { place: 440, cast: 660, win: 880, lose: 160, click: 330, buy: 550 }[kind] || 440;
      o.frequency.value = f; g.gain.value = 0.05;
      o.start(); o.stop(actx.currentTime + 0.12);
    } catch (e) {}
  }

  /* ============================ TOAST ============================ */
  let toastTimer = null;
  function toast(msg) {
    let t = $("#toast");
    if (!t) { t = ce("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.style.opacity = "1";
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.opacity = "0"; }, 1400);
  }

  /* ============================================================================
     RENDERING / UI
     ============================================================================ */
  let canvas = null, ctx = null, tileRects = [], selCard = null, selectedPlot = null, selectedEnemy = null, curScreen = null;
  let inspectingEvent=false;
  function attachEventEye(bg){
    const eye=ce('button','event-eye','◉ <span>Inspect kingdom</span>');eye.type='button';if(eye.setAttribute){eye.setAttribute('aria-label','Inspect kingdom');eye.setAttribute('aria-pressed','false');}
    let previous=null;
    eye.onclick=()=>{inspectingEvent=!inspectingEvent;if(inspectingEvent){previous={selCard,selectedPlot,selectedEnemy};selCard=null;selectedPlot=null;selectedEnemy=null;}else if(previous){({selCard,selectedPlot,selectedEnemy}=previous);previous=null;}bg.classList.toggle('inspecting',inspectingEvent);document.body.classList.toggle('event-inspection',inspectingEvent);eye.innerHTML=inspectingEvent?'↩ <span>Return to event</span>':'◉ <span>Inspect kingdom</span>';eye.setAttribute('aria-label',inspectingEvent?'Return to event':'Inspect kingdom');eye.setAttribute('aria-pressed',String(inspectingEvent));renderHand();renderBoard(); };
    bg.appendChild(eye);return eye;
  }
  function removeEventOverlay(bg){if(bg)bg.remove();inspectingEvent=false;document.body.classList.remove('event-inspection');}

  function setScreen(name, data) {
    curScreen = name;
    if (name === "menu") renderMenu();
    else if (name === "kingselect") renderKingSelect();
    else if (name === "kingdeck") renderKingDeck();
    else if (name === "perks") renderPerks();
    else if (name === "mode") renderModeSelect();
    else if (name === "quest") renderQuestSelect();
    else if (name === "joker") renderJoker();
    else if (name === "help") renderHelp();
    else if (name === "stats") renderStats();
    else if (name === "playing") renderPlaying();
    else if (name === "battle") renderBattle();
    else if (name === "loot") renderLoot();
    else if (name === "shop") { renderPlaying(); openShopModal(); }
    else if (name === "event") renderEvent(data);
    else if (name === "gameover") renderGameOver(data);
  }

  /* ---------- MENU ---------- */
  function menuShell(title, subtitle){
    const root=ce('div','screen illustrated-menu');
    const veil=ce('div','menu-veil');root.appendChild(veil);
    const brand=ce('div','menu-brand');brand.innerHTML='<span class="brand-number">9</span><span class="brand-word">REALMS</span><small>A KINGDOM IN YOUR HANDS</small>';root.appendChild(brand);
    const content=ce('div','menu-content');content.appendChild(ce('div','menu-eyebrow',subtitle));content.appendChild(ce('h1',null,title));root.appendChild(content);
    app().appendChild(root);return {root,content};
  }
  function menuButton(content,label,description,handler,primary){
    const b=ce('button','menu-action'+(primary?' featured':''));b.innerHTML='<span>'+label+'</span>'+(description?'<small>'+description+'</small>':'')+'<i>›</i>';b.onclick=handler;content.appendChild(b);return b;
  }
  function renderMenu() {
    app().innerHTML='';const {root,content}=menuShell('Build your kingdom','A STRATEGY ROGUELIKE');
    content.appendChild(ce('p','menu-intro','Draw your cards. Raise your army. Defend your realm.'));
    menuButton(content,'▶ New Reign','Choose a path and begin a new story',()=>{sfx('click');setScreen('mode');},true);
    const resume=menuButton(content,'⚔ Continue Run','Return to your saved kingdom',()=>{sfx('click');resumeRun();});resume.disabled=!hasRun();
    menuButton(content,'♛ King Select & Perks','Explore your rulers and abilities',()=>setScreen('kingselect'));
    const extras=ce('div','menu-minor');const h=ce('button','menu-link','How to Play'),r=ce('button','menu-link','Records & Settings');h.onclick=()=>setScreen('help');r.onclick=()=>setScreen('stats');extras.appendChild(h);extras.appendChild(r);content.appendChild(extras);
    root.appendChild(ce('div','menu-signature','NINE CROWNS  ·  ONE KINGDOM'));
  }
  function renderModeSelect() {
    app().innerHTML='';const {content}=menuShell('Choose your path','A NEW REIGN');
    content.appendChild(ce('p','menu-intro','Every kingdom begins with a choice.'));
    const modes=[{id:'campaign',n:'👑 Campaign',d:'Survive 33 years to claim the crown.'},{id:'endless',n:'♾ Endless',d:'Build without a year limit.'},{id:'quest',n:'🎯 Quest Mode',d:'Unique challenges and special rules.'},{id:'joker',n:'🃏 Joker Mode',d:'Design a custom run.'},{id:'pvp',n:'🏆 Rival Challenge (Offline)',d:'Face eight simulated rivals.'}];
    modes.forEach((m,i)=>menuButton(content,m.n,m.d,()=>{sfx('click');pendingMode=m.id;pendingDifficulty=1;pendingQuest='q_default';pendingJoker=null;if(m.id==='quest')setScreen('quest');else if(m.id==='joker'){selectedKing='joker';setScreen('joker');}else setScreen('kingselect');},i===0));
    const back=ce('button','menu-link menu-back','← Back');back.onclick=()=>setScreen('menu');content.appendChild(back);
  }
  let pendingMode = "campaign", pendingQuest = "q_default", pendingJoker = null, pendingDifficulty = 1;

  /* ---------- QUEST SELECT ---------- */
  function renderQuestSelect() {
    app().innerHTML = "";
    const wrap = ce("div", "screen center col");
    const card = ce("div", "menu-card col");
    card.appendChild(ce("h2", null, "Quest Mode"));
    QUESTS.filter(q => q.id !== "q_default" && q.id !== "q_swarm").forEach(q => {
      const b = ce("button", "btn", "<b>" + q.name + "</b><br><span class='muted' style='font-size:12px'>" + q.desc + "</span>");
      b.style.textAlign = "left";
      b.onclick = () => { sfx("click"); pendingQuest = q.id; if (q.mods.difficulty) pendingDifficulty = q.mods.difficulty; setScreen("kingselect"); };
      card.appendChild(b);
    });
    const back = ce("button", "btn ghost", "← Back"); back.onclick = () => setScreen("mode"); card.appendChild(back);
    wrap.appendChild(card); app().appendChild(wrap);
  }

  /* ---------- JOKER CONFIG ---------- */
  let jokerFilter='all', jokerInspect=null;
  function defaultJoker(){return {gold:25,capHP:100,wallBonus:0,grid:5,centralOnly:true,king:'order',diff:1,cards:['o_squire','o_archer','o_farm','o_smith','o_keep','o_wild','o_coat','o_knight','g_merc']};}
  function renderJoker(){
    const oldPool=$('.joker-pool'),oldScroll=oldPool?oldPool.scrollTop:0;app().innerHTML='';if(!pendingJoker)pendingJoker=defaultJoker();const j=pendingJoker;
    if(!j.cards||!Array.isArray(j.cards))j.cards=defaultJoker().cards.slice();
    const root=ce('div','screen royal-screen joker-screen');const top=ce('div','royal-top');const back=ce('button','royal-square','← Kings');back.onclick=()=>{if(pendingMode==='joker')pendingMode='campaign';setScreen('kingselect')};top.appendChild(back);top.appendChild(ce('h1',null,'THE JOKER'));const heading=ce('span','joker-tag','SPECIAL RULER');top.appendChild(heading);root.appendChild(top);
    const grid=ce('div','joker-layout'),side=ce('div','joker-setup');const portrait=royalFrame(JOKER,'joker-portrait');portrait.disabled=true;side.appendChild(portrait);
    side.appendChild(ce('div','joker-blurb','<b>Build your own kingdom.</b><br>Choose one of the nine bases and nine different cards from their factions.'));
    const fields=ce('div','joker-fields');
    function field(label,el){const wrap=ce('label','joker-field');wrap.appendChild(ce('span',null,label));wrap.appendChild(el);fields.appendChild(wrap)}
    const base=ce('select','num-input');KINGS.forEach(k=>{const o=ce('option',null,k.name+' · '+k.capital.name);o.value=k.id;if(k.id===j.king)o.selected=true;base.appendChild(o)});base.onchange=()=>j.king=base.value;field('BASE',base);
    const gold=ce('input','num-input');gold.type='number';gold.value=j.gold;gold.min=0;gold.max=999;gold.onchange=()=>{j.gold=clamp(+gold.value||0,0,999);gold.value=j.gold};field('STARTING GOLD',gold);
    const diff=ce('select','num-input');[1,2,3].forEach(n=>{const o=ce('option',null,DIFF[n].name);o.value=n;if(j.diff===n)o.selected=true;diff.appendChild(o)});diff.onchange=()=>j.diff=+diff.value;field('DIFFICULTY',diff);
    side.appendChild(fields);grid.appendChild(side);
    const browser=ce('div','joker-library');const header=ce('div','joker-library-head');header.appendChild(ce('div',null,'<b>CHOOSE NINE CARDS</b><br><span>Mix nine kings and Rainbow Army cards · no duplicates</span>'));
    const filter=ce('select','num-input joker-filter');[{id:'all',name:'All factions'},...KINGS,{id:'rainbow',name:'Rainbow Army'}].forEach(k=>{const o=ce('option',null,k.name);o.value=k.id;if(k.id===jokerFilter)o.selected=true;filter.appendChild(o)});filter.onchange=()=>{jokerFilter=filter.value;renderJoker()};header.appendChild(filter);browser.appendChild(header);
    const selected=ce('div','joker-selected');selected.appendChild(ce('strong',null,j.cards.length+'/9 SELECTED'));j.cards.forEach(id=>{const d=CARD[id];if(!d)return;const tag=ce('button','joker-chip',d.name+' ×');tag.title='Remove '+d.name;tag.onclick=()=>{j.cards=j.cards.filter(x=>x!==id);renderJoker()};selected.appendChild(tag)});browser.appendChild(selected);
    const inspected=jokerInspect&&CARD[jokerInspect];const note=ce('div','joker-inspect');note.setAttribute('aria-live','polite');if(inspected){const metrics=[];if(inspected.type==='unit')metrics.push('♥ '+inspected.hp+' · ⚔ '+inspected.atk+' · ↔ '+inspected.range);else if(inspected.atk)metrics.push('⚔ '+inspected.atk+' · ↔ '+inspected.range);note.textContent=inspected.name+' · '+factionName(inspected.king)+' — '+inspected.desc+(metrics.length?'  '+metrics.join(' '):'');}else note.textContent='Select a card to see its effect and stats. Tap a selected card again to remove it.';browser.appendChild(note);
    const pool=ce('div','joker-pool');const ids=Object.keys(CARD).filter(id=>ORIGINAL_CARD_IDS.has(id)&&(jokerFilter==='all'||CARD[id].king===jokerFilter));
    ids.forEach(id=>{const d=CARD[id],chosen=j.cards.includes(id),card=buildArtCard(d,{selected:chosen,full:true});card.setAttribute('aria-label',(chosen?'Remove ':'Add ')+d.name+' · '+factionName(d.king));card.setAttribute('role','button');card.setAttribute('aria-pressed',String(chosen));card.dataset.cardId=id;card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}});card.title=d.desc;card.onclick=()=>{const keepFocus=document.activeElement===card;jokerInspect=id;if(chosen)j.cards=j.cards.filter(x=>x!==id);else if(j.cards.length<9)j.cards.push(id);else toast('Choose exactly nine cards. Remove one first.');renderJoker();if(keepFocus){const next=$('[data-card-id="'+id+'"]');if(next)next.focus()}};pool.appendChild(card)});browser.appendChild(pool);grid.appendChild(browser);root.appendChild(grid);
    const actions=ce('div','royal-actions joker-actions');const reset=ce('button','royal-btn','Reset deck');reset.onclick=()=>{j.cards=defaultJoker().cards.slice();renderJoker()};actions.appendChild(reset);const rainbowPreset=ce('button','royal-btn','Rainbow starter');rainbowPreset.onclick=()=>{j.cards=['o_squire','o_archer','o_farm','r_slime','r_hermit','r_temple','r_haste','r_echoform','r_gigantify'];jokerFilter='rainbow';renderJoker()};actions.appendChild(rainbowPreset);const start=ce('button','royal-btn royal-play','⚔ Begin Joker Reign ▶');start.disabled=j.cards.length!==9;start.onclick=()=>{pendingMode='joker';selectedKing='joker';pendingDifficulty=j.diff;startReign()};actions.appendChild(start);root.appendChild(actions);app().appendChild(root);pool.scrollTop=oldScroll;
  }

  /* ---------- KING SELECT ---------- */
  let deckSelected=null;
  function royalFrame(k,extra){
    const card=ce('button','king-card royal-card '+(extra||''));card.type='button';card.setAttribute('aria-label',k.name);
    if(card.style.setProperty)card.style.setProperty('--royal',k.color);
    card.innerHTML='<span class="royal-corner">K<br>◆</span><span class="royal-art" style="background-image:url(assets/king-'+k.id+'.png)"></span><span class="royal-name">'+k.name+'</span>';
    return card;
  }
  function kingActions(root){
    const actions=ce('div','royal-actions');
    const perk=ce('button','royal-btn','Perks ('+availPoints()+')');perk.onclick=()=>setScreen('perks');actions.appendChild(perk);
    const difficultyWrap=ce('label','royal-difficulty');difficultyWrap.appendChild(ce('span',null,'DIFFICULTY'));
    const select=ce('select','num-input');[1,2,3].forEach(d=>{const o=ce('option',null,DIFF[d].name);o.value=d;if(d===(pendingJoker?pendingJoker.diff:pendingDifficulty))o.selected=true;select.appendChild(o)});
    select.disabled=!!(QUESTS.find(q=>q.id===pendingQuest)||QUESTS[0]).mods.difficulty;select.onchange=()=>{pendingDifficulty=+select.value;if(pendingJoker)pendingJoker.diff=pendingDifficulty;};difficultyWrap.appendChild(select);actions.appendChild(difficultyWrap);
    const start=ce('button','royal-btn royal-play','⚔ Begin Reign ▶');start.onclick=()=>{sfx('click');if(selectedKing==='joker')setScreen('joker');else startReign()};actions.appendChild(start);root.appendChild(actions);
  }
  function renderKingSelect(){
    app().innerHTML='';if(!SELECTABLE_KINGS.some(k=>k.id===selectedKing))selectedKing='order';const k=selectedKing==='joker'?JOKER:KING_BY_ID[selectedKing];
    const root=ce('div','screen royal-screen');if(root.style.setProperty)root.style.setProperty('--royal',k.color);
    const top=ce('div','royal-top');const back=ce('button','royal-square','← Back');back.onclick=()=>setScreen('mode');top.appendChild(back);top.appendChild(ce('h1',null,'CHOOSE YOUR KING'));
    const random=ce('button','royal-square','⚄ Random');random.onclick=()=>{selectedKing=pick(SELECTABLE_KINGS).id;renderKingSelect()};top.appendChild(random);root.appendChild(top);
    const lead=ce('div','royal-lead','<span>YOUR RULER</span><strong>'+k.name+'</strong><small>'+k.tag+'</small>');root.appendChild(lead);
    const stage=ce('div','royal-stage');const prev=ce('button','royal-arrow','‹'),next=ce('button','royal-arrow','›');prev.setAttribute('aria-label','Previous king');next.setAttribute('aria-label','Next king');
    const change=step=>{const i=SELECTABLE_KINGS.findIndex(x=>x.id===selectedKing);selectedKing=SELECTABLE_KINGS[(i+step+SELECTABLE_KINGS.length)%SELECTABLE_KINGS.length].id;renderKingSelect()};prev.onclick=()=>change(-1);next.onclick=()=>change(1);stage.appendChild(prev);
    const rail=ce('div','king-grid royal-rail'),selectedIndex=SELECTABLE_KINGS.findIndex(x=>x.id===selectedKing),ordered=Array.from({length:SELECTABLE_KINGS.length},(_,i)=>SELECTABLE_KINGS[(selectedIndex+i-5+SELECTABLE_KINGS.length)%SELECTABLE_KINGS.length]);ordered.forEach(kk=>{const kc=royalFrame(kk,selectedKing===kk.id?'sel':'');kc.onclick=()=>{if(selectedKing===kk.id){deckSelected=null;setScreen(kk.id==='joker'?'joker':'kingdeck');return;}selectedKing=kk.id;sfx('click');renderKingSelect()};rail.appendChild(kc)});stage.appendChild(rail);stage.appendChild(next);root.appendChild(stage);
    const detail=ce('div','royal-summary','<b>'+k.name+'</b> — '+k.desc+'<br><span>'+(STYLE[k.id]||'Mix a custom deck from the nine kingdoms.')+'</span>');root.appendChild(detail);
    const view=ce('button','royal-deck-link','View deck & card details  ›');view.textContent=selectedKing==='joker'?'Customize Joker deck  ›':'View deck & card details  ›';view.onclick=()=>{deckSelected=null;setScreen(selectedKing==='joker'?'joker':'kingdeck')};root.appendChild(view);
    kingActions(root);app().appendChild(root);
    const active=rail.querySelector('.sel');if(active&&active.scrollIntoView&&typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{if(curScreen==='kingselect'&&active.isConnected)active.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'});});
  }
  function renderKingDeck(){
    const previousStrip=$('.deck-strip'),previousScroll=previousStrip?previousStrip.scrollLeft:0;app().innerHTML='';const k=KING_BY_ID[selectedKing]||KINGS[0],ids=cardsOfKing(k.id),id=ids.includes(deckSelected)?deckSelected:(k.start[0]||ids[0]);deckSelected=id;const selected=CARD[id];
    const root=ce('div','screen royal-screen deck-screen');if(root.style.setProperty)root.style.setProperty('--royal',k.color);
    const top=ce('div','royal-top');const back=ce('button','royal-square','← Kings');back.onclick=()=>setScreen('kingselect');top.appendChild(back);top.appendChild(ce('h1',null,k.name));const perks=ce('button','royal-square','Perks');perks.onclick=()=>setScreen('perks');top.appendChild(perks);root.appendChild(top);
    const grid=ce('div','deck-layout');const left=ce('div','deck-library');left.appendChild(ce('div','deck-caption','EXPLORE THE DECK <span>· '+ids.length+' cards in this build</span>'));
    const strip=ce('div','deck-strip');ids.forEach(cid=>{const d=CARD[cid],card=buildArtCard(d,{selected:cid===id,full:true,starter:k.start.includes(cid)});card.setAttribute('aria-label','Inspect '+d.name);card.onclick=()=>{deckSelected=cid;renderKingDeck()};if(card.addEventListener)card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}});strip.appendChild(card)});left.appendChild(strip);left.appendChild(ce('p','deck-note','Select any card to see its details. STARTER cards may appear in the opening deck.'));grid.appendChild(left);
    const info=ce('div','deck-inspector');info.appendChild(buildArtCard(selected,{full:true,large:true}));const stats=ce('div','deck-stats');const details=[];
    details.push(selected.type==='unit'?'Unit':selected.type==='building'?'Indestructible building':'Spell');if(selected.type==='unit')details.push('♟ '+squadCount({gold:0},{defId:id,level:1})+' fighters'+(id==='g_merc'?' at zero gold (1 per 15 gold held; max 120)':''));if(selected.type==='unit'&&selected.hp)details.push('♥ '+selected.hp+' base health');if(selected.atk)details.push('⚔ '+selected.atk+' base attack');if(selected.range)details.push('↔ '+selected.range+' range');if(selected.speed)details.push('◷ '+selected.speed+' attacks/sec');if(selected.income)details.push('⛁ '+selected.income+' gold / year');
    stats.innerHTML='<b>Card details</b><p>'+selected.desc+'</p>'+details.map(x=>'<span>'+x+'</span>').join('')+'<small>Faction · '+k.name+'<br>Rarity · '+selected.rarity+'</small>';info.appendChild(stats);grid.appendChild(info);root.appendChild(grid);kingActions(root);app().appendChild(root);strip.scrollLeft=previousScroll;
  }

  /* ---------- PERKS ---------- */
  function renderPerks() {
    app().innerHTML = "";
    const wrap = ce("div", "screen col");
    const head = ce("div", "row"); head.style.padding = "12px";
    head.appendChild(ce("h2", null, "Perk Sanctum"));
    const back = ce("button", "btn ghost", "← Back"); back.style.marginLeft = "auto"; back.onclick = () => setScreen("kingselect");
    head.appendChild(back); wrap.appendChild(head);
    const pts = ce("p", "hl"); pts.style.padding = "0 14px"; pts.textContent = "Available perk points: " + availPoints() + "  (earn more by playing runs)";
    wrap.appendChild(pts);
    const body = ce("div"); body.style.padding = "0 14px 20px"; body.style.overflow = "auto";
    // shared
    body.appendChild(ce("div", "panel-h", "Shared Perks"));
    PERKS.filter(p => p.king === "shared").forEach(p => body.appendChild(perkRow(p)));
    // king specific
    KINGS.forEach(k => {
      body.appendChild(ce("div", "panel-h", k.name + " Perks"));
      PERKS.filter(p => p.king === k.id).forEach(p => body.appendChild(perkRow(p, k)));
    });
    wrap.appendChild(body); app().appendChild(wrap);
  }
  function perkRow(p, k) {
    const owned = META.perks[p.id];
    const row = ce("div", "decree");
    row.innerHTML = "<b>" + p.name + "</b> <span class='muted'>(" + p.cost + " pt" + (p.cost > 1 ? "s" : "") + ")</span><br>" + p.desc;
    if (!owned) {
      const b = ce("button", "btn sm", availPoints() >= p.cost ? "Unlock" : "Need " + p.cost + " pts");
      b.disabled = availPoints() < p.cost;
      b.style.marginTop = "6px"; b.onclick = () => { META.perks[p.id] = true; META.spent = (META.spent || 0) + p.cost; save("9realms_meta", META); sfx("buy"); renderPerks(); };
      row.appendChild(b);
    } else { const ok = ce("span", "tag", "✓ Owned"); ok.style.marginTop = "6px"; ok.style.display = "inline-block"; row.appendChild(ok); }
    return row;
  }

  /* ---------- HELP ---------- */
  function renderHelp() {
    app().innerHTML = "";
    const wrap = ce("div", "screen center col");
    const card = ce("div", "menu-card col");
    card.appendChild(ce("h2", null, "How to Play"));
    const ul = ce("ul", "help-list");
    const items = [
      "<b>Goal:</b> Stop all invaders before one reaches your base. A breach costs a life; a final-battle breach ends the run. Buildings are indestructible, but Wallmaker walls can be broken.",
      "<b>Each Year:</b> Start with three cards. Play or discard down to two; normally that means one card per year. Loot and shop cards add to your hand.",
      "<b>Card details:</b> Click a card to inspect it. Units and buildings remain on their plots; only the same card upgrades them. Destructive spells clear plots for reuse. Plot-targeted spells are played by clicking a valid plot; global spells use Cast. Discard for 9 gold.",
      "<b>Card types:</b> Units fight, Buildings buff/attack/earn gold, Spells are instant enchantments.",
      "<b>Positioning:</b> Place troops up front, ranged units and towers behind, and supports beside allies. Wallmaker surrounds unlocked plots with destructible walls.",
      "<b>Auto-battle:</b> Enemy armies march from the right toward your Capital. Your units fire automatically.",
      "<b>Trebuchet:</b> During battle, press Trebuchet, then tap/click the field to fling a boulder. Limited shots.",
      "<b>Loot:</b> Win a year to add a card from the attacking king to your hand.",
      "<b>Economy:</b> Earn gold from buildings & victories. Reroll drafts; the merchant visits in years 10, 25 and 31. Unlock a free adjacent plot in years 12, 19 and 27.",
      "<b>Diplomacy:</b> Make peace (stops invasions, loses loot) or declare war on rival kings.",
      "<b>Meta:</b> Earn King XP to unlock Perks; collect Decrees (relics) and Blessings for power.",
      "<b>Modes:</b> Campaign, Endless, Quest, Joker (custom), and an offline challenge against 8 simulated rivals.",
      "<b>Tip:</b> Stack buffs multiplicatively — a few support buildings turn a weak army into a monster."
    ];
    items.forEach(i => { const li = ce("li", null, i); ul.appendChild(li); });
    card.appendChild(ul);
    const back = ce("button", "btn", "← Back"); back.onclick = () => setScreen("menu"); card.appendChild(back);
    wrap.appendChild(card); app().appendChild(wrap);
  }

  /* ---------- STATS ---------- */
  function renderStats() {
    app().innerHTML = "";
    const wrap = ce("div", "screen center col");
    const card = ce("div", "menu-card col");
    card.appendChild(ce("h2", null, "Records"));
    card.appendChild(ce("div", "kv", "<span>Best Year Reached</span><b>" + (META.best.year || 0) + "</b>"));
    card.appendChild(ce("div", "kv", "<span>Most Kings Looted</span><b>" + (META.best.kings || 0) + "</b>"));
    card.appendChild(ce("div", "kv", "<span>Best Score</span><b>" + (META.best.score || 0) + "</b>"));
    card.appendChild(ce("div", "kv", "<span>Total XP</span><b>" + totalXP() + "</b>"));
    card.appendChild(ce("div", "kv", "<span>Perk Points</span><b>" + availPoints() + "</b>"));
    const ph = ce("div", "panel-h", "Per-King XP"); card.appendChild(ph);
    KINGS.forEach(k => { card.appendChild(ce("div", "kv", "<span style='color:" + k.color + "'>" + k.name + "</span><b>" + (META.xp[k.id] || 0) + "</b>")); });
    const sfxRow = ce("label", "toggle"); sfxRow.style.marginTop = "10px";
    const cb = ce("input"); cb.type = "checkbox"; cb.checked = META.settings.sfx; cb.onchange = () => { META.settings.sfx = cb.checked; save("9realms_meta", META); };
    sfxRow.appendChild(cb); sfxRow.appendChild(ce("span", null, " Sound effects"));
    card.appendChild(sfxRow);
    const back = ce("button", "btn", "← Back"); back.onclick = () => setScreen("menu"); card.appendChild(back);
    wrap.appendChild(card); app().appendChild(wrap);
  }

  /* ---------- START REIGN ---------- */
  function startReign() {
    const opts = { mode: selectedKing==='joker'?'joker':pendingMode, king: selectedKing==='joker'?(pendingJoker&&pendingJoker.king||'order'):selectedKing, difficulty: pendingDifficulty, quest: selectedKing==='joker'?'q_default':pendingQuest }; 
    if (pendingMode === "endless" && selectedKing!=="joker") opts.endless = true;
    if (pendingJoker && opts.mode==='joker') { opts.king = pendingJoker.king; opts.difficulty = pendingJoker.diff; opts.joker = pendingJoker; }
    if (pendingMode === "pvp" && selectedKing!=="joker") opts.mode = "pvp";
    S = newRun(opts);
    selCard = null;
    startYear(S);
    saveRun(S);
    setScreen("playing");
  }
  function originalReplacement(id){
    if(ORIGINAL_CARD_IDS.has(id)||id==='r_trash')return id;
    const known={n_grove:'n_forest',n_heal:'n_procreate',n_wall:'o_keep',stone_heal:'stone_earthworks',stone_warden:'stone_ballista',stone_slinger:'stone_trap',stone_forge:'stone_quarry',tech_scout:'tech_executioner',tech_guard:'tech_defender',tech_lab:'tech_recycler',tech_cannon:'tech_converter',tech_cash:'tech_concabulator',tech_surge:'tech_reinforce',nomad_raider:'nomad_mob',nomad_rider:'nomad_raptor',nomad_bow:'nomad_mob',nomad_watch:'nomad_den',nomad_call:'nomad_frost',time_blade:'time_warper',time_bow:'time_orbiter',time_guard:'time_warper',time_tower:'time_hourglass',time_dial:'time_amplifier',time_stasis:'time_adrenaline',time_echo:'time_regression'};
    if(known[id])return known[id];const d=CARD[id],pool=d&&ORIGINAL_POOLS[d.king];if(!pool)return 'o_squire';return pool.find(x=>CARD[x].type===d.type)||pool[0];
  }
  function resumeRun() {
    const data = load("9realms_run", null); if (!data) { setScreen("menu"); return; }
    S = data.s; selectedKing = data.selectedKing; selectedPerks = data.selectedPerks || {};
    // Migrate earlier saves without losing their developed plots.
    if(!S.unlocked){
      if(S.gridSize===3){const old=S.board;S.gridSize=5;S.board=Array.from({length:5},()=>Array(5).fill(null));for(let r=0;r<3;r++)for(let c=0;c<3;c++)S.board[r+1][c+1]=old[r][c];S.capital.c++;S.capital.r++;}
      S.unlocked={};for(let r=0;r<S.gridSize;r++)for(let c=0;c<S.gridSize;c++){const open=S.gridSize!==5||(c>=1&&c<=3&&r>=1&&r<=3)||!!S.board[r][c]||(c===S.capital.c&&r===S.capital.r);if(open)S.unlocked[plotKey(c,r)]=true;}
    }
    S.board.forEach((row,r)=>row.forEach((inst,c)=>{if(inst){inst.defId=originalReplacement(inst.defId);inst.c=c;inst.r=r;}}));
    S.hand=(S.hand||[]).map(x=>typeof x==='string'?makeCard(originalReplacement(x)):({...x,defId:originalReplacement(x.defId)}));S.deck=(S.deck||[]).map(x=>typeof x==='string'?makeCard(originalReplacement(x)):({...x,defId:originalReplacement(x.defId)}));S.shop=(S.shop||[]).map(x=>typeof x==='string'?{defId:originalReplacement(x),cost:30}:({...x,defId:originalReplacement(x.defId)}));if(S.jokerDeck)S.jokerDeck=S.jokerDeck.map(originalReplacement);if(!PLAYABLE_ORDER.includes(S.kingId)&&S.kingId!=='rainbow'){S.kingId='order';S.kingName=KING_BY_ID.order.name;S.color=KING_BY_ID.order.color;}S.expansionCredits=S.expansionCredits||0;S.chaos=S.chaos||0;S.councilChoices=S.councilChoices||[];S.diplomat=S.diplomat||null;S._placingExpansion=false;
    S._decreeEff=S._decreeEff||{};S._perkEff=gatherPerkEff();S.decrees=(S.decrees||[]).map(d=>DECREE_BY_ID[d.id]||d);S.wallBonus=S.wallBonus||0;S.wallScale=S.wallScale||1;
    if(S._decreeEff.regen){S._decreeEff.wallGrowth=(S._decreeEff.wallGrowth||0)+S._decreeEff.regen;delete S._decreeEff.regen;}if(S._decreeEff.shield){S._decreeEff.wallShield=(S._decreeEff.wallShield||0)+S._decreeEff.shield;delete S._decreeEff.shield;}
    if(!S.wave||S.wave.spawn.some(x=>x.defId&&!ORIGINAL_CARD_IDS.has(x.defId)))refreshWave(S);
    // rebuild perk/decree eff caches
    S._perkEff = gatherPerkEff();
    if (!S._decreeEff) S._decreeEff = {};
    if (S.awaitingBattle) setScreen("playing"); else setScreen("playing");
  }

  /* ---------- PLAYING (placement) ---------- */
  function renderPlaying() {
    app().innerHTML = "";
    const root = ce("div", "screen"); root.id = "game";if(root.style.setProperty&&S)root.style.setProperty("--realm",S.color);
    // HUD
    const hud = ce("div"); hud.id = "hud";
    root.appendChild(hud);
    const timeline=ce("div","timeline");timeline.id="timeline";root.appendChild(timeline);
    // main
    const main = ce("div", ""); main.id = "main"; main.className = "main";
    const bw = ce("div"); bw.id = "boardWrap";
    canvas = ce("canvas"); canvas.id = "board"; bw.appendChild(canvas);
    main.appendChild(bw);
    // side
    const side = ce("div"); side.id = "side";
    const tabs = ce("div", "tabs");
    const tInfo = ce("div", "tab active", "Info"); const tDip = ce("div", "tab", "Diplomacy"); const tLog = ce("div", "tab", "Log");
    tabs.appendChild(tInfo); tabs.appendChild(tDip); tabs.appendChild(tLog);
    const sideBody = ce("div"); sideBody.id = "sideBody";
    side.appendChild(tabs); side.appendChild(sideBody);
    tInfo.onclick = () => { tInfo.classList.add("active"); tDip.classList.remove("active"); tLog.classList.remove("active"); renderSide(); };
    tDip.onclick = () => { tDip.classList.add("active"); tInfo.classList.remove("active"); tLog.classList.remove("active"); renderSide(); };
    tLog.onclick = () => { tLog.classList.add("active"); tInfo.classList.remove("active"); tDip.classList.remove("active"); renderSide(); };
    main.appendChild(side);
    root.appendChild(main);
    // footer
    const footer = ce("div"); footer.id = "footer";
    const controls = ce("div", "controls");
    const rerollBtn = ce("button", "btn sm", "🎲 Reroll"); rerollBtn.id = "rerollBtn"; rerollBtn.onclick = () => reroll(S);
    const shopBtn = ce("button", "btn sm", "🛒 Merchant"); shopBtn.id="shopBtn";shopBtn.disabled=!isShopYear(S); shopBtn.title="Merchant visits years 10, 25, 31"; shopBtn.onclick = () => { if(isShopYear(S)) setScreen("shop"); };
    const expandBtn = ce("button", "btn sm", "🏰 Free Plot"+(S.expansionCredits?" ("+S.expansionCredits+")":"")); expandBtn.id = "expandBtn"; expandBtn.disabled=!S.expansionCredits;expandBtn.onclick = () => tryExpand(S);
    const councilBtn=ce("button","btn sm gold","👑 Council");councilBtn.disabled=!(S.councilChoices&&S.councilChoices.length);councilBtn.onclick=()=>openCouncil(S);
    const diplomatBtn=ce("button","btn sm gold","🕊 Diplomat");diplomatBtn.disabled=!S.diplomat;diplomatBtn.onclick=()=>openDiplomat(S);
    const battleBtn = ce("button", "btn primary", "⚔ Start Battle"); battleBtn.id = "battleBtn"; battleBtn.onclick = () => launchBattleWithBuffs(S);
    const menuBtn = ce("button", "btn ghost sm", "☰"); menuBtn.onclick = () => openPause();
    controls.appendChild(battleBtn); controls.appendChild(rerollBtn); controls.appendChild(shopBtn); controls.appendChild(expandBtn); controls.appendChild(councilBtn); controls.appendChild(diplomatBtn); controls.appendChild(menuBtn);
    footer.appendChild(controls);
    const details = ce("div", "card-details"); details.id = "cardDetails"; footer.appendChild(details);
    const hand = ce("div", "hand"); hand.id = "hand"; footer.appendChild(hand);
    root.appendChild(footer);
    app().appendChild(root);
    // setup canvas
    resizeCanvas();
    bindBoardInput();
    renderHUD(); renderTimeline(); renderBoard(); renderHand(); renderSide();
    window.removeEventListener("resize", onResize);
    window.addEventListener("resize", onResize);
    if(typeof requestAnimationFrame==='function'){const screenCanvas=canvas;let last=0;const animate=t=>{if(curScreen!=='playing'||canvas!==screenCanvas)return;if(t-last>100){renderBoard();last=t;}requestAnimationFrame(animate);};requestAnimationFrame(animate);}
  }
  function onResize() { if (curScreen === "playing" || curScreen === "battle") { resizeCanvas(); renderBoard(); } }
  function resizeCanvas() {
    if (!canvas) return;
    const n = S ? S.gridSize : 3;
    canvas.width = (n + 7) * TILE; canvas.height = (n + 2) * TILE;
    ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false;
  }
  let placementPulse=null,dragVisual=null;
  function capturePlacementCard(){
    if(dragVisual){const v=dragVisual;dragVisual=null;return v;}
    const source=$('#hand .card.sel');if(!source||!source.getBoundingClientRect||!source.cloneNode)return null;
    const rect=source.getBoundingClientRect(),clone=source.cloneNode(true),a=source.querySelector('canvas'),b=clone.querySelector('canvas');
    if(a&&b){b.width=a.width;b.height=a.height;const g=b.getContext('2d');if(g)g.drawImage(a,0,0);}return {clone,rect};
  }
  function animatePlacement(visual,c,r,d){
    const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced){placementPulse=null;return;}
    placementPulse={c,r,start:performance.now(),color:d.color||'#d8c99b',label:S&&S.board[r]&&S.board[r][c]&&(S.board[r][c].level||1)>1?'LEVEL '+S.board[r][c].level+'!':'PLACED'};
    if(!visual||!canvas||!canvas.getBoundingClientRect)return;
    const box=canvas.getBoundingClientRect(),p=projectPoint(tileCenter(c),tileCenter(r)),x=box.left+p.x/canvas.width*box.width,y=box.top+p.y/canvas.height*box.height,clone=visual.clone;
    clone.classList.add('flying-card');clone.style.left=visual.rect.left+'px';clone.style.top=visual.rect.top+'px';clone.style.width=visual.rect.width+'px';clone.style.height=visual.rect.height+'px';document.body.appendChild(clone);
    if(clone.animate){const dx=x-(visual.rect.left+visual.rect.width/2),dy=y-(visual.rect.top+visual.rect.height/2);const animation=clone.animate([{transform:'translate(0,0) scale(1) rotate(0deg)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale(.20) rotate(-7deg)',opacity:.1}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});animation.onfinish=()=>clone.remove();animation.oncancel=()=>clone.remove();}
    else setTimeout(()=>clone.remove(),520);
  }
  function drawPlacementPulse(){
    if(!placementPulse)return;const age=(performance.now()-placementPulse.start)/850;if(age>=1){placementPulse=null;return;}const x=tileCenter(placementPulse.c),y=tileCenter(placementPulse.r),p=projectPoint(x,y);
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1-age;ctx.strokeStyle=placementPulse.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,12+age*28,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff6cd';for(let i=0;i<8;i++){let a=i*Math.PI/4,dist=12+age*35;ctx.fillRect(p.x+Math.cos(a)*dist-2,p.y+Math.sin(a)*dist-2,4,4);}ctx.font='bold 15px monospace';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#151b19';ctx.strokeText(placementPulse.label,p.x,p.y-36-age*12);ctx.fillStyle='#fff0ac';ctx.fillText(placementPulse.label,p.x,p.y-36-age*12);ctx.restore();
  }
  function bindBoardInput() {
    canvas.onclick=(e)=>{
      const rect=canvas.getBoundingClientRect();const sx=canvas.width/rect.width,sy=canvas.height/rect.height;
      const point=screenToWorld((e.clientX-rect.left)*sx,(e.clientY-rect.top)*sy),x=point.x,y=point.y;
      if(x>=S.gridSize*TILE && S.wave){let best=Infinity,found=-1;S.wave.spawn.forEach((sp,i)=>{const pos=enemyPosition(S,i),d=dist(x,y,pos.x,pos.y);if(d<best){best=d;found=i;}});if(best<TILE*.6){selectedEnemy=found;selectedPlot=null;selCard=null;S._migrationSource=null;renderHand();renderBoard();}return;}
      const c=Math.floor(x/TILE),r=Math.floor(y/TILE);if(c<0||r<0||c>=S.gridSize||r>=S.gridSize)return;
      if(inspectingEvent){selCard=null;selectedPlot={c,r};selectedEnemy=null;renderHand();renderBoard();return;}
      if(S._placingExpansion){if(!unlockPlot(S,c,r))toast('Choose a glowing plot beside your kingdom.');return;}
      if(selCard && S.hand.length>handLimit(S)){
        if(!S.unlocked[plotKey(c,r)]){toast('This plot is locked.');return;}
        const d=defOf(selCard);
        if(d.type==='spell'&&d.target==='plot'){const result=castTargetSpell(S,selCard,c,r);if(result!=='done'){renderHand();renderBoard();return;}}
        else if(d.type==='spell')castSpell(S,selCard);else {const visual=capturePlacementCard();if(!placeCard(S,selCard,c,r)){renderBoard();return;}animatePlacement(visual,c,r,d);}
        selCard=null;S._migrationSource=null;selectedPlot={c,r};selectedEnemy=null;renderHand();renderBoard();renderSide();renderHUD();return;
      }
      selCard=null;selectedPlot={c,r};selectedEnemy=null;renderHand();renderBoard();
    };
  }

  function eventToken(id){const special={dc_artillery:'⚔',dc_feast:'♥',dc_strength:'⚔',dc_loan:'◆',dc_explore:'▦',dc_logistics:'↻',dc_overwork:'⚒',dc_supplies:'▣',dc_ironfist:'✊',dc_rebirth:'♥',dc_gunpowder:'✹',dc_weakspot:'◎',dc_wishing:'◒',dc_venom:'☠',dc_refraction:'◈',dc_payroll:'◆',dc_gambling:'⚄',dc_warhorns:'♬'};const glyph=special[id]||{Council:'♛',Prophecy:'✦',Blessing:'✧',Merchant:'◈','Free plot':'▦',War:'⚔',Peace:'☮',Battle:'◆',d_atk:'⚔',d_hp:'♥',d_gold:'◈',d_heal:'▦',d_draw:'✦',d_treb:'●',d_enemy:'✣',d_shield:'⬟'}[id]||'✧';return '<span class="event-token" aria-hidden="true">'+glyph+'</span>';}
  function renderTimeline() {
    const el=$("#timeline");if(!el||!S)return; el.innerHTML="<span class='timeline-title'>ROYAL CALENDAR</span>";
    for(let y=S.year;y<=Math.min(S.year+12,S.maxYear);y++){
      const event=eventAt(y);if(event==='Battle'&&y!==S.year)continue;
      const label=y===S.year?'Now: '+event:'Y'+y+' '+event;
      const item=ce('span','timeline-event'+(y===S.year?' current':''),eventToken(event)+'<span>'+label+'</span>');item.title=event==='Free plot'?'Choose an adjacent locked plot for free':event==='Prophecy'?'A future bonus is marked on a plot':event==='Blessing'?'The foretold plot receives its bonus':event==='Merchant'?'Cards are available at the merchant this year':event==='Council'?'Choose a permanent decree':event;
      el.appendChild(item);
    }
  }
  function chooseCouncil(s,id){if(!s.councilChoices || !s.councilChoices.includes(id))return false;const d=DECREE_BY_ID[id], oldEnemyHp=s._decreeEff.enemyHp||0;s.decrees.push(d);applyDecreeEff(s,d);immediateDecree(s,d);if(d.eff.enemyHp && s.wave){const ratio=(1+(s._decreeEff.enemyHp||0))/(1+oldEnemyHp);s.wave.spawn.forEach(e=>e.hp*=ratio);}s.councilPicks=Math.max(0,(s.councilPicks||1)-1);s.councilChoices=s.councilPicks?shuffle(decreePool(s)).slice(0,3).map(x=>x.id):[];return true;}
  function chooseDiplomat(s,k){
    if(!s.diplomat || !s.diplomat.choices.includes(k))return false;
    const war=s.diplomat.type==='War';s.diplomacy[k]=war?'war':'peace';
    if(war && !s.warring.includes(k))s.warring.push(k);if(!war)s.warring=s.warring.filter(x=>x!==k);
    s.diplomat=null;
    if(!s.warring.includes(s.nextAttacker)){s.nextAttacker=s.warring.length?pick(s.warring):s.kingId;refreshWave(s);}
    logMsg(s,(war?'Declared war on ':'Made peace with ')+KING_BY_ID[k].name,'g');return true;
  }
  function openTowerNotice(s){
    const bg=ce('div','modal-bg event-backdrop tower-backdrop'),m=ce('div','modal event-modal tower-notice');
    const art=ce('div','tower-rise');art.innerHTML='<img src="assets/expansion-tower.png" alt="Pixel art expansion tower">';m.appendChild(art);
    const text=ce('div','tower-caption');text.appendChild(ce('h2',null,'THE EXPANSION TOWER'));text.appendChild(ce('p',null,'A free plot is ready. Choose an adjacent locked plot to expand your kingdom.'));
    const choose=ce('button','btn primary','CHOOSE A PLOT');choose.onclick=()=>{removeEventOverlay(bg);s._placingExpansion=true;selCard=null;renderHand();renderBoard();};text.appendChild(choose);m.appendChild(text);bg.appendChild(m);attachEventEye(bg);document.body.appendChild(bg);
  }
  function openYearNotice(title,text){const bg=ce('div','modal-bg event-backdrop'),m=ce('div','modal event-modal yearly-modal');m.appendChild(ce('h2',null,title));m.appendChild(ce('div','yearly-symbol','✦'));m.appendChild(ce('p',null,text));const done=ce('button','btn primary','CONTINUE');done.onclick=()=>removeEventOverlay(bg);m.appendChild(done);bg.appendChild(m);attachEventEye(bg);document.body.appendChild(bg);}
  function openDiplomat(s){
    if(!s.diplomat)return;const bg=ce('div','modal-bg event-backdrop'),m=ce('div','modal event-modal diplomat-modal');m.appendChild(ce('h2',null,'Diplomat · '+s.diplomat.type));
    m.appendChild(ce('p','muted',s.diplomat.type==='War'?'Choose a new rival to face.':'Choose a rival to make peace with.'));
    const options=ce('div','diplomat-options');s.diplomat.choices.forEach(k=>{const king=KING_BY_ID[k],b=ce('button','choice diplomat-choice');b.innerHTML='<span class="diplomat-portrait" style="background-image:url(assets/king-'+k+'.png);border-color:'+king.color+'"></span><b>'+king.name+'</b><small>'+STYLE[k]+'</small>';b.onclick=()=>{chooseDiplomat(s,k);bg.remove();renderPlaying();saveRun(s);};options.appendChild(b);});m.appendChild(options);bg.appendChild(m);attachEventEye(bg);document.body.appendChild(bg);
  }
  function openCouncil(s){
    if(!s.councilChoices||!s.councilChoices.length)return;
    const bg=ce('div','modal-bg event-backdrop'),m=ce('div','modal event-modal council-modal');m.appendChild(ce('h2',null,'CHOOSE A ROYAL DECREE:'));m.appendChild(ce('p','muted','Choose one permanent decree.'));const options=ce('div','decree-options');
    s.councilChoices.forEach(id=>{const d=DECREE_BY_ID[id];const b=ce('button','choice decree-choice',eventToken(d.id)+'<span><b>'+d.name+'</b><br>'+d.desc+'</span>');b.onclick=()=>{chooseCouncil(s,d.id);bg.remove();renderPlaying();if(s.councilChoices.length)openCouncil(s);saveRun(s);};options.appendChild(b);});m.appendChild(options);const rr=ce('button','btn council-reroll','REROLL · 10 ⛁');rr.onclick=()=>{if(s.gold<10){toast('Need 10 gold.');return;}s.gold-=10;s.councilChoices=shuffle(decreePool(s)).slice(0,3).map(d=>d.id);bg.remove();openCouncil(s);renderHUD();saveRun(s);};m.appendChild(rr);
    bg.appendChild(m);attachEventEye(bg);document.body.appendChild(bg);
  }
  function renderHUD() {
    const hud = $("#hud"); if (!hud || !S) return;
    hud.innerHTML = "";
    const k = KING_BY_ID[S.kingId];
    const mk = (label, val, cls) => { const e = ce("div", "stat"); e.innerHTML = label + " <b class='" + (cls || "") + "'>" + val + "</b>"; return e; };
    hud.appendChild(mk("Year", S.year + (S.maxYear < 9000 ? "/" + S.maxYear : "")));
    hud.appendChild(mk("Next attacker", (S.wave&&S.wave.rainbow?'Rainbow Army':(KING_BY_ID[S.nextAttacker] || KING_BY_ID[S.kingId]).name)));
    hud.appendChild(mk("Lives", "♥ "+ (S.lives == null ? 3 : S.lives)));
    hud.appendChild(mk("Gold", "⛁ " + Math.round(S.gold)));
    hud.appendChild(mk("Base", "Defend"));
    hud.appendChild(mk("Mode", S.isJoker?"Joker":S.mode === "pvp" ? "Rivals" : (S.maxYear < 9000 ? "Camp" : "Endless")));
    hud.appendChild(mk("Diff", DIFF[S.difficulty].name));
    const sp = ce("div", "hud-spacer"); hud.appendChild(sp);
    hud.appendChild(mk("Kings", "⚔ " + S.stats.kingsDefeated));
    hud.appendChild(mk("Slain", "💀 " + S.stats.enemiesKilled));
    // trebuchet indicator
    if (S.trebMax - S.trebUsed > 0) hud.appendChild(mk("Treb", "🪨 " + (S.trebMax - S.trebUsed)));
  }

  let terrainCache=null,terrainArt=null;
  if(typeof Image!=='undefined'){terrainArt=new Image();terrainArt.onload=()=>{terrainCache=null;if(curScreen==='playing'&&S)renderBoard();else if(curScreen==='battle'&&battle)drawBattle();};terrainArt.src='assets/battlefield-new.png';}
  function paintTerrain(ctx,w,h) {
    const palettes={order:['#79756a','#8a8576','#615f56'],arcane:['#6f7180','#828393','#595b69'],greed:['#857c61','#958a6b','#70654f'],blood:['#765c59','#896c65','#5d4949'],nature:['#67765f','#7d896c','#535f50'],nomads:['#9b866a','#af9a79','#7c6f59'],stone:['#858481','#96938d','#656664'],progress:['#80786d','#969080','#665f56'],time:['#797686','#89879a','#605d70']};
    const colors=palettes[S.kingId]||palettes.order;
    if(terrainArt&&terrainArt.complete&&terrainArt.naturalWidth){const scale=Math.max(w/terrainArt.naturalWidth,h/terrainArt.naturalHeight),iw=terrainArt.naturalWidth*scale,ih=terrainArt.naturalHeight*scale;ctx.drawImage(terrainArt,(w-iw)/2,(h-ih)/2,iw,ih);const tint={blood:'rgba(95,20,20,.28)',nature:'rgba(20,75,34,.18)',nomads:'rgba(127,78,26,.22)',arcane:'rgba(51,40,105,.2)',time:'rgba(65,38,100,.18)',stone:'rgba(40,50,52,.12)',greed:'rgba(110,80,13,.16)',progress:'rgba(116,66,26,.14)'};if(tint[S.kingId]){ctx.fillStyle=tint[S.kingId];ctx.fillRect(0,0,w,h);}return;}
    ctx.fillStyle=colors[0];ctx.fillRect(0,0,w,h);
    // Fine stone flecks and cracks instead of large checkerboard grass.
    for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=8){const n=(x*19+y*47+(x*y)%97)%137;if(n%7===0){ctx.fillStyle=colors[1];ctx.fillRect(x+(n%4),y+2,2+(n%3),2);}if(n%19===0){ctx.fillStyle=colors[2];ctx.fillRect(x+2,y+4,5,1);}}
    const cy=(1+S.gridSize/2)*TILE;ctx.fillStyle='rgba(57,49,43,.12)';ctx.fillRect((S.gridSize+.5)*TILE,cy-TILE*.62,4.5*TILE,TILE*1.24);
    // Scattered layered stones and scrub frame the board without obstructing combat.
    for(let i=0;i<42;i++){const x=(i*173+71)%w,y=(i*113+37)%h;if(x>.4*TILE&&x<(S.gridSize+1)*TILE&&y>.8*TILE&&y<(S.gridSize+1.2)*TILE)continue;const q=5+(i%4)*3;ctx.fillStyle='rgba(28,28,28,.30)';ctx.fillRect(x,y+q*.5,q*1.5,q*.55);ctx.fillStyle=colors[2];ctx.fillRect(x,y,q*1.35,q*.55);ctx.fillStyle=colors[1];ctx.fillRect(x+2,y-2,q,3);}
    ctx.fillStyle='rgba(32,29,28,.8)';ctx.font='bold 12px monospace';ctx.fillText('YOUR KINGDOM',TILE,24);ctx.fillText('ENEMY ARMY',w-140,24);
  }

  function drawTerrain(){
    const key=[canvas.width,canvas.height,S.kingId,S.gridSize].join(':');
    if(!terrainCache||terrainCache.key!==key){const image=document.createElement('canvas');image.width=canvas.width;image.height=canvas.height;const g=image.getContext('2d');paintTerrain(g,image.width,image.height);terrainCache={key,image};}
    ctx.drawImage(terrainCache.image,0,0);
  }

  function renderBoard() {
    if (!ctx || !S) return;
    const n = S.gridSize;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawTerrain(); beginWorld();
    tileRects = [];const previewActors=[];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const x = c * TILE, y = r * TILE;
      const isCap = (c === S.capital.c && r === S.capital.r);
      // tile bg
      const even = (r + c) % 2 === 0;
      const unlocked=!!S.unlocked[plotKey(c,r)];
      ctx.fillStyle = unlocked ? (even ? "rgba(223,201,169,.13)" : "rgba(39,27,24,.08)") : "rgba(26,22,21,.20)";
      ctx.fillRect(x, y, TILE, TILE);
      if(!unlocked){ctx.fillStyle='rgba(220,225,193,.35)';ctx.font='bold 13px monospace';ctx.fillText('LOCKED',x+13,y+TILE/2);if(S._placingExpansion&&canUnlock(S,c,r)){ctx.fillStyle='rgba(244,206,83,.35)';ctx.fillRect(x,y,TILE,TILE);} }
      ctx.strokeStyle = "rgba(226,205,176,.40)"; ctx.lineWidth = 1; ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
      if (isCap) { ctx.fillStyle = "rgba(243,201,105,.12)"; ctx.fillRect(x, y, TILE, TILE); }
      tileRects.push({ c, r, x, y });
      const inst = S.board[r][c];
      if(S.prophecy && S.prophecy.c===c && S.prophecy.r===r){ctx.strokeStyle=S.prophecy.active?"#ffdf76":"#95dbf1";ctx.lineWidth=4;ctx.strokeRect(x+5,y+5,TILE-10,TILE-10);ctx.fillStyle="#f7eab1";ctx.font="bold 12px monospace";ctx.fillText(S.prophecy.active?"★ +25%":"★ Y16",x+5,y+15);}
      if(S._migrationSource && S._migrationSource.c===c && S._migrationSource.r===r){ctx.strokeStyle='#86ecff';ctx.lineWidth=5;ctx.strokeRect(x+4,y+4,TILE-8,TILE-8);}
      if(selectedPlot && selectedPlot.c===c && selectedPlot.r===r){ctx.strokeStyle="#fff4bf";ctx.lineWidth=4;ctx.strokeRect(x+3,y+3,TILE-6,TILE-6);}
      if(isCap){previewActors.push({x:x+TILE/2,y:y+TILE/2,sz:TILE*.82,role:'capital',tint:S.color,variant:S.kingId});}
      else if(inst){const d=defOf(inst);
        if(d.type==='unit'){const count=squadCount(S,inst),size=TILE*(count>12?.28:count>6?.34:.43);
          for(let i=0;i<count;i++){const pos=squadPosition(c,r,i,count);previewActors.push({x:pos.x,y:pos.y,sz:size,role:d.role||'melee',tint:d.color,variant:d.king,asset:d.id,phase:i*.83});}
          // Badge always states the exact number, even at densely packed levels.
          previewActors.push({x:x+TILE*.5,y:y+TILE*.92,badge:String(count),depth:9999});
        }else previewActors.push({x:x+TILE/2,y:y+TILE/2,sz:TILE*.72,role:d.role||'building',tint:d.color,variant:d.king,asset:d.id,level:inst.level||1});
      }
    }
    // highlight valid placement for selected card
    if (selCard) {
      const d = defOf(selCard);
      const valid = d.type !== "spell";
      tileRects.forEach(t => {
        const occupied = S.board[t.r][t.c];
        const isCap = (t.c === S.capital.c && t.r === S.capital.r);
        if (!S.unlocked[plotKey(t.c,t.r)] || (isCap&&!(d.target==='plot'&&d.spell.kind==='patronage'))) return;
        if(d.target==='plot'){
          const kind=d.spell.kind,from=S._migrationSource;
          const accepts=kind==='patronage'?isCap:from ? (!occupied&&Math.max(Math.abs(t.c-from.c),Math.abs(t.r-from.r))===1) : (occupied&&(!['coat','procreate','static','echo','chaos_procreate'].includes(kind)||defOf(occupied).type==='unit'));
          if(accepts){ctx.fillStyle='rgba(117,210,237,.25)';ctx.fillRect(t.x,t.y,TILE,TILE);ctx.strokeStyle='#82cae3';ctx.lineWidth=2;ctx.strokeRect(t.x+4,t.y+4,TILE-8,TILE-8);}
        }
        if (valid && !occupied) { ctx.fillStyle = "rgba(111,207,123,.18)"; ctx.fillRect(t.x, t.y, TILE, TILE); }
        else if (valid && occupied) {ctx.fillStyle=occupied.defId===selCard.defId&&(occupied.level||1)<3?'rgba(243,201,105,.25)':'rgba(200,65,62,.20)';ctx.fillRect(t.x,t.y,TILE,TILE);}
      });
    }
    drawWalls(buildWalls(S));
    // Temporary pre-battle summons are also laid out before the fight.
    for(let i=0;i<(S.pendingSummon||0);i++){const pos=summonPosition(S,i),d=CARD[S.pendingSummonRole==='melee'?'s_spore':'s_spider'];previewActors.push({x:pos.x,y:pos.y,sz:TILE*.43,role:d.role,tint:d.color,variant:d.king,asset:d.id,phase:i*.83});}
    // Both armies use exactly the coordinates and counts used by startBattle.
    if(S.wave)S.wave.spawn.forEach((sp,i)=>{const pos=enemyPosition(S,i);previewActors.push({x:pos.x,y:pos.y,sz:TILE*(sp.boss?.65:.43),role:sp.role,tint:sp.tint,enemy:true,variant:S.wave.attackerId,asset:sp.defId,phase:i*.77,chosen:selectedEnemy===i});});
    previewActors.sort((a,b)=>(a.depth||ISO_B*a.x+ISO_D*a.y)-(b.depth||ISO_B*b.x+ISO_D*b.y));
    const now=(typeof performance!=='undefined'?performance.now():0)/1000;
    previewActors.forEach(a=>{if(a.badge){drawWorldLabel(a.x,a.y,a.badge,'#e5f6ff');return;}
      if(a.chosen){ctx.fillStyle='rgba(255,215,100,.40)';ctx.beginPath();ctx.arc(a.x,a.y,19,0,7);ctx.fill();}
      drawCreature(ctx,a.x,a.y,a.sz,a.role,a.tint,a.enemy,a.phase!=null?now*2.4+a.phase:0,a.variant,a.asset);if(a.level)drawBuildingLevel(a.x,a.y,a.level,a.tint);
    });
    endWorld();drawPlacementPulse();
  }
  function drawBuildingLevel(x,y,level,color){if(level<2)return;ctx.save();const m=ctx.getTransform&&ctx.getTransform();if(m&&Number.isFinite(m.a)){const xx=m.a*x+m.c*y+m.e,yy=m.b*x+m.d*y+m.f;ctx.setTransform(1,0,0,1,0,0);x=xx;y=yy;}ctx.fillStyle='#30413d';ctx.fillRect(x-22,y-15,5,15);ctx.fillRect(x+17,y-15,5,15);ctx.fillStyle=color;ctx.fillRect(x-23,y-17,7,4);ctx.fillRect(x+16,y-17,7,4);if(level>=3){ctx.fillStyle='#ead49a';ctx.fillRect(x-3,y-38,2,12);ctx.fillStyle=color;ctx.fillRect(x-1,y-38,10,6);}ctx.fillStyle='#222b28';ctx.fillRect(x-14,y-31,28,8);ctx.fillStyle=color;for(let i=0;i<Math.min(5,level);i++)ctx.fillRect(x-12+i*5,y-29,4,4);if(level>3){ctx.fillStyle='#fff4c0';ctx.font='bold 10px monospace';ctx.fillText('+'+(level-3),x+14,y-23);}ctx.restore();}
  function drawWorldLabel(x,y,text,color){
    ctx.save();if(projecting&&ctx.getTransform){const m=ctx.getTransform();if(m&&Number.isFinite(m.a)){const px=m.a*x+m.c*y+m.e,py=m.b*x+m.d*y+m.f;ctx.setTransform(1,0,0,1,0,0);x=px;y=py;}}
    ctx.font='bold 13px monospace';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#251b19';ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.restore();
  }
  function drawWalls(walls){
    const matrix=ctx.getTransform&&ctx.getTransform();
    if(matrix&&Number.isFinite(matrix.a)){
      ctx.save();ctx.setTransform(1,0,0,1,0,0);
      walls.forEach(w=>{if(w.dead)return;const x1=matrix.a*w.x1+matrix.c*w.y1+matrix.e,y1=matrix.b*w.x1+matrix.d*w.y1+matrix.f,x2=matrix.a*w.x2+matrix.c*w.y2+matrix.e,y2=matrix.b*w.x2+matrix.d*w.y2+matrix.f;
        ctx.fillStyle='#4b403c';ctx.strokeStyle='#211d1c';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x2,y2-12);ctx.lineTo(x1,y1-12);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.strokeStyle='#b6a995';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x1,y1-12);ctx.lineTo(x2,y2-12);ctx.stroke();
        const length=Math.hypot(x2-x1,y2-y1),parts=Math.max(1,Math.floor(length/10));ctx.strokeStyle='#71645a';ctx.lineWidth=1;
        for(let i=1;i<parts;i++){let t=i/parts,x=x1+(x2-x1)*t,y=y1+(y2-y1)*t;ctx.beginPath();ctx.moveTo(x,y-2);ctx.lineTo(x,y-9);ctx.stroke();}
        if(w.hp<w.maxHp){ctx.fillStyle='#171516';ctx.fillRect((x1+x2)/2-12,(y1+y2)/2-19,24,3);ctx.fillStyle=w.hp/w.maxHp>.4?'#d5be7d':'#d4614f';ctx.fillRect((x1+x2)/2-12,(y1+y2)/2-19,24*w.hp/w.maxHp,3);}
      });ctx.restore();return;
    }
    walls.forEach(w=>{if(w.dead)return;ctx.lineWidth=10;ctx.strokeStyle='#a89a86';ctx.beginPath();ctx.moveTo(w.x1,w.y1);ctx.lineTo(w.x2,w.y2);ctx.stroke();});
  }

  function drawMiniBar(ctx, x, y, w, frac, color) {
    ctx.save();if(projecting&&ctx.getTransform){const m=ctx.getTransform();if(m&&Number.isFinite(m.a)){const px=m.a*x+m.c*y+m.e,py=m.b*x+m.d*y+m.f;ctx.setTransform(1,0,0,1,0,0);x=px;y=py;w*=.65;}}
    ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(frac, 0, 1), 4);ctx.restore();
  }

  // A unified pixel-card renderer: faction frame, illustrated scene and readable details.
  function drawCardArtwork(cx,d){
    const w=cx.canvas.width,h=cx.canvas.height, color=d.color||'#8d968f';let hash=0;for(const ch of d.id)hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;
    cx.imageSmoothingEnabled=false;cx.fillStyle=shade(color,-65);cx.fillRect(0,0,w,h);cx.fillStyle=shade(color,-34);cx.fillRect(0,h*.31,w,h*.34);cx.fillStyle=shade(color,9);cx.fillRect(0,h*.62,w,h*.38);
    // Tiny deterministic backdrop silhouettes differ per card without external art.
    cx.fillStyle=shade(color,-48);for(let x=0;x<w;x+=10){const y=h*.64-((hash>>(x%24))&7);cx.fillRect(x,y,6,h-y);}cx.fillStyle=shade(color,35);for(let i=0;i<8;i++){const x=(hash*(i+3)+i*17)%w,y=(hash>>>((i*3)%24))%Math.max(1,Math.floor(h*.5));cx.fillRect(x,y,2,2);}
    const role=d.role||'melee';
    if(d.type==='spell')drawSpellArtwork(cx,d,w,h);
    else {
      drawCreature(cx,w*.53,h*.56,h*.90,role,d.color,false,0,d.king,d.id);
      // Illustrated equipment differentiates the troops and buildings on their cards.
      if(d.type==='unit'&&role==='tank'){cx.fillStyle='#192f32';cx.fillRect(w*.65,h*.43,w*.19,h*.37);cx.fillStyle=shade(color,46);cx.fillRect(w*.67,h*.45,w*.15,h*.29);cx.fillStyle=shade(color,90);cx.fillRect(w*.73,h*.48,w*.03,h*.20);cx.fillRect(w*.70,h*.54,w*.09,h*.035);}
      else if(d.type==='unit'&&role==='ranged'){cx.strokeStyle=shade(color,75);cx.lineWidth=2;cx.beginPath();cx.moveTo(w*.72,h*.22);cx.lineTo(w*.85,h*.58);cx.lineTo(w*.72,h*.76);cx.stroke();cx.strokeStyle='#e3e3c8';cx.beginPath();cx.moveTo(w*.68,h*.48);cx.lineTo(w*.91,h*.48);cx.stroke();}
      else if(d.type==='unit'&&role==='caster'){cx.fillStyle=shade(color,80);cx.fillRect(w*.75,h*.22,4,h*.34);cx.fillRect(w*.71,h*.25,12,3);cx.fillRect(w*.75,h*.19,4,10);}
      if(d.type==='building'&&d.ability==='wallmaker'){cx.fillStyle='#253039';cx.fillRect(w*.15,h*.65,w*.68,h*.15);cx.fillStyle=shade(color,40);for(let i=0;i<6;i++)cx.fillRect(w*.15+i*w*.11,h*.60,w*.08,h*.08);}
    }
    // A small icon flags the card's mechanical identity in addition to its illustration.
    const kind=d.type==='spell'?(d.spell&&d.spell.kind||'spell'):(d.ability||d.annual||d.role||d.type);const marks={coat:'✚',upgrade:'✦',static:'ϟ',nuke:'✷',sacrifice:'✝',mortgage:'◈',procreate:'✿',migration:'➜',echo:'◷',overhaul:'⚙',wallmaker:'▥',farm:'✿',smith:'⚒',ranged:'➶',tank:'◆',caster:'✦',tower:'⌂'};
    cx.fillStyle='rgba(11,18,20,.7)';cx.fillRect(4,4,19,19);cx.fillStyle=shade(color,85);cx.font='bold 15px monospace';cx.textAlign='center';cx.fillText(marks[kind]||'✧',13,19);
  }
  function drawSpellArtwork(cx,d,w,h){
    const raw=d.spell&&d.spell.kind||'spell',kind=raw.startsWith('chaos_')?({wildcard:'upgrade',swords:'sacrifice',shields:'coat',invest:'invest',earthworks:'overhaul',oblation:'procreate',rewind:'echo',regression:'echo',offering:'mortgage',clone:'upgrade'}[raw.slice(6)]||raw.slice(6)):raw,c=d.color||'#888',shadow=shade(c,-75),light=shade(c,90),mid=shade(c,28);
    const P=(x,y,ww,hh,col)=>{cx.fillStyle=col;cx.fillRect(x*w/120,y*h/90,ww*w/120,hh*h/90)};
    // Pixel-starburst and focal illustration are composed specifically for each effect family.
    P(35,10,52,6,shadow);P(29,16,64,56,shadow);P(35,72,52,6,shadow);P(39,17,44,53,mid);P(45,23,32,41,shade(c,-23));
    if(kind==='coat'||kind==='wall'){
      P(46,26,30,5,light);P(42,31,38,22,light);P(47,53,28,7,light);P(52,60,18,5,light);P(57,65,8,5,light);P(50,33,22,18,shadow);P(59,31,4,24,mid);P(52,40,18,4,mid);
    }else if(kind==='static'||kind==='nuke'){
      P(59,19,12,8,light);P(53,26,13,10,light);P(47,35,14,9,light);P(57,41,14,8,light);P(51,49,13,9,light);P(46,57,11,10,light);P(40,65,10,6,light);
    }else if(kind==='sacrifice'||kind==='overhaul'||kind==='mortgage'){
      P(58,21,6,41,light);P(53,55,16,5,light);P(57,60,8,10,light);P(54,18,14,5,mid);P(44,29,28,3,shadow);P(42,30,4,19,shadow);P(72,30,4,19,shadow);
    }else if(kind==='migration'){
      P(39,31,40,7,light);P(70,23,8,23,light);P(77,29,7,12,light);P(42,51,37,7,mid);P(37,45,8,19,mid);P(31,48,7,12,mid);
    }else if(kind==='gold'||kind==='invest'){
      P(43,47,36,16,shadow);P(45,43,30,15,light);P(48,38,24,13,mid);P(51,29,18,12,light);P(56,24,8,8,shadow);P(57,28,6,24,shadow);
    }else if(kind==='procreate'||kind==='summon'){
      P(57,32,7,32,light);P(43,45,34,7,light);P(49,25,23,7,mid);P(42,31,9,9,mid);P(72,31,9,9,mid);P(37,61,12,7,shadow);P(72,61,12,7,shadow);
    }else if(kind==='enemySpd'||kind==='echo'){
      P(45,24,31,5,light);P(49,29,23,8,mid);P(54,37,13,9,light);P(57,45,7,8,mid);P(52,53,17,7,light);P(48,60,25,6,mid);P(44,66,33,4,light);
    }else {
      P(56,22,10,42,light);P(40,38,42,9,light);P(48,29,26,27,mid);P(54,35,14,14,light);P(36,20,5,5,light);P(80,62,5,5,light);
    }
  }
  function buildArtCard(d,opts={}){
    const el=ce('div','card illustrated-card'+(d.king==='rainbow'?' rainbow-card':'')+(opts.selected?' sel':'')+(opts.large?' card-large':''));el.tabIndex=0;if(el.style.setProperty)el.style.setProperty('--faction',d.color);
    el.appendChild(ce('div','crar',d.rarity==='legendary'?'★':d.rarity==='rare'?'◆':'•'));
    el.appendChild(ce('div','ctype ct-'+(d.type==='unit'?'unit':d.type==='building'?'build':'spell'),opts.starter?'STARTER':d.type.toUpperCase()));el.appendChild(ce('div','cname',d.name));
    const art=ce('div','cart'),cv=ce('canvas');cv.width=120;cv.height=90;art.appendChild(cv);el.appendChild(art);drawCardArtwork(cv.getContext('2d'),d);
    const text=opts.full?d.desc:(d.type==='unit'?'♥ '+(d.hp||0)+'  ⚔ '+(d.atk||0):d.type==='building'?(d.atk?'⚔ '+d.atk+'  ↔ '+d.range:'Indestructible'):d.desc);
    el.appendChild(ce('div','cstat',text));return el;
  }
  function renderHand() {
    const hand = $("#hand"); if (!hand || !S) return;
    hand.innerHTML = "";
    if (S.hand.length === 0) { const e = ce("div", "muted", "No cards in hand."); e.style.padding = "20px"; hand.appendChild(e); }
    S.hand.forEach(card => {
      const d = defOf(card);
      const el = ce("div", "card illustrated-card" + (d.king==="rainbow" ? " rainbow-card" : "") + (selCard === card ? " sel" : ""));
      if(el.style.setProperty)el.style.setProperty("--faction",d.color);
      el.appendChild(ce("div", "crar", d.rarity === "legendary" ? "★" : d.rarity === "rare" ? "◆" : "•"));
      const ct = ce("div", "ctype ct-" + (d.type === "unit" ? "unit" : d.type === "building" ? "build" : "spell"), d.type.toUpperCase());
      el.appendChild(ct);
      el.appendChild(ce("div", "cname", d.name + (card.level > 1 ? " L" + card.level : "")));
      const art = ce("div", "cart"); const cv = ce("canvas"); cv.width = 120; cv.height = 90; art.appendChild(cv); el.appendChild(art);
      const stat = ce("div", "cstat");
      if (d.type === "unit") stat.innerHTML = "♟"+squadCount(S,card)+" · ❤" + (d.hp || 0) + " · ⚔" + (d.atk || 0);
      else if(d.type==='building'&&d.atk)stat.innerHTML="⚔"+d.atk+" ↔"+d.range;
      else if (d.type === "building") stat.innerHTML = (d.income ? "⛁" + d.income + "/y " : "") + (d.buff ? "+buff" : (d.ability==='wallmaker'?"Perimeter walls":d.wallGrowth?"Wall +"+d.wallGrowth+"/y":"support"));
      else stat.innerHTML = d.desc.slice(0, 38);
      el.appendChild(stat);
      el.addEventListener('pointerdown',e=>{
        if(inspectingEvent||e.button!==0||!canvas||S.hand.length<=handLimit(S))return;
        const startX=e.clientX,startY=e.clientY,rect=el.getBoundingClientRect(),clone=el.cloneNode(true),a=el.querySelector('canvas'),b=clone.querySelector('canvas');
        if(a&&b){b.width=a.width;b.height=a.height;const g=b.getContext('2d');if(g)g.drawImage(a,0,0);}let dragging=false;
        const move=ev=>{if(!dragging&&Math.hypot(ev.clientX-startX,ev.clientY-startY)>8){dragging=true;selectedPlot=null;selectedEnemy=null;S._placingExpansion=false;S._migrationSource=null;selCard=card;const selectedCards=document.querySelectorAll('#hand .card');selectedCards.forEach(x=>x.classList.remove('sel'));el.classList.add('sel');renderBoard();clone.classList.add('dragging-card');clone.style.width=rect.width+'px';clone.style.height=rect.height+'px';document.body.appendChild(clone);}if(dragging){ev.preventDefault();clone.style.left=(ev.clientX-rect.width/2)+'px';clone.style.top=(ev.clientY-rect.height*.7)+'px';}};
        const up=ev=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',cancel);if(!dragging)return;const drop=clone.getBoundingClientRect();clone.remove();const box=canvas.getBoundingClientRect();if(ev.clientX>=box.left&&ev.clientX<=box.right&&ev.clientY>=box.top&&ev.clientY<=box.bottom){dragVisual={clone,rect:drop};canvas.onclick({clientX:ev.clientX,clientY:ev.clientY});dragVisual=null;}if(selCard===card&&S.hand.includes(card))renderHand();};
        const cancel=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',cancel);clone.remove();};window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',up);window.addEventListener('pointercancel',cancel);
      });
      el.onclick = () => {
        sfx("click");
        selectedPlot=null;selectedEnemy=null;if(!inspectingEvent){S._placingExpansion=false;S._migrationSource=null;}selCard = (selCard === card ? null : card); renderHand(); renderBoard();
      };
      hand.appendChild(el);
      const cx = cv.getContext("2d"); cx.imageSmoothingEnabled = false;
      drawCardArtwork(cx,d);
    });
    renderCardDetails();
    // hand count hint
    const hint = $("#battleBtn");
    if (hint) hint.textContent = S.hand.length > handLimit(S) ? ("⚔ Play " + (S.hand.length-handLimit(S)) + " card" + (S.hand.length-handLimit(S) === 1 ? "" : "s") + " first") : "⚔ Start Battle";
  }
  function renderCardDetails() {
    const box=$("#cardDetails"); if(!box || !S) return; box.innerHTML="";
    if(!selCard && selectedEnemy!=null && S.wave && S.wave.spawn[selectedEnemy]) {
      const e=S.wave.spawn[selectedEnemy],ed=CARD[e.defId];box.innerHTML="<div class='detail-copy'><b>Enemy: "+e.name+"</b> · "+KING_BY_ID[S.wave.attackerId].name+" · "+e.role+"<br>Health "+Math.round(e.hp)+" · Attack "+Math.round(e.atk*10)/10+" · Movement "+Math.round(e.spd*(S.wave.attackerId==='nomads'?1.5:1)*100)/100+" tiles/sec<br>"+STYLE[S.wave.attackerId]+(ed?"<br>"+ed.desc:"")+"</div>";return;
    }
    if(!selCard && selectedPlot){
      const {c,r}=selectedPlot,inst=S.board[r] && S.board[r][c];
      if(c===S.capital.c&&r===S.capital.r){const k=KING_BY_ID[S.kingId];let attack=k.capital.atk*(1+(S._perkEff.unitAtk||0))*(1+(S._decreeEff.unitAtk||0));let blessing=1;S.blessings.forEach(b=>{if(b.kind==='atkBuff')blessing+=b.value;});attack*=blessing;box.innerHTML="<div class='detail-copy'><b>"+k.capital.name+" · Capital</b><br>One breach costs a life · Attack "+(Math.round(attack*10)/10)+" · Range "+k.capital.range+" · "+k.capital.speed+" attacks/sec</div>";return;}
      if(!S.unlocked[plotKey(c,r)]){box.innerHTML="<div class='detail-copy'><b>Locked plot</b><br>Free unlocks arrive at years 12, 19 and 27. Select Free Plot, then an adjacent locked square.</div>";return;}
      if(!inst){box.innerHTML="<div class='detail-copy'><b>Empty plot</b><br>Select a card then this plot to build.</div>";return;}
      const d=defOf(inst),buf={atk:0,hp:0,spd:0};S.board.forEach((row,rr)=>row.forEach((other,cc)=>{if(!other || other===inst)return;const bd=defOf(other).buff;if(bd&&Math.max(Math.abs(cc-c),Math.abs(rr-r))<=(bd.radius||1)){buf.atk+=bd.atk||0;buf.hp+=bd.hp||0;buf.spd+=bd.spd||0;}}));
      const st=computeStats(S,inst,buf),isUnit=d.type==='unit';let blessing=1;S.blessings.forEach(b=>{if(b.kind==='atkBuff')blessing+=b.value;});
      const lines=["Level "+(inst.level||1),(isUnit?"Health "+Math.round(st.hp*(d.baseSquad?1:.72)):"Indestructible")];if(st.atk>0)lines.push("Attack "+(Math.round(st.atk*blessing*(isUnit&&!d.baseSquad?.48:1)*10)/10),"Range "+st.range,"Attacks/sec "+(Math.round(st.spd*100)/100));
      if(isUnit)lines.push("Squad "+squadCount(S,inst)+" fighters (stats per fighter)");if(inst.extraUnits)lines.push("Recruited +"+inst.extraUnits);if(inst.coats)lines.push("Steel Coat ×"+inst.coats);if(inst.static)lines.push("Static ×"+inst.static);if(inst.vampirism)lines.push("Vampirism ×"+inst.vampirism);if(inst.carnage)lines.push("Carnage ×"+inst.carnage);if(inst.poison_vial)lines.push("Poison Vial ×"+inst.poison_vial);if(inst.growthSpd)lines.push("Permanent speed +"+Math.round(inst.growthSpd*100)+"%");if(inst.growthAtk)lines.push("Permanent ATK +"+Math.round(inst.growthAtk*100)+"%");if(inst.growthHp)lines.push("Permanent HP +"+Math.round(inst.growthHp*100)+"%");if(d.income)lines.push('Income +'+d.income*(inst.defId==='g_vault'?(inst.level||1):1)+' / year');if(d.wallGrowth)lines.push("Wall HP +"+d.wallGrowth+" / year");if(d.ability==='wallmaker'){const walls=buildWalls(S);lines.push('Wall segment HP '+(walls.length?Math.round(walls[0].maxHp):0));}if(d.buff){if(d.buff.atk)lines.push("Nearby ATK +"+Math.round(d.buff.atk*100)+"%");if(d.buff.hp)lines.push("Nearby HP +"+Math.round(d.buff.hp*100)+"%");if(d.buff.spd)lines.push("Nearby speed +"+Math.round(d.buff.spd*100)+"%");lines.push("Buff radius "+(d.buff.radius||1));}
      box.innerHTML="<div class='detail-copy'><b>"+d.name+"</b> · "+(KING_BY_ID[d.king]?KING_BY_ID[d.king].name:d.king)+" "+d.type+"<br>"+lines.join(' · ')+"<br>"+d.desc+" <span class='detail-stats'>"+(STYLE[d.king]||'')+"</span></div>";return;
    }
    if (!selCard || !S.hand.includes(selCard)) { box.innerHTML="<span class='detail-hint'>Click a plot or an enemy to inspect it. Select a card to play it. Your army is left; the enemy is right.</span>"; return; }
    const d=defOf(selCard);
    const t=ce("div","detail-copy");
    let stats=[];
    if(d.type==='unit'&&d.hp)stats.push("Base health "+d.hp);else if(d.type==='building')stats.push("Indestructible structure"); if(d.atk)stats.push("Base attack "+d.atk);
    if(d.type === "unit") stats.push("Squad "+squadCount(S,selCard)+"; each has 72% base health and 48% base attack");
    if(d.range)stats.push("Range "+d.range+" tiles"); if(d.speed)stats.push("Attacks/sec "+d.speed);
    if(d.income)stats.push("Income +"+d.income+"/year");if(d.wallGrowth)stats.push("Wall HP +"+d.wallGrowth+"/year");
    if(d.buff) { if(d.buff.atk)stats.push("Nearby attack +"+Math.round(d.buff.atk*100)+"%"); if(d.buff.hp)stats.push("Nearby health +"+Math.round(d.buff.hp*100)+"%"); if(d.buff.spd)stats.push("Nearby speed +"+Math.round(d.buff.spd*100)+"%"); stats.push("Radius "+(d.buff.radius||1)+" tile"); }
    t.innerHTML="<b>"+d.name+"</b> <span class='muted'> · "+d.rarity+" "+d.type+" · "+(KING_BY_ID[d.king]?KING_BY_ID[d.king].name:d.king)+"</span><br>"+d.desc+"<br><span class='detail-stats'>"+stats.join(" · ")+"</span><br>"+(STYLE[d.king]||"");
    box.appendChild(t);
    if(d.type==="spell"&&d.target==='plot'){t.innerHTML+="<br><b>"+(S._migrationSource?'Now select an empty adjacent plot.':'Select an occupied plot to use this card.')+"</b>";}
    if(d.type==="spell"&&d.target!=='plot'&&d.target!=='pit') { const cast=ce("button","btn gold sm","Cast spell"); cast.disabled=S.hand.length<=handLimit(S); cast.onclick=()=>{const c=selCard;selCard=null;castSpell(S,c);renderHand();renderBoard();};box.appendChild(cast); }
    const discard=ce("button","btn sm","Discard +9g");discard.disabled=S.hand.length<=handLimit(S);discard.onclick=()=>{if(!discardCard(S,selCard))return;selCard=null;renderHand();renderBoard();renderHUD();};box.appendChild(discard);
  }
  function flashHand() { const h = $("#hand"); if (!h) return; h.style.boxShadow = "0 0 0 3px #e0556b"; setTimeout(() => h.style.boxShadow = "", 400); }

  function renderSide() {
    const body = $("#sideBody"); if (!body || !S) return;
    body.innerHTML = "";
    const active = body.parentNode ? body.parentNode.querySelector(".tab.active") : null;
    const tab = active ? active.textContent : "Info";
    if (tab === "Info") {
      body.appendChild(ce("div","panel-h","Enemy formation · "+(S.wave?S.wave.spawn.length:0)+" troops<br>"+(KING_BY_ID[S.nextAttacker]||KING_BY_ID[S.kingId]).name));
      if(S.wave){S.wave.spawn.forEach((sp,i)=>{const b=ce('button','enemy-row','<b>#'+(i+1)+' '+sp.name+'</b><br><span>'+sp.role+' · HP '+Math.round(sp.hp)+' · ATK '+(Math.round(sp.atk*10)/10)+'</span>');b.onclick=()=>{selectedEnemy=i;selectedPlot=null;selCard=null;renderHand();renderBoard();};body.appendChild(b);});}
      body.appendChild(ce("div","muted","Each row represents one invader. Select it for details."));
      body.appendChild(ce("div", "panel-h", "Decrees (" + S.decrees.length + ")"));
      if (S.decrees.length === 0) body.appendChild(ce("div", "muted", "None yet. Find them in events."));
      S.decrees.forEach(d => { const e = ce("div", "decree", "<b>" + d.name + "</b><br>" + d.desc); body.appendChild(e); });
      body.appendChild(ce("div", "panel-h", "Active Blessings"));
      if (S.blessings.length === 0) body.appendChild(ce("div", "muted", "None."));
      S.blessings.forEach(b => body.appendChild(ce("div", "decree", blessName(b))));
      body.appendChild(ce("div", "panel-h", "Reserve for rerolls (" + S.deck.length + " cards)"));
      // deck summary by type
      const counts = {}; S.deck.forEach(c => { const d = defOf(c); counts[d.name] = (counts[d.name] || 0) + 1; });
      Object.keys(counts).sort().forEach(nm => body.appendChild(ce("div", "kv", "<span>" + nm + "</span><b>x" + counts[nm] + "</b>")));
    } else if (tab === "Diplomacy") {
      body.appendChild(ce("div", "panel-h", "Rival Kings"));
      KINGS.forEach(k => {
        const st = S.diplomacy[k.id]; if (st === "self") return;
        const row = ce("div", "shop-item");
        const nm = ce("div", "grow"); nm.innerHTML = "<b style='color:" + k.color + "'>" + k.name + "</b>";
        const chip = ce("span", "chip " + (st === "war" ? "war" : "peace"), st === "war" ? "⚔ War" : "🕊 Peace");
        row.appendChild(nm); row.appendChild(chip);
        const btn = ce("button", "btn sm", st === "war" ? "Peace" : "War");
        btn.disabled=true;btn.title="Change relations during a scheduled diplomat visit.";
        row.appendChild(btn); body.appendChild(row);
      });
      body.appendChild(ce("div", "muted", "At war = they invade & you can loot their cards. If all rivals are at peace, your own rebels attack."));
    } else if (tab === "Log") {
      const log = ce("div", "log"); S.log.forEach(l => log.appendChild(ce("div", l.cls, "• " + l.m))); body.appendChild(log);
    }
  }
  function blessName(b) {
    if (b.kind === "atkBuff") return "⚔ +" + Math.round(b.value * 100) + "% atk (next battle)";
    if (b.kind === "enemyAtk") return "🛡 Enemies -" + Math.round(-b.value * 100) + "% atk";
    if (b.kind === "enemySpd") return "❄ Enemies slowed";
    return b.kind;
  }

  function openPause() {
    const bg = ce("div", "modal-bg");
    const m = ce("div", "modal");
    m.appendChild(ce("h2", null, "Paused"));
    const saveBtn = ce("button", "btn", "💾 Save & Quit to Menu"); saveBtn.onclick = () => { saveRun(S); bg.remove(); setScreen("menu"); };
    const helpBtn = ce("button", "btn ghost", "❔ How to Play"); helpBtn.onclick = () => { bg.remove(); setScreen("help"); };
    const cont = ce("button", "btn primary", "▶ Resume"); cont.onclick = () => bg.remove();
    [saveBtn, helpBtn, cont].forEach(b => m.appendChild(b));
    bg.appendChild(m); bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
    document.body.appendChild(bg);
  }

  /* ---------- SHOP MODAL ---------- */
  function openShopModal() {
    shopSelected=null;
    const bg=ce('div','modal-bg event-backdrop');const m=ce('div','modal event-modal merchant-modal');
    const body=ce('div');body.id='shopBody';m.appendChild(body);
    const close=ce('button','btn merchant-close','Done');close.onclick=()=>{bg.remove();renderHand();renderHUD();saveRun(S)};m.appendChild(close);
    bg.appendChild(m);attachEventEye(bg);document.body.appendChild(bg);renderShop();
  }
  let shopSelected=null;
  function renderShop(){
    const body=$('#shopBody');if(!body)return;body.innerHTML='';
    const kind=S.merchantKind||'unit',merchant={unit:'JACK OF ARMS',building:'JACK OF STRUCTURES',spell:'JACK OF MAGIC'}[kind];
    const top=ce('div','event-topline','<span>◆ '+Math.round(S.gold)+'</span><b>'+merchant+'</b><span>MERCHANT</span>');body.appendChild(top);
    const grid=ce('div','merchant-layout'),pool=ce('div','merchant-grid');
    if(!S.shop.length)pool.appendChild(ce('p','muted','Sold out.'));
    S.shop.forEach((it,idx)=>{const d=CARD[it.defId],card=buildArtCard(d,{selected:shopSelected===idx,full:true});if(card.setAttribute){card.setAttribute('aria-label','Select '+d.name);card.setAttribute('role','button');}card.onclick=()=>{shopSelected=idx;renderShop()};card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}});pool.appendChild(card)});grid.appendChild(pool);
    const jack=ce('div','merchant-jack');jack.innerHTML='<span class="merchant-jack-index">J<br>◆</span><img src="assets/merchant-jack.png" alt="Merchant Jack"><b>'+merchant+'</b>';grid.appendChild(jack);
    const controls=ce('div','merchant-actions');const selected=shopSelected==null?-1:shopSelected,item=S.shop[selected],details=ce('div','merchant-details',item?'<b>'+CARD[item.defId].name+'</b><br>'+CARD[item.defId].desc:'Select a card to inspect it.');controls.appendChild(details);
    const buy=ce('button','btn','BUY · '+(item?shopCost(S,item):30)+' ◆');buy.disabled=!item||S.gold<shopCost(S,item);buy.onclick=()=>{buyShop(S,selected);shopSelected=null;renderShop();saveRun(S)};controls.appendChild(buy);
    const cost=10+10*(S._merchantRerolls||0),rr=ce('button','btn','REROLL CARDS · '+cost+' ◆');rr.onclick=()=>{if(S.gold<cost){toast('Need '+cost+' gold.');return;}S.gold-=cost;S._merchantRerolls=(S._merchantRerolls||0)+1;shopSelected=null;rollShop(S);renderShop();renderHUD();saveRun(S)};controls.appendChild(rr);
    const change=ce('button','btn','REROLL JACK · 10 ◆');change.onclick=()=>{if(S.gold<10){toast('Need 10 gold.');return;}S.gold-=10;const kinds=['unit','building','spell'];S.merchantKind=kinds[(kinds.indexOf(S.merchantKind)+1)%3];shopSelected=null;rollShop(S);renderShop();renderHUD();saveRun(S)};controls.appendChild(change);grid.appendChild(controls);body.appendChild(grid);
  }

  /* ---------- EVENT ---------- */
  function queueEvent(s) { s._pendingEvent = pick(EVENTS); }
  function renderEvent(ev) {
    const bg = ce("div", "modal-bg event-backdrop");
    const m = ce("div", "modal event-modal yearly-modal");
    m.appendChild(ce("h2", null, ev.title));
    m.appendChild(ce("p", null, ev.text));
    ev.choices.forEach(ch => {
      const b = ce("button", "choice", "<b>" + ch.label + "</b><br><span class='muted'>" + (ch.desc || "") + "</span>");
      b.onclick = () => { ch.eff(S); bg.remove(); renderHUD(); renderSide(); renderBoard(); };
      m.appendChild(b);
    });
    bg.appendChild(m);attachEventEye(bg);document.body.appendChild(bg);
  }

  /* ---------- LOOT SCREEN ---------- */
  function renderLoot() {
    const old=document.querySelector?document.querySelector('.loot-backdrop'):null;if(old)removeEventOverlay(old);
    renderPlaying();
    const wrap = ce("div", "modal-bg event-backdrop loot-backdrop");
    const card = ce("div", "modal event-modal loot-panel");
    card.appendChild(ce("h2", null, (S._lootLoss ? "💔 Defeat — " : "🏆 Loot — ") + (S._lootKing ? S._lootKing.name : "Spoils")));
    card.appendChild(ce("p", "muted", (S._lootLoss ? "Your capital fell. Choose " : "Defeated the invading army! Choose ") + S._lootTake + " card" + (S._lootTake > 1 ? "s" : "") + " to add to your hand."));
    const row = ce("div", "loot-row");
    const lootDetails = ce("div", "loot-detail muted", "Select a reward to inspect its full effects before taking it.");
    const confirmLoot = ce("button", "btn primary", "Take Selected Card"); confirmLoot.disabled = true;
    S._lootChoices.forEach(id => {
      const d = CARD[id];
      const el = ce("div", "card illustrated-card"); el.style.cursor = "pointer";if(el.style.setProperty)el.style.setProperty("--faction",d.color);
      el.appendChild(ce("div", "crar", d.rarity === "legendary" ? "★" : d.rarity === "rare" ? "◆" : "•"));
      el.appendChild(ce("div", "ctype ct-" + (d.type === "unit" ? "unit" : d.type === "building" ? "build" : "spell"), d.type.toUpperCase()));
      el.appendChild(ce("div", "cname", d.name));
      const art = ce("div", "cart"); const cv = ce("canvas"); cv.width = 120; cv.height = 90; art.appendChild(cv); el.appendChild(art);
      const stat = ce("div", "cstat");
      if (d.type === "unit") stat.innerHTML = "❤" + (d.hp || 0) + " ⚔" + (d.atk || 0);
      else if(d.type==='building'&&d.atk)stat.innerHTML="⚔"+d.atk+" · indestructible";
      else if (d.type === "building") stat.innerHTML = (d.income ? "⛁" + d.income : (d.buff ? "+buff" : "blocker"));
      else stat.innerHTML = d.desc.slice(0, 36);
      el.appendChild(stat);
      el.onclick = () => {
        row.querySelectorAll(".card").forEach(c => c.classList.remove("sel")); el.classList.add("sel");
        const stats=[]; if(d.type==='unit'&&d.hp)stats.push("Base health "+d.hp);if(d.type==='building')stats.push("Indestructible structure"); if(d.atk)stats.push("Base attack "+d.atk); if(d.range)stats.push("Range "+d.range); if(d.speed)stats.push("Attacks/sec "+d.speed); if(d.income)stats.push("Income +"+d.income+"/year");
        if(d.buff){if(d.buff.atk)stats.push("Nearby attack +"+Math.round(d.buff.atk*100)+"%");if(d.buff.hp)stats.push("Nearby health +"+Math.round(d.buff.hp*100)+"%");if(d.buff.spd)stats.push("Nearby speed +"+Math.round(d.buff.spd*100)+"%");}
        if(d.type==="unit")stats.push(squadCount(S,{defId:id,level:1})+" fighters at level 1"+(d.baseSquad?"":" (72% health, 48% attack each)"));
        lootDetails.innerHTML="<b>"+d.name+" · "+d.rarity+" "+d.type+"</b><br>"+d.desc+"<br>"+stats.join(" · ");
        confirmLoot.disabled=false; confirmLoot.onclick=()=>{sfx("buy");removeEventOverlay(wrap);takeLoot(S,id);};
      };
      row.appendChild(el);
      const cx = cv.getContext("2d"); cx.imageSmoothingEnabled = false;
      drawCardArtwork(cx,d);
    });
    card.appendChild(row); card.appendChild(lootDetails); card.appendChild(confirmLoot);const rr=ce('button','btn loot-reroll','REROLL · '+(10+10*(S._lootRerolls||0))+' ◆');rr.onclick=()=>{const cost=10+10*(S._lootRerolls||0);if(S.gold<cost){toast('Need '+cost+' gold.');return;}S.gold-=cost;S._lootRerolls=(S._lootRerolls||0)+1;S._lootChoices=shuffle(cardsOfKing(S._lootKing.id).slice()).slice(0,3);renderLoot();};card.appendChild(rr);
    wrap.appendChild(card);attachEventEye(wrap);document.body.appendChild(wrap);
  }

  /* ---------- BATTLE SCREEN ---------- */
  function renderBattle() {
    app().innerHTML = "";
    const root = ce("div", "screen"); root.id = "game";root.classList.add("battle-screen");if(root.style.setProperty&&S)root.style.setProperty("--realm",S.color);
    const hud = ce("div"); hud.id = "hud"; root.appendChild(hud);
    const main = ce("div", "main");
    const bw = ce("div"); bw.id = "boardWrap";
    canvas = ce("canvas"); canvas.id = "board"; bw.appendChild(canvas);
    // trebuchet hint overlay
    main.appendChild(bw);
    const side = ce("div"); side.id = "side";
    const sb = ce("div", "panel-h"); sb.style.padding = "10px"; sb.id = "battleInfo"; sb.innerHTML = "<b>YOUR ARMY</b> · blue markers<br><br><b style='color:#ef6a74'>INVADERS</b> · red markers<br>Health bars appear when damaged<br>" + battle.attackerName + "<br><br>" + [...new Set(battle.spawn.map(x=>x.name || "Champion"))].join(" · ");
    side.appendChild(sb);
    const speedWrap = ce("div", "row gap battle-controls"); speedWrap.style.padding = "8px";
    const sp1 = ce("button", "btn sm", "1x"), sp2 = ce("button", "btn sm", "2x"), sp4 = ce("button", "btn sm", "4x");
    const pause = ce("button", "btn sm", "⏸ Pause");
    const markSpeed=()=>{[[sp1,1],[sp2,2],[sp4,4]].forEach(([el,n])=>{el.classList.toggle('speed-active',battle.speed===n);if(el.setAttribute)el.setAttribute('aria-pressed',String(battle.speed===n));});pause.textContent=battle.speed===0?'▶ Resume':'⏸ Pause';};
    pause.onclick=()=>{battle.speed=battle.speed===0?preferredSpeed:0;markSpeed();};speedWrap.appendChild(pause);
    const setSpeed=n=>{preferredSpeed=n;save('9realms_speed',n);battle.speed=n;markSpeed();};
    sp1.onclick=()=>setSpeed(1);sp2.onclick=()=>setSpeed(2);sp4.onclick=()=>setSpeed(4);markSpeed();
    speedWrap.appendChild(sp1); speedWrap.appendChild(sp2); speedWrap.appendChild(sp4);
    const treb = ce("button", "btn sm gold", "🪨 Trebuchet"); treb.onclick = () => { battle._aim = true; toast("Tap the battlefield to launch!"); };
    speedWrap.appendChild(treb);
    if(S.kingId==='progress'){const steer=ce('button','btn sm','◈ Steer Mothership');steer.onclick=()=>{battle._steer=true;toast('Tap the battlefield to direct the Mothership.');};speedWrap.appendChild(steer);}
    side.appendChild(speedWrap);
    const log = ce("div", "log"); log.id = "battleLog"; log.style.padding = "8px"; log.style.overflow = "auto"; log.style.flex = "1"; side.appendChild(log);
    main.appendChild(side);
    root.appendChild(main);
    const footer = ce("div"); footer.id = "footer";
    footer.innerHTML = "<div class='muted' style='padding:8px;text-align:center'>Your army fights automatically. Click an enemy for its stats, or select Trebuchet then click a target.</div>";
    root.appendChild(footer);
    app().appendChild(root);
    resizeCanvas();
    canvas.onmousemove = (e) => {
      if (!battle) return;
      const rect = canvas.getBoundingClientRect();
      const sx = canvas.width / rect.width, sy = canvas.height / rect.height;
      const point=screenToWorld((e.clientX-rect.left)*sx,(e.clientY-rect.top)*sy);battle._mx=point.x;battle._my=point.y;
    };
    canvas.onclick = (e) => {
      if (!battle) return;
      const rect = canvas.getBoundingClientRect();
      const sx = canvas.width / rect.width, sy = canvas.height / rect.height;
      const point=screenToWorld((e.clientX-rect.left)*sx,(e.clientY-rect.top)*sy),x=point.x,y=point.y;
      if(battle._aim){battle._aim = false; trebuchet(x, y);return;}
      if(battle._steer){battle._steer=false;battle.capital.steer={x,y};return;}
      let target=null,nearest=TILE*.6;battle.enemies.forEach(enemy=>{const d=dist(x,y,enemy.x,enemy.y);if(d<nearest){nearest=d;target=enemy;}});
      if(target){const bi=$('#battleInfo');if(bi)bi.innerHTML='<b style="color:#ef6a74">'+target.name+'</b><br>'+battle.attackerName+' · '+target.role+'<br>HP '+Math.max(0,Math.round(target.hp))+'/'+Math.round(target.maxHp)+' · Attack '+(Math.round(target.atk*10)/10)+'<br>'+STYLE[battle.attackerId];}

    };
    updateBattleHUD();
  }
  function updateBattleHUD() {
    const hud = $("#hud"); if (!hud || !battle) return;
    hud.innerHTML = "";
    const s = battle.s;
    const mk = (l, v) => { const e = ce("div", "stat"); e.innerHTML = l + " <b>" + v + "</b>"; return e; };
    hud.appendChild(mk("Year", s.year));
    hud.appendChild(mk("Lives", "♥ " + (s.lives == null ? 3 : s.lives)));
    hud.appendChild(mk("Base", "No breaches"));
    hud.appendChild(mk("Invaders", battle.enemies.length + "/" + battle.totalToSpawn));
    hud.appendChild(mk("Slain", battle.killed));
    hud.appendChild(mk("Treb", "🪨 " + battle.trebMax));
    hud.appendChild(mk("vs", battle.attackerName));
    const sp = ce("div", "hud-spacer"); hud.appendChild(sp);
    hud.appendChild(mk("Speed", battle.speed === 0 ? "Paused" : battle.speed + "x"));
  }

  function drawBattle() {
    if (!ctx || !battle || !S) return;
    const n = S.gridSize;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawTerrain(); beginWorld();
    // tiles
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const x = c * TILE, y = r * TILE;
      const even = (r + c) % 2 === 0;
      ctx.fillStyle = S.unlocked[plotKey(c,r)] ? (even ? "rgba(223,201,169,.13)" : "rgba(39,27,24,.08)") : "rgba(26,22,21,.20)"; ctx.fillRect(x, y, TILE, TILE);
      ctx.strokeStyle = "rgba(226,205,176,.38)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    }
    drawWalls(battle.walls);
    battle.fires.forEach(f=>{ctx.fillStyle='rgba(255,119,35,.23)';ctx.beginPath();ctx.arc(f.x,f.y,TILE*.6,0,7);ctx.fill();});battle.traps.filter(t=>!t.done).forEach(t=>{ctx.fillStyle='#b28d65';ctx.fillRect(t.x-5,t.y-4,10,8);ctx.strokeStyle='#e2c8a2';ctx.strokeRect(t.x-5,t.y-4,10,8);});
    if(S.kingId==='nature'){ctx.save();ctx.beginPath();ctx.arc(battle.capital.x,battle.capital.y,TILE*2,0,Math.PI*2);ctx.fillStyle='rgba(90,192,113,.12)';ctx.fill();ctx.strokeStyle='rgba(149,224,141,.5)';ctx.lineWidth=2;ctx.stroke();ctx.restore();}
    // capital tile highlight
    ctx.fillStyle = "rgba(243,201,105,.10)"; ctx.fillRect(S.capital.c * TILE, S.capital.r * TILE, TILE, TILE);
    // units & supports
    const drawU = (u) => {
      if (u.dead) return;
      const d = defOf(u.inst);
      let ox = 0, oy = 0; if (u.kind==='unit' && u._lunge > 0) { ox = u._lx * 0.14; oy = u._ly * 0.14; }
      if(u.kind==='unit'){ctx.fillStyle='rgba(77,181,213,.55)';ctx.beginPath();ctx.arc(u.x,u.y+10,5,0,7);ctx.fill();}
      drawCreature(ctx, u.x + ox, u.y + oy, TILE * (u.kind === "unit" ? ((u.squadSize||1)>12?.28:(u.squadSize||1)>6?.34:.43)*Math.min(2,Math.pow(1.3,u.inst.giant||0)) : 0.72), d.role || "melee", d.color, false, u.kind==='unit'?(u._lunge>0 ? Math.PI*1.5 : (u.moving ? battle.time*12+(u.formationIndex||u.c) : battle.time*1.5+(u.formationIndex||0))):0, d.king, d.id);
      if(u.kind!=='unit')drawBuildingLevel(u.x,u.y,u.inst.level||1,d.color);
      if(u._fireFlash>0){ctx.strokeStyle='#ffe59a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(u.x,u.y-12,8+(1-u._fireFlash/.22)*14,0,7);ctx.stroke();}
      if(u.flash>0){ctx.strokeStyle='#fff4b0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(u.x,u.y,19,0,7);ctx.stroke();}
      if(u.poison>0){ctx.fillStyle='#8fdf69';ctx.fillRect(u.x+14,u.y-12,5,5);}if(u.slow>0){ctx.fillStyle='#b9f9ff';ctx.fillRect(u.x+14,u.y-12,5,5);}
      if(u.kind==='unit'&&u.hp<u.maxHp-.01)drawMiniBar(ctx, u.x - TILE * 0.19, u.y - TILE * 0.26, TILE * 0.38, u.hp / u.maxHp, "#63d8f7");
    };
    const drawE = (e) => {
      const ox=e._lunge>0?e._lx*.12:0, oy=e._lunge>0?e._ly*.12:0;
      ctx.fillStyle='rgba(220,75,67,.6)';ctx.beginPath();ctx.arc(e.x,e.y+10,5,0,7);ctx.fill();
      drawCreature(ctx, e.x+ox, e.y+oy, TILE * (e.boss ? 0.75 : 0.46), e.role, e.tint, true, e._lunge>0 ? Math.PI*1.5 : (e.moving ? battle.time*12+e.col : battle.time*1.5+e.col), battle.attackerId, e.defId);
      if(e.flash>0){ctx.strokeStyle='#fff4b0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,19,0,7);ctx.stroke();}
      if(e.poison>0){ctx.fillStyle='#8fdf69';ctx.fillRect(e.x+14,e.y-12,5,5);}if(e.slow>0){ctx.fillStyle='#b9f9ff';ctx.fillRect(e.x+14,e.y-12,5,5);}
      if(e.hp<e.maxHp-.01||e.boss)drawMiniBar(ctx, e.x - TILE * 0.2, e.y - TILE * 0.3, TILE * 0.4, e.hp / e.maxHp, "#ef5260");
      if (e.boss) drawWorldLabel(e.x,e.y-TILE*.5,'BOSS','#f3c969');
    };
    const actors=[...battle.supports.map(u=>({x:u.x,y:u.y,draw:()=>drawU(u)})),...battle.units.map(u=>({x:u.x,y:u.y,draw:()=>drawU(u)})),...battle.enemies.map(e=>({x:e.x,y:e.y,draw:()=>drawE(e)})),{x:S.kingId==='progress'?(battle.capital.flyX??battle.capital.x):battle.capital.x,y:S.kingId==='progress'?(battle.capital.flyY??battle.capital.y):battle.capital.y,draw:()=>drawCreature(ctx,S.kingId==='progress'?(battle.capital.flyX??battle.capital.x):battle.capital.x,S.kingId==='progress'?(battle.capital.flyY??battle.capital.y):battle.capital.y,TILE*.82,'capital',S.color,false,0,S.kingId)}];
    actors.sort((a,b)=>(ISO_B*a.x+ISO_D*a.y)-(ISO_B*b.x+ISO_D*b.y)).forEach(a=>a.draw());
    // projectiles
    battle.projectiles.forEach(p => {
      const angle=Math.atan2(p.ty-p.y,p.tx-p.x);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
      if(p.role==='ranged'){ctx.strokeStyle='#f3e3b1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(8,0);ctx.stroke();ctx.fillStyle='#fff4d4';ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(4,-3);ctx.lineTo(4,3);ctx.closePath();ctx.fill();}
      else if(p.role==='caster'){
        const col={arcane:'#b388ff',time:'#d4b1ff',nature:'#8be177',greed:'#ffdc55',blood:'#ed5b63',progress:'#ffb862'}[p.faction]||p.color;
        ctx.fillStyle=col;ctx.strokeStyle=col;ctx.lineWidth=2;
        if(p.faction==='time'){ctx.strokeRect(-7,-7,14,14);ctx.fillRect(-2,-9,4,18);ctx.fillRect(-9,-2,18,4);}
        else if(p.faction==='greed'){ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(0,-8);ctx.lineTo(-11,0);ctx.lineTo(0,8);ctx.closePath();ctx.fill();}
        else if(p.faction==='nature'){ctx.beginPath();ctx.ellipse(0,0,10,5,-.5,0,7);ctx.fill();ctx.strokeStyle='#ecffad';ctx.beginPath();ctx.moveTo(-7,3);ctx.lineTo(7,-3);ctx.stroke();}
        else if(p.faction==='progress'){ctx.fillRect(-9,-4,18,8);ctx.fillStyle='#fff0c2';ctx.fillRect(-4,-8,8,16);}
        else {ctx.beginPath();ctx.arc(0,0,7,0,7);ctx.fill();ctx.strokeStyle='#f5e6ff';ctx.beginPath();ctx.arc(0,0,10,0,7);ctx.stroke();}
        ctx.fillStyle='#fff';ctx.fillRect(-2,-2,4,4);
      }else if(p.role==='tower'){ctx.strokeStyle='#ffe2a1';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(8,0);ctx.stroke();ctx.fillStyle='#ffe7b2';ctx.fillRect(4,-3,7,6);}
      else {ctx.fillStyle='#d9c29c';ctx.beginPath();ctx.arc(0,0,5,0,7);ctx.fill();ctx.fillStyle='#816d58';ctx.fillRect(-3,-2,4,4);}
      ctx.restore();
    });
    // boulders (arc)
    battle.boulders.forEach(bo => {
      const t = bo.t / 0.5;
      const x = bo.x + (bo.tx - bo.x) * t;
      const y = bo.y + (bo.ty - bo.y) * t - Math.sin(t * Math.PI) * 60;
      ctx.fillStyle = "#9aa0b5"; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
      if (t > 0.8) { ctx.strokeStyle = "rgba(243,201,105,.7)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bo.tx, bo.ty, 10 + (t - 0.8) * 60, 0, 7); ctx.stroke(); }
    });
    // Screen-space flashes, slashes and debris stay upright over the angled ground.
    battle.effects.forEach(f=>{const duration=f.type==='death'?.55:.24,p=f.t/duration;ctx.save();const m=ctx.getTransform&&ctx.getTransform();let x=f.x,y=f.y;if(m&&Number.isFinite(m.a)){x=m.a*f.x+m.c*f.y+m.e;y=m.b*f.x+m.d*f.y+m.f;ctx.setTransform(1,0,0,1,0,0);}ctx.globalAlpha=1-p;ctx.strokeStyle=f.color;ctx.fillStyle=f.color;
      if(f.type==='dagger'){ctx.translate(x,y-8);ctx.rotate(f.angle);ctx.fillStyle='#fff3c0';ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(-7,-3);ctx.lineTo(-7,3);ctx.closePath();ctx.fill();ctx.fillStyle='#8d6240';ctx.fillRect(-12,-2,5,4);}
      else if(f.type==='slash'){ctx.translate(x,y-8);ctx.rotate(f.angle);ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,12+p*9,-1.2,1.2);ctx.stroke();ctx.strokeStyle='#fff7d8';ctx.lineWidth=1;ctx.stroke();}
      else if(f.type==='death'){for(let i=0;i<8;i++){const a=i*Math.PI/4,rad=4+p*25;ctx.fillRect(x+Math.cos(a)*rad,y+Math.sin(a)*rad-p*10,3+(i%2)*2,3+(i%2)*2);}}
      else {ctx.lineWidth=2;for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*(3+p*5),y+Math.sin(a)*(3+p*5));ctx.lineTo(x+Math.cos(a)*(8+p*14),y+Math.sin(a)*(8+p*14));ctx.stroke();}}
      ctx.restore();});
    battle.floats.forEach(f=>{ctx.save();ctx.globalAlpha=clamp(1-f.t,0,1);drawWorldLabel(f.x,f.y,f.txt,f.color);ctx.restore();});
    // aim indicator
    if (battle._aim) { ctx.strokeStyle = "rgba(243,201,105,.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(battle._mx || 0, battle._my || 0, TILE * TREBUCHET_RADIUS, 0, 7); ctx.stroke(); }
    endWorld();
  }

  /* ---------- GAME OVER ---------- */
  function renderGameOver(data) {
    app().innerHTML = "";
    const wrap = ce("div", "screen center col");
    const card = ce("div", "menu-card col");
    const won = data && data.won;
    card.appendChild(ce("h2", null, won ? "👑 KING OF KINGS!" : "☠ Your Reign Ends"));
    card.appendChild(ce("p", null, won ? "You survived 33 years. The realm is yours." : "The capital has fallen in Year " + (S ? S.year : "?") + "."));
    const stats = ce("div");
    stats.appendChild(ce("div", "kv", "<span>Years Survived</span><b>" + (S ? S.year : 0) + "</b>"));
    stats.appendChild(ce("div", "kv", "<span>Kings Looted</span><b>" + (S ? S.stats.kingsDefeated : 0) + "</b>"));
    stats.appendChild(ce("div", "kv", "<span>Foes Slain</span><b>" + (S ? S.stats.enemiesKilled : 0) + "</b>"));
    stats.appendChild(ce("div", "kv", "<span>XP Earned</span><b>+" + (data ? data.xp : 0) + "</b>"));
    stats.appendChild(ce("div", "kv", "<span>Score</span><b>" + (data ? data.score : 0) + "</b>"));
    stats.appendChild(ce("div", "kv", "<span>Perk Points</span><b>" + availPoints() + "</b>"));
    card.appendChild(stats);
    const again = ce("button", "btn primary", "⚔ New Reign"); again.onclick = () => setScreen("mode");
    const menu = ce("button", "btn ghost", "🏠 Menu"); menu.onclick = () => setScreen("menu");
    const perks = ce("button", "btn", "🛡 Spend Perk Points"); perks.onclick = () => setScreen("perks");
    card.appendChild(again); card.appendChild(perks); card.appendChild(menu);
    wrap.appendChild(card); app().appendChild(wrap);
  }

  /* ============================ BOOT ============================ */
  function boot() { setScreen("menu"); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  // expose internals for debugging / headless testing
  window._9R = {
    get S() { return S; }, set S(v) { S = v; },
    newRun, setScreen, startYear, applyAnnualGrowth, drawHand, placeCard, castSpell, startBattle,
    updateBattle, endBattle, drawBattle, renderBoard, prepCombat, computeStats, takeLoot, afterYear, trebuchet, rollShop, buyShop, get battle() { return battle; },
    KINGS, SELECTABLE_KINGS, CARD, ORIGINAL_POOLS, DECREES, PERKS, EVENTS, QUESTS, DIFF, TILE, TREBUCHET_RADIUS, eventAt, unlockPlot, isShopYear, refreshWave, enemyPosition, squadPosition, summonPosition, chooseCouncil, chooseDiplomat, isFinalBattle, squadCount, damageEnemy, damageUnit, castTargetSpell, discardCard, buildWalls, crossingWall, projectPoint, screenToWorld
  };
})();
