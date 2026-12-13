import { world, system, ItemStack } from "@minecraft/server";

// ==================== Конфигурация ====================
const EVENT_INTERVAL_TICKS = 30 * 60 * 20; // 30 минут
const COOLDOWN_TICKS = 5 * 60 * 20; // 5 минут КД
const MIN_DISTANCE = 0;    
const MAX_DISTANCE = 5000; 

const playerCooldowns = new Map();

const RARITIES = [
  { 
    id: "common", name: "Обычный", color: "§f", chance: 30, items: [
      { id: "minecraft:iron_ingot", min: 4, max: 16 }, { id: "minecraft:gold_ingot", min: 2, max: 10 },
      { id: "minecraft:coal", min: 8, max: 24 }, { id: "minecraft:bread", min: 6, max: 16 },
      { id: "minecraft:apple", min: 4, max: 12 }, { id: "minecraft:oak_log", min: 8, max: 20 },
      { id: "minecraft:cobblestone", min: 16, max: 32 }, { id: "minecraft:leather", min: 4, max: 10 },
      { id: "minecraft:string", min: 4, max: 12 }, { id: "minecraft:bone", min: 4, max: 10 },
      { id: "minecraft:copper_ingot", min: 8, max: 20 }, { id: "minecraft:clay_ball", min: 8, max: 16 },
      { id: "minecraft:torch", min: 8, max: 24 }, { id: "minecraft:arrow", min: 8, max: 32 },
      { id: "minecraft:rotten_flesh", min: 4, max: 12 }, { id: "minecraft:feather", min: 4, max: 12 },
      { id: "minecraft:gunpowder", min: 4, max: 10 }, { id: "minecraft:stone", min: 16, max: 32 },
      { id: "minecraft:oak_planks", min: 16, max: 32 }, { id: "minecraft:stick", min: 8, max: 16 }
  ]},
  { 
    id: "uncommon", name: "Необычный", color: "§a", chance: 20, items: [
      { id: "minecraft:diamond", min: 2, max: 8 }, { id: "minecraft:emerald", min: 3, max: 12 },
      { id: "minecraft:golden_apple", min: 1, max: 4 }, { id: "minecraft:iron_block", min: 1, max: 3 },
      { id: "minecraft:gold_block", min: 1, max: 2 }, { id: "minecraft:lapis_lazuli", min: 8, max: 24 },
      { id: "minecraft:redstone", min: 12, max: 32 }, { id: "minecraft:ender_pearl", min: 1, max: 4 },
      { id: "minecraft:slime_ball", min: 4, max: 12 }, { id: "minecraft:experience_bottle", min: 4, max: 12 },
      { id: "minecraft:iron_sword", min: 1, max: 1 }, { id: "minecraft:iron_pickaxe", min: 1, max: 1 },
      { id: "minecraft:iron_helmet", min: 1, max: 1 }, { id: "minecraft:iron_chestplate", min: 1, max: 1 },
      { id: "minecraft:iron_leggings", min: 1, max: 1 }, { id: "minecraft:iron_boots", min: 1, max: 1 },
      { id: "minecraft:book", min: 2, max: 8 }, { id: "minecraft:obsidian", min: 4, max: 12 },
      { id: "minecraft:amethyst_shard", min: 4, max: 12 }, { id: "minecraft:glowstone_dust", min: 8, max: 16 }
  ]},
  { 
    id: "rare", name: "Редкий", color: "§b", chance: 20, items: [
      { id: "minecraft:diamond_block", min: 1, max: 3 }, { id: "minecraft:enchanted_golden_apple", min: 1, max: 3 },
      { id: "minecraft:netherite_scrap", min: 2, max: 6 }, { id: "minecraft:emerald_block", min: 1, max: 2 },
      { id: "minecraft:totem_of_undying", min: 1, max: 1 }, { id: "minecraft:shulker_shell", min: 1, max: 3 },
      { id: "minecraft:nether_star", min: 1, max: 1 }, { id: "minecraft:trident", min: 1, max: 1 },
      { id: "minecraft:heart_of_the_sea", min: 1, max: 1 }, { id: "minecraft:nautilus_shell", min: 2, max: 6 },
      { id: "minecraft:diamond_sword", min: 1, max: 1 }, { id: "minecraft:diamond_pickaxe", min: 1, max: 1 },
      { id: "minecraft:diamond_helmet", min: 1, max: 1 }, { id: "minecraft:diamond_chestplate", min: 1, max: 1 },
      { id: "minecraft:diamond_leggings", min: 1, max: 1 }, { id: "minecraft:diamond_boots", min: 1, max: 1 },
      { id: "minecraft:ender_eye", min: 2, max: 6 }, { id: "minecraft:blaze_rod", min: 4, max: 12 },
      { id: "minecraft:ghast_tear", min: 2, max: 6 }, { id: "minecraft:phantom_membrane", min: 4, max: 8 }
  ]},
  { 
    id: "legendary", name: "Легендарный", color: "§6", chance: 15, items: [
      { id: "minecraft:netherite_ingot", min: 2, max: 6 }, { id: "minecraft:enchanted_golden_apple", min: 4, max: 10 },
      { id: "minecraft:diamond_block", min: 4, max: 10 }, { id: "minecraft:netherite_block", min: 1, max: 2 },
      { id: "minecraft:elytra", min: 1, max: 1 }, { id: "minecraft:nether_star", min: 1, max: 2 },
      { id: "minecraft:totem_of_undying", min: 2, max: 4 }, { id: "minecraft:dragon_breath", min: 4, max: 12 },
      { id: "minecraft:beacon", min: 1, max: 1 }, { id: "minecraft:conduit", min: 1, max: 1 },
      { id: "minecraft:enchanted_book", min: 1, max: 2 }, { id: "minecraft:ancient_debris", min: 2, max: 6 },
      { id: "minecraft:netherite_helmet", min: 1, max: 1 }, { id: "minecraft:netherite_chestplate", min: 1, max: 1 },
      { id: "minecraft:netherite_leggings", min: 1, max: 1 }, { id: "minecraft:netherite_boots", min: 1, max: 1 },
      { id: "minecraft:shulker_box", min: 1, max: 2 }, { id: "minecraft:end_crystal", min: 2, max: 4 },
      { id: "minecraft:dragon_head", min: 1, max: 1 }, { id: "minecraft:music_disc_pigstep", min: 1, max: 1 }
  ]},
  { 
    id: "mythic", name: "Мифический", color: "§d", chance: 15, items: [
      // Полный сет незерита (броня)
      { id: "minecraft:netherite_helmet", min: 1, max: 1 }, { id: "minecraft:netherite_chestplate", min: 1, max: 1 },
      { id: "minecraft:netherite_leggings", min: 1, max: 1 }, { id: "minecraft:netherite_boots", min: 1, max: 1 },
      // Незеритовые инструменты
      { id: "minecraft:netherite_sword", min: 1, max: 1 }, { id: "minecraft:netherite_pickaxe", min: 1, max: 1 },
      { id: "minecraft:netherite_axe", min: 1, max: 1 },
      // Золотые яблоки и зелья
      { id: "minecraft:golden_apple", min: 16, max: 16 },
      { id: "minecraft:potion", min: 1, max: 1 }, // Зелье силы (по умолчанию)
      { id: "minecraft:potion", min: 1, max: 1 }, // Зелье скорости (по умолчанию)
      // Прочее
      { id: "minecraft:netherite_block", min: 2, max: 4 }, { id: "minecraft:enchanted_golden_apple", min: 8, max: 16 },
      { id: "minecraft:totem_of_undying", min: 2, max: 4 }, { id: "minecraft:beacon", min: 1, max: 2 },
      { id: "minecraft:elytra", min: 1, max: 2 }, { id: "minecraft:shulker_box", min: 2, max: 4 },
      { id: "minecraft:dragon_egg", min: 1, max: 1 }, { id: "minecraft:nether_star", min: 2, max: 5 }
  ]}
];

