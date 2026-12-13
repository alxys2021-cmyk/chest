import { world, system, ItemStack } from "@minecraft/server";

// ==================== Конфигурация ====================
const EVENT_INTERVAL_TICKS = 30 * 60 * 20; // 30 минут (авто-запуск)
const COOLDOWN_TICKS = 5 * 60 * 20; // 5 минут (КД для ручного запуска)
const MIN_DISTANCE = 0;    
const MAX_DISTANCE = 5000; 

// Хранилище времени последнего запуска для каждого игрока
const playerCooldowns = new Map();

const RARITIES = [
  { id: "common", name: "Обычный", color: "§f", chance: 30, items: [
      { id: "minecraft:iron_ingot", min: 4, max: 16 }, { id: "minecraft:gold_ingot", min: 2, max: 10 },
      { id: "minecraft:coal", min: 8, max: 24 }, { id: "minecraft:bread", min: 6, max: 16 },
      { id: "minecraft:apple", min: 4, max: 12 }, { id: "minecraft:oak_log", min: 8, max: 20 },
      { id: "minecraft:cobblestone", min: 16, max: 32 }, { id: "minecraft:leather", min: 4, max: 10 },
      { id: "minecraft:string", min: 4, max: 12 }, { id: "minecraft:bone", min: 4, max: 10 }
  ]},
  { id: "uncommon", name: "Необычный", color: "§a", chance: 20, items: [
      { id: "minecraft:diamond", min: 2, max: 8 }, { id: "minecraft:emerald", min: 3, max: 12 },
      { id: "minecraft:golden_apple", min: 1, max: 4 }, { id: "minecraft:iron_block", min: 1, max: 3 },
      { id: "minecraft:gold_block", min: 1, max: 2 }, { id: "minecraft:lapis_lazuli", min: 8, max: 24 },
      { id: "minecraft:redstone", min: 12, max: 32 }, { id: "minecraft:ender_pearl", min: 1, max: 4 },
      { id: "minecraft:slime_ball", min: 4, max: 12 }, { id: "minecraft:experience_bottle", min: 4, max: 12 }
  ]},
  { id: "rare", name: "Редкий", color: "§b", chance: 20, items: [
      { id: "minecraft:diamond_block", min: 1, max: 3 }, { id: "minecraft:enchanted_golden_apple", min: 1, max: 3 },
      { id: "minecraft:netherite_scrap", min: 2, max: 6 }, { id: "minecraft:emerald_block", min: 1, max: 2 },
      { id: "minecraft:totem_of_undying", min: 1, max: 1 }, { id: "minecraft:shulker_shell", min: 1, max: 3 },
      { id: "minecraft:nether_star", min: 1, max: 1 }, { id: "minecraft:trident", min: 1, max: 1 },
      { id: "minecraft:heart_of_the_sea", min: 1, max: 1 }, { id: "minecraft:nautilus_shell", min: 2, max: 6 }
  ]},
  { id: "legendary", name: "Легендарный", color: "§6", chance: 15, items: [
      { id: "minecraft:netherite_ingot", min: 2, max: 6 }, { id: "minecraft:enchanted_golden_apple", min: 4, max: 10 },
      { id: "minecraft:diamond_block", min: 4, max: 10 }, { id: "minecraft:netherite_block", min: 1, max: 2 },
      { id: "minecraft:elytra", min: 1, max: 1 }, { id: "minecraft:nether_star", min: 1, max: 2 },
      { id: "minecraft:totem_of_undying", min: 2, max: 4 }, { id: "minecraft:dragon_breath", min: 4, max: 12 },
      { id: "minecraft:beacon", min: 1, max: 1 }, { id: "minecraft:conduit", min: 1, max: 1 }
  ]},
  { id: "mythic", name: "Мифический", color: "§d", chance: 15, items: [
      { id: "minecraft:netherite_block", min: 3, max: 8 }, { id: "minecraft:enchanted_golden_apple", min: 12, max: 24 },
      { id: "minecraft:elytra", min: 1, max: 3 }, { id: "minecraft:nether_star", min: 2, max: 5 },
      { id: "minecraft:totem_of_undying", min: 4, max: 8 }, { id: "minecraft:beacon", min: 2, max: 4 },
      { id: "minecraft:dragon_egg", min: 1, max: 1 }, { id: "minecraft:enchanted_book", min: 4, max: 8 },
      { id: "minecraft:budding_amethyst", min: 2, max: 6 }, { id: "minecraft:echo_shard", min: 8, max: 16 },
      { id: "minecraft:recovery_compass", min: 1, max: 2 }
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
  
  for (const itemDef of rarity.items) {
    if (availableSlots.length === 0) break;
    const amount = getRandomInt(itemDef.min, itemDef.max);
    const slot = availableSlots.pop();
    try { container.setItem(slot, new ItemStack(itemDef.id, amount)); } catch (e) {}
  }
}

// ==================== СПАВН СУНДУКА ====================
function spawnMysteriousChest() {
  const overworld = world.getDimension("overworld");
  const rarity = pickRarity();
  
  const angle = Math.random() * Math.PI * 2;
  const distance = getRandomInt(MIN_DISTANCE, MAX_DISTANCE);
  const x = Math.floor(Math.cos(angle) * distance);
  const z = Math.floor(Math.sin(angle) * distance);
  const y = 100;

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
        player.addTag("admin"); // Автоматически выдаем тег
        player.sendMessage("§a[Система] Мод «Таинственный Сундук» загружен!");
        player.sendMessage("§eЧтобы запустить событие, поставь §bАлмазный Блок§e (КД: 5 минут).");
    }
});

// ==================== 2. ЗАПУСК ПРИ ПОСТАНОВКЕ БЛОКА (С КД) ====================
world.afterEvents.playerPlaceBlock.subscribe((eventData) => {
    const player = eventData.player;
    const block = eventData.block;
    
    // Если игрок поставил алмазный блок
    if (block.typeId === "minecraft:diamond_block") {
        
        // 1. Удаляем блок, чтобы он не мешал
        block.setType("minecraft:air");

        // 2. Проверяем тег
        if (!player.hasTag("admin")) {
            player.sendMessage("§cУ тебя нет прав для запуска события.");
            return;
        }

        // 3. Проверяем КД (перезарядку)
        const currentTime = system.currentTick;
        const lastUse = playerCooldowns.get(player.id) || 0;
        
        if (currentTime - lastUse < COOLDOWN_TICKS) {
            const timeLeft = Math.ceil((COOLDOWN_TICKS - (currentTime - lastUse)) / 20);
            player.sendMessage(`§cПодожди ещё ${timeLeft} секунд, чтобы запустить событие снова!`);
            return;
        }

        // 4. Все проверки пройдены — запускаем!
        playerCooldowns.set(player.id, currentTime);
        player.sendMessage("§aВы поставили Алмазный Блок. Событие запущено!");
        spawnMysteriousChest();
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
