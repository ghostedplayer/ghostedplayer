const mineflayer = require('mineflayer');
const { pathfinder, Movements, goals: { GoalNear, GoalFollow } } = require('mineflayer-pathfinder');

const bot = mineflayer.createBot({
  host: 'play.veganetwork.xyz', 
  port: 25565,                  
  username: 'ghostedbot',      
  version: false,               
  auth: 'offline'               
});

bot.loadPlugin(pathfinder);

let autoAttack = false;
let following = null;

bot.once('spawn', () => {
  const mcData = require('minecraft-data')(bot.version);
  const movements = new Movements(bot, mcData);
  bot.pathfinder.setMovements(movements);

  // Anti-AFK (30 saniyede bir zıplar)
  setInterval(() => {
    bot.setControlState('jump', true);
    setTimeout(() => bot.setControlState('jump', false), 500);
  }, 30000);
});

bot.on('messagestr', (message, position, jsonMsg) => {
  const username = jsonMsg?.sender || jsonMsg?.extra?.[0]?.text;
  if (username !== 'ghostedplayer5') return; 

  const args = message.toLowerCase().split(' ');

  if (args[0] === 'envanter') {
    const items = bot.inventory.items();
    let msg = 'Envanterim: ';
    items.forEach(item => msg += `${item.name} x${item.count}, `);

    if (items.length === 0) {
      bot.chat('Envanter boş');
    } else {
      bot.chat(msg);
    }
  }

  else if (args[0] === 'takip') {
    const player = bot.players['ghostedplayer5'];
    if (!player || !player.entity) return bot.chat('Sizi göremiyorum.');
    following = player.entity;
    bot.pathfinder.setGoal(new GoalFollow(following, 2), true);
    bot.chat('Takip başlatıldı.');
  }

  else if (args[0] === 'gel') {
    const player = bot.players['ghostedplayer5'];
    if (!player || !player.entity) return bot.chat('Sizi göremiyorum.');
    const { x, y, z } = player.entity.position;
    bot.pathfinder.setGoal(new GoalNear(x, y, z, 1));
    bot.chat('Yanınıza geliyorum.');
  }

  else if (args[0] === 'saldır') {
    autoAttack = !autoAttack;
    bot.chat(autoAttack ? 'Otomatik saldırı aktif.' : 'Otomatik saldırı kapatıldı.');
  }

  else if (args[0] === 'dur') {
    bot.pathfinder.setGoal(null);
    following = null;
    autoAttack = false;
    bot.chat('Tamam efendim.');
  }
});

bot.on('physicsTick', () => {
  if (!autoAttack) return;
  const target = bot.nearestEntity(entity =>
    entity.type === 'mob' && entity.position.distanceTo(bot.entity.position) < 4
  );
  if (target) {
    bot.lookAt(target.position.offset(0, target.height, 0));
    bot.attack(target);
  }
});