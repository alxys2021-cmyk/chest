import { world, system, ItemStack } from "@minecraft/server";

// Выдаем тег и пишем в чат при входе
world.afterEvents.playerSpawn.subscribe((eventData) => {
    const player = eventData.player;
    if (eventData.initialSpawn) {
        player.addTag("admin");
        player.sendMessage("§a[ТЕСТ] Мод загружен. Тег admin выдан автоматически.");
    }
});

// Ловим ломание блока
world.afterEvents.playerBreakBlock.subscribe((eventData) => {
    const player = eventData.player;
    const block = eventData.block;
    
    // Пишем, ЧТО именно ты сломал
    player.sendMessage("§7[ДЕБАГ] Ты сломал: " + block.typeId);

    if (block.typeId === "minecraft:diamond_block") {
        player.sendMessage("§a[УСПЕХ] Это алмазный блок! Проверяю тег...");
        
        if (player.hasTag("admin")) {
            player.sendMessage("§a[УСПЕХ] Тег есть! Сундук сейчас появится.");
            
            const x = Math.floor(player.location.x);
            const y = Math.floor(player.location.y) + 2; // Ставим на 2 блока выше тебя
            const z = Math.floor(player.location.z);
            
            const chestBlock = world.getDimension("overworld").getBlock({ x, y, z });
            if (chestBlock) {
                chestBlock.setType("minecraft:chest");
                player.sendMessage("§a[УСПЕХ] Сундук поставлен в воздухе над тобой!");
            }
        }
    }
});
