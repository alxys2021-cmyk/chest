import { world, system, CommandPermissionLevel, CustomCommandStatus, ItemStack } from "@minecraft/server";

// ==================== Конфигурация ====================
const EVENT_INTERVAL_TICKS = 30 * 60 * 20;
const MIN_DISTANCE = 5000;
const MAX_DISTANCE = 10000;

// Расширенные списки предметов для каждой редкости
const RARITIES = [
  {
    id: "common",
    name: "Обычный",
    color: "§f",
    chance: 30,
    items: [
      { id: "minecraft:iron_ingot", min: 4, max: 16 },
      { id: "minecraft:gold_ingot", min: 2, max: 10 },
      { id: "minecraft:coal", min: 8, max: 24 },
      { id: "minecraft:bread", min: 6, max: 16 },
      { id: "minecraft:apple", min: 4, max: 12 },
      { id: "minecraft:oak_log", min: 8, max: 20 },
      { id: "minecraft:cobblestone", min: 16, max: 32 },
      { id: "minecraft:leather", min: 4, max: 10 },
      { id: "minecraft:string", min: 4, max: 12 },
      { id: "minecraft:bone", min: 4, max: 10 }
    ]
  },
  {
    id: "uncommon",
    name: "Необычный",
    color: "§a",
    chance: 20,
    items: [
      { id: "minecraft:diamond", min: 2, max: 8 },
      { id: "minecraft:emerald", min: 3, max: 12 },
      { id: "minecraft:golden_apple", min: 1, max: 4 },
      { id: "minecraft:iron_block", min: 1, max: 3 },
      { id: "minecraft:gold_block", min: 1, max: 2 },
      { id: "minecraft:lapis_lazuli", min: 8, max: 24 },
      { id: "minecraft:redstone", min: 12, max: 32 },
      { id: "minecraft:ender_pearl", min: 1, max: 4 },
      { id: "minecraft:slime_ball", min: 4, max: 12 },
      { id: "minecraft:experience_bottle", min: 4, max: 12 }
    ]
  },
  {
    id: "rare",
    name: "Редкий",
    color: "§b",
    chance: 20,
    items: [
      { id: "minecraft:diamond_block", min: 1, max: 3 },
      { id: "minecraft:enchanted_golden_apple", min: 1, max: 3 },
      { id: "minecraft:netherite_scrap", min: 2, max: 6 },
      { id: "minecraft:emerald_block", min: 1, max: 2 },
      { id: "minecraft:totem_of_undying", min: 1, max: 1 },
      { id: "minecraft:shulker_shell", min: 1, max: 3 },
      { id: "minecraft:nether_star", min: 1, max: 1 },
      { id: "minecraft:trident", min: 1, max: 1 },
      { id: "minecraft:heart_of_the_sea", min: 1, max: 1 },
      { id: "minecraft:nautilus_shell", min: 2, max: 6 }
    ]
  },
  {
    id: "legendary",
    name: "Легендарный",
    color: "§6",
    chance: 15,
    items: [
      { id: "minecraft:netherite_ingot", min: 2, max: 6 },
      { id: "minecraft:enchanted_golden_apple", min: 4, max: 10 },
      { id: "minecraft:diamond_block", min: 4, max: 10 },
      { id: "minecraft:netherite_block", min: 1, max: 2 },
      { id: "minecraft:elytra", min: 1, max: 1 },
      { id: "minecraft:nether_star", min: 1, max: 2 },
      { id: "minecraft:totem_of_undying", min: 2, max: 4 },
      { id: "minecraft:dragon_breath", min: 4, max: 12 },
      { id: "minecraft:beacon", min: 1, max: 1 },
      { id: "minecraft:conduit", min: 1, max: 1 }
    ]
  },
  {
    id: "mythic",
    name: "Мифический",
    color: "§d",
    chance: 15,
    items: [
      { id: "minecraft:netherite_block", min: 3, max: 8 },
      { id: "minecraft:enchanted_golden_apple", min: 12, max: 24 },
      { id: "minecraft:elytra", min: 1, max: 3 },
      { id: "minecraft:nether_star", min: 2, max: 5 },
      { id: "minecraft:totem_of_undying", min: 4, max: 8 },
      { id: "minecraft:beacon", min: 2, max: 4 },
      { id: "minecraft:dragon_egg", min: 1, max: 1 },
      { id: "minecraft:enchanted_book", min: 4, max: 8 },
      { id: "minecraft:budding_amethyst", min: 2, max: 6 },
      { id: "minecraft:echo_shard", min: 8, max: 16 },
      { id: "minecraft:recovery_compass", min: 1, max: 2 }
    ]
  }
];