const protectedChests = new Set();

function getRandomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function pickRarity() {
  let roll = Math.random() * 100;
  for (const rarity of RARITIES) { roll -= rarity.chance; if (roll <= 0) return rarity; }
  return RARITIES[0];
}

function fillChest(block, rarity) {
  const container = block.getComponent("inventory")?.container;
  if (!container) return;
  
  for (let i = 0; i < 27; i++) container.setItem(i, undefined);
  
  let availableSlots = Array.from({length: 27}, (_, i) => i);
  for (let i = availableSlots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [availableSlots[i], availableSlots[j]] = [availableSlots[j], availableSlots[i]];
  }
  
  const itemsToFill = rarity.items.sort(() => 0.5 - Math.random()).slice(0, Math.floor(rarity.items.length * 0.6));
  
  for (const itemDef of itemsToFill) {
    if (availableSlots.length === 0) break;
    const amount = getRandomInt(itemDef.min, itemDef.max);
    const slot = availableSlots.pop();
    try { 
        const item = new ItemStack(itemDef.id, amount);
        
        // === УНИКАЛЬНАЯ ЛОГИКА ДЛЯ БУЛАВЫ (MACE) ===
        // Если это мифический сундук и нам выпал шанс на булаву (1.5%)
        if (rarity.id === "mythic" && Math.random() < 0.015) {
            // Проверяем, существует ли булава в этой версии игры
            const maceItem = new ItemStack("minecraft:mace", 1);
            if (maceItem) {
                maceItem.nameTag = "§dБулава Мифического Сундука";
                
                // С 50% шансом добавляем зачарование (имитация)
                if (Math.random() < 0.5) {
                    maceItem.nameTag = "§5Зачарованная Булава";
                    maceItem.setLore(["§7В ней чувствуется сила ветра..."]);
                }
                
                container.setItem(slot, maceItem);
                
                // Добавляем ветряные заряды рядом (если есть слоты)
                if (availableSlots.length > 0) {
                    const windSlot = availableSlots.pop();
                    try {
                        container.setItem(windSlot, new ItemStack("minecraft:wind_charge", 16));
                    } catch(e) {} // Если ветряных зарядов нет в версии, пропускаем
                }
                
                // Отправляем всем сообщение, что выпала имба!
                world.sendMessage("§d[Таинственный Сундук] §eКому-то невероятно повезло! В мифическом сундуке выпала Булава!");
                continue; // Пропускаем обычную логику для этого слота
            }
        }
        
        container.setItem(slot, item); 
    } catch (e) {}
  }
}

