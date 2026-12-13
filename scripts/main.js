import { world, system, ItemStack } from "@minecraft/server";

world.afterEvents.playerSpawn.subscribe((eventData) => {
    if (eventData.initialSpawn) {
        const player = eventData.player;
        
        // Выдаем тег АВТОМАТИЧЕСКИ при входе
        player.addTag("admin");
        
        player.sendMessage("§a[ТЕСТ] Мод загружен.");
        player.sendMessage("§eТебе автоматически выдан тег admin.");
        
        // Проверяем, видит ли скрипт, что ты ОП
        if (player.isOp()) {
            player.sendMessage("§a[ТЕСТ] Скрипт видит, что ты ОП (Оператор).");
        } else {
            player.sendMessage("§c[ТЕСТ] Скрипт НЕ видит, что ты ОП. Напиши /op <твой_ник> в консоли Aternos.");
        }
    }
});

world.afterEvents.playerBreakBlock.subscribe((eventData) => {
    const player = eventData.player;
    const block = eventData.block;
    
    // Ловим ЛЮБОЙ сломанный блок
    player.sendMessage("§7[Дебаг] Ты сломал блок: " + block.typeId);

    if (block.typeId === "minecraft:diamond_block") {
        // Проверяем тег
        if (player.hasTag("admin")) {
            player.sendMessage("§a[УСПЕХ] Блок разрушен, тег есть! Спавню сундук под ногами.");
            
            const x = Math.floor(player.location.x);
            const y = Math.floor(player.location.y) - 1;
            const z = Math.floor(player.location.z);
            const chestBlock = world.getDimension("overworld").getBlock({ x, y, z });
            
            if (chestBlock) {
                chestBlock.setType("minecraft:chest");
            }
        } else {
            player.sendMessage("§c[ОШИБКА] Тег 'admin' не найден.");
        }
    }
});