// ==================== Вспомогательные функции ====================
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRarity() {
  const totalWeight = RARITIES.reduce((sum, r) => sum + r.chance, 0);
  let roll = Math.random() * totalWeight;
  for (const rarity of RARITIES) {
    roll -= rarity.chance;
    if (roll <= 0) return rarity;
  }
  return RARITIES[0];
}

// Заполнение сундука: предметы размещаются в случайных слотах
function fillChest(block, rarity) {
  const container = block.getComponent("inventory")?.container;
  if (!container) return;

  // Очистка всех слотов
  for (let i = 0; i < 27; i++) {
    container.setItem(i, undefined);
  }

  // Собираем все возможные слоты
  const availableSlots = [];
  for (let i = 0; i < 27; i++) {
    availableSlots.push(i);
  }

  // Перемешиваем слоты (Fisher-Yates)
  for (let i = availableSlots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [availableSlots[i], availableSlots[j]] = [availableSlots[j], availableSlots[i]];
  }

  // Для каждого предмета из редкости берём случайный слот из перемешанного списка
  for (const itemDef of rarity.items) {
    if (availableSlots.length === 0) break; // Слотов больше нет

    const amount = getRandomInt(itemDef.min, itemDef.max);
    const slot = availableSlots.pop();
    try {
      container.setItem(slot, new ItemStack(itemDef.id, amount));
    } catch (e) {
      // Если предмет недоступен в данной версии — пропускаем
    }
  }
}

// ==================== Основная логика спавна ====================
function spawnMysteriousChest() {
  const overworld = world.getDimension("overworld");
  const rarity = pickRarity();

  const angle = Math.random() * Math.PI * 2;
  const distance = getRandomInt(MIN_DISTANCE, MAX_DISTANCE);
  const x = Math.floor(Math.cos(angle) * distance);
  const z = Math.floor(Math.sin(angle) * distance);

  let y = 100;
  for (let scanY = 100; scanY >= 0; scanY--) {
    const blockBelow = overworld.getBlock({ x, y: scanY - 1, z });
    const blockAt = overworld.getBlock({ x, y: scanY, z });
    const blockAbove = overworld.getBlock({ x, y: scanY + 1, z });
    if (blockBelow && blockAt && blockAbove) {
      if (blockBelow.typeId !== "minecraft:air" &&
          blockAt.typeId === "minecraft:air" &&
          blockAbove.typeId === "minecraft:air") {
        y = scanY;
        break;
      }
    }
  }

  const chestBlock = overworld.getBlock({ x, y, z });
  if (!chestBlock) return;

  chestBlock.setType("minecraft:chest");

  system.run(() => {
    const placedChest = overworld.getBlock({ x, y, z });
    if (placedChest && placedChest.typeId === "minecraft:chest") {
      fillChest(placedChest, rarity);
    }
  });

  const message = `${rarity.color}[Таинственный Сундук] ${rarity.name} сундук появился на координатах: X=${x}, Y=${y}, Z=${z}`;
  world.sendMessage(message);

  return { x, y, z, rarity };
}

// ==================== Защита от разрушения сундука ====================
// Храним координаты активных сундуков в Set (строки вида "x,y,z")
const protectedChests = new Set();

// Вспомогательная функция для добавления в защиту
function addProtectedChest(x, y, z) {
  protectedChests.add(`${x},${y},${z}`);
}

// Вспомогательная функция для удаления из защиты (если нужно)
function removeProtectedChest(x, y, z) {
  protectedChests.delete(`${x},${y},${z}`);
}

// Подписка на событие разрушения блока
world.beforeEvents.playerBreakBlock.subscribe((eventData) => {
  const { block } = eventData;
  const key = `${block.x},${block.y},${block.z}`;
  if (protectedChests.has(key)) {
    eventData.cancel = true;
    // Опционально: отправить сообщение игроку
    // eventData.player.sendMessage("§cЭтот сундук нельзя сломать!");
  }
});

// ==================== Регистрация команды ====================
system.beforeEvents.startup.subscribe((init) => {
  init.customCommandRegistry.registerCommand(
    {
      name: "event:start",
      description: "Запустить событие Таинственный Сундук",
      permissionLevel: CommandPermissionLevel.Admin,
      mandatoryParameters: [
        { name: "subcommand", type: 3 }
      ]
    },
    (origin, subcommand) => {
      if (subcommand !== "sunduc") {
        return { status: CustomCommandStatus.Failure, message: "Использование: /event:start sunduc" };
      }
      system.run(() => {
        spawnMysteriousChest();
      });
      return { status: CustomCommandStatus.Success, message: "§eСобытие Таинственный Сундук запущено!" };
    }
  );
});

// ==================== Автоматический таймер ====================
system.runInterval(() => {
  spawnMysteriousChest();
}, EVENT_INTERVAL_TICKS);

world.sendMessage("§a[Система] Таинственный Сундук активирован. Сундук будет появляться каждые 30 минут.");
