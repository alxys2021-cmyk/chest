import { world, system, ItemStack } from "@minecraft/server";

// Простая генерация сундука рядом с игроком
function spawnChest(player) {
    const overworld = world.getDimension("overworld");
    const x = Math.floor(player.location.x) + 2;
    const y = Math.floor(player.location.y);
    const z = Math.floor(player.location.z) + 2;
    
    const block = overworld.getBlock({ x, y, z });
    if (block) {
        block.setType("minecraft:chest");
        player.sendMessage("§a[ТЕСТ] Сундук появился на " + x + ", " + y + ", " + z);
        
        // Заполняем сундук алмазами
        system.run(() => {
            const container = block.getComponent("inventory")?.container;
            if (container) {
                container.setItem(13, new ItemStack("minecraft:diamond", 64));
            }
        });
    } else {
        player.sendMessage("§c[ТЕСТ] Не удалось поставить сундук (блок занят или пустота).");
    }
}

// 1. Приветствие
world.afterEvents.playerSpawn.subscribe((eventData) => {
    if (eventData.initialSpawn) {
        eventData.player.sendMessage("§e[ТЕСТ] Мод работает! Сломай ЛЮБОЙ блок, чтобы появился сундук.");
    }
});

// 2. Ловим разрушение блока
world.afterEvents.playerBreakBlock.subscribe((eventData) => {
    const player = eventData.player;
    player.sendMessage("§e[ТЕСТ] Блок сломан, создаю сундук...");
    spawnChest(player);
});
