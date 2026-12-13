import { world, system, ItemStack } from "@minecraft/server";

// Простая генерация сундука рядом с игроком (тест)
function spawnChest(player) {
    const overworld = world.getDimension("overworld");
    const x = Math.floor(player.location.x) + 2;
    const y = Math.floor(player.location.y);
    const z = Math.floor(player.location.z) + 2;
    
    const block = overworld.getBlock({ x, y, z });
    if (block) {
        block.setType("minecraft:chest");
        player.sendMessage("§a[УСПЕХ] Сундук появился на " + x + ", " + y + ", " + z);
    }
}

// 1. Приветствие
world.afterEvents.playerSpawn.subscribe((eventData) => {
    if (eventData.initialSpawn) {
        eventData.player.sendMessage("§e[ТЕСТ] Мод загружен. Ударь по Алмазному Блоку рукой!");
    }
});

// 2. Ловим удар по блоку (до того, как он сломается)
world.afterEvents.playerBreakBlock.subscribe((eventData) => {
    const player = eventData.player;
    const block = eventData.block;
    
    player.sendMessage("§7[Дебаг] Ты сломал блок: " + block.typeId);

    if (block.typeId === "minecraft:diamond_block") {
        if (player.hasTag("admin")) {
            player.sendMessage("§a[ТЕСТ] Тег админа найден! Запускаю...");
            spawnChest(player);
        } else {
            player.sendMessage("§c[ТЕСТ] Тег 'admin' не найден!");
        }
    }
});