// ==================== СПАВН СУНДУКА НА ПЛАТФОРМЕ ====================
function spawnMysteriousChest() {
  const overworld = world.getDimension("overworld");
  const rarity = pickRarity();
  
  const angle = Math.random() * Math.PI * 2;
  const distance = getRandomInt(MIN_DISTANCE, MAX_DISTANCE);
  const x = Math.floor(Math.cos(angle) * distance);
  const z = Math.floor(Math.sin(angle) * distance);
  const y = 100;

  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const platformBlock = overworld.getBlock({ x: x + dx, y: y - 1, z: z + dz });
      if (platformBlock) platformBlock.setType("minecraft:stone");
    }
  }

  const chestBlock = overworld.getBlock({ x, y, z });
  if (!chestBlock) return;

  chestBlock.setType("minecraft:chest");
  protectedChests.add(`${x},${y},${z}`);

  system.run(() => {
    const placedChest = overworld.getBlock({ x, y, z });
    if (placedChest && placedChest.typeId === "minecraft:chest") fillChest(placedChest, rarity);
  });

  world.sendMessage(`${rarity.color}[Таинственный Сундук] ${rarity.name} сундук появился на координатах: X=${x}, Y=${y}, Z=${z}`);
}

// ==================== 1. ПРИВЕТСТВИЕ ====================
world.afterEvents.playerSpawn.subscribe((eventData) => {
    const player = eventData.player;
    if (eventData.initialSpawn) {
        player.addTag("admin"); 
        player.sendMessage("§a[Система] Мод «Таинственный Сундук» загружен!");
        player.sendMessage("§eЧтобы запустить событие, поставь §bАлмазный Блок§e (КД: 5 минут).");
    }
});

// ==================== 2. ЗАПУСК ПРИ ПОСТАНОВКЕ БЛОКА ====================
world.afterEvents.playerPlaceBlock.subscribe((eventData) => {
    const player = eventData.player;
    const block = eventData.block;
    
    if (block.typeId === "minecraft:diamond_block") {
        block.setType("minecraft:air"); 

        if (!player.hasTag("admin")) {
            player.sendMessage("§cУ тебя нет прав для запуска события.");
            return;
        }

        const currentTime = system.currentTick;
        const lastUse = playerCooldowns.get(player.id) || 0;
        
        if (currentTime - lastUse < COOLDOWN_TICKS) {
            const timeLeft = Math.ceil((COOLDOWN_TICKS - (currentTime - lastUse)) / 20);
            player.sendMessage(`§cПодожди ещё ${timeLeft} секунд!`);
            return;
        }

        playerCooldowns.set(player.id, currentTime);
        player.sendMessage("§aВы поставили Алмазный Блок. Событие запущено!");
        
        system.run(() => {
            spawnMysteriousChest();
        });
    }
});

// ==================== 3. Защита от разрушения сундука ====================
world.beforeEvents.playerBreakBlock.subscribe((eventData) => {
  const { block } = eventData;
  if (protectedChests.has(`${block.x},${block.y},${block.z}`)) {
      eventData.cancel = true;
      eventData.player.sendMessage("§cЭтот сундук нельзя сломать!");
  }
});

// ==================== 4. Автоматический таймер ====================
system.runInterval(() => { spawnMysteriousChest(); }, EVENT_INTERVAL_TICKS);
