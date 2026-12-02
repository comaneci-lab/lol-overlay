const PLAYER_RUNES_ALLOWED_GAME_MODES = ["CLASSIC", "PRACTICETOOL", "SPECTATOR"];
const PLAYER_RUNES_METADATA_URL = "/runes";
const PLAYER_RUNES_SHARDS_METADATA_URL = "/perks";
const PLAYER_RUNES_DISPLAY_DURATION = 10000;
const PLAYER_RUNE_STAT_SHARDS = {
    5001: { name: "体力自動増加", icon: "StatModsHealthScalingIcon.png" },
    5002: { name: "物理防御", icon: "StatModsArmorIcon.png" },
    5003: { name: "魔法防御", icon: "StatModsMagicResIcon.png" },
    5005: { name: "攻撃速度", icon: "StatModsAttackSpeedIcon.png" },
    5007: { name: "スキルヘイスト", icon: "StatModsCDRScalingIcon.png" },
    5008: { name: "アダプティブフォース", icon: "StatModsAdaptiveForceIcon.png" },
    5010: { name: "移動速度", icon: "StatModsMovementSpeedIcon.png" },
    5011: { name: "体力", icon: "StatModsHealthPlusIcon.png" },
    5013: { name: "行動妨害耐性", icon: "StatModsTenacityIcon.png" }
};
const PLAYER_RUNE_STAT_SHARDS_BY_DESCRIPTION = {
    StatModHealthScaling: PLAYER_RUNE_STAT_SHARDS[5001],
    StatModHealth: {
        name: "体力",
        icon: "StatModsHealthScalingIcon.png"
    }
};

const playerRunesCanvas = document.getElementById("overlay-canvas");
let playerRunesPollTimer = null;
let playerRunesUpdateInProgress = false;
let playerRunesShown = false;
let shardMetadataCache = null;

/**
 * Community Dragon から全シャード情報を取得・キャッシュ
 */
async function loadShardMetadata() {
  if (shardMetadataCache !== null) {
    return shardMetadataCache;
  }
  
  try {
    const response = await fetch(PLAYER_RUNES_SHARDS_METADATA_URL, { cache: "no-store" });
    if (!response.ok) {
      console.warn('Failed to load shard metadata:', response.status);
      return null;
    }
    
    const result = await response.json();
    if (!result.ok || !Array.isArray(result.data)) {
      console.warn('Invalid shard metadata format');
      return null;
    }
    
    // ID → シャード情報のマップを構築
    shardMetadataCache = {};
    for (const shard of result.data) {
      shardMetadataCache[shard.id] = shard;
    }
    
    console.log('Shard metadata loaded:', Object.keys(shardMetadataCache).length, 'shards');
    return shardMetadataCache;
  } catch (error) {
    console.error('Error loading shard metadata:', error);
    return null;
  }
}

function createPlayerRuneImage(iconPath, name, className = "") {
    const image = document.createElement("img");
    image.className = className;
    image.src = `../assets/${iconPath}`;
    image.alt = name;
    image.title = name;
    return image;
}

function createPlayerRuneSection(title, tree, runes, runeMetadata, keystone = null) {
    const section = document.createElement("section");
    section.className = "player-runes-section";

    const heading = document.createElement("h2");
    heading.className = "player-runes-heading";
    if (tree?.icon) {
        heading.appendChild(createPlayerRuneImage(tree.icon, tree.displayName, "player-runes-tree-icon"));
    }
    const headingText = document.createElement("span");
    headingText.textContent = `${title}ルーン - ${tree?.displayName ?? "ルーン"}`;
    heading.appendChild(headingText);
    section.appendChild(heading);

    const runeList = document.createElement("div");
    runeList.className = "player-runes-list";
    if (keystone) {
        const metadata = runeMetadata.get(Number(keystone.id));
        const item = document.createElement("div");
        item.className = "player-runes-item player-runes-keystone";
        const name = keystone.displayName ?? metadata?.name ?? `Rune ${keystone.id}`;
        if (metadata?.icon) {
            item.appendChild(createPlayerRuneImage(
                metadata.icon,
                name,
                "player-runes-keystone-icon"
            ));
        }
        const label = document.createElement("span");
        label.textContent = name;
        item.appendChild(label);
        runeList.appendChild(item);
    }

    for (const rune of runes) {
        const metadata = runeMetadata.get(Number(rune.id));
        if (keystone && Number(rune.id) === Number(keystone.id)) continue;

        const item = document.createElement("div");
        item.className = "player-runes-item";
        const name = rune.displayName ?? metadata?.name ?? `Rune ${rune.id}`;

        if (metadata?.icon) {
            item.appendChild(createPlayerRuneImage(metadata.icon, name, "player-runes-icon"));
        }
        const label = document.createElement("span");
        label.textContent = name;
        item.appendChild(label);
        runeList.appendChild(item);
    }
    section.appendChild(runeList);
    return section;
}

function createPlayerRuneShardsSection(statRunes, shardMap = null) {
    const section = document.createElement("section");
    section.className = "player-runes-shards";

    const shardList = document.createElement("div");
    shardList.className = "player-runes-shard-list";
    for (const shard of statRunes) {
        const description = String(shard.rawDescription ?? "").replace(/^perk_tooltip_/, "");
        
        // 1. 動的取得した ID マップで検索（Primary）
        let metadata = shardMap?.[shard.id];
        
        // 2. Fallback: rawDescription ベース
        if (!metadata && description) {
            metadata = PLAYER_RUNE_STAT_SHARDS_BY_DESCRIPTION[description];
        }
        
        // 3. 最終Fallback: ハードコード ID マップ
        if (!metadata) {
            metadata = PLAYER_RUNE_STAT_SHARDS[Number(shard.id)];
        }
        
        const item = document.createElement("div");
        item.className = "player-runes-item";

        if (metadata) {
            item.appendChild(createPlayerRuneImage(
                `perk-images/StatMods/${metadata.icon}`,
                metadata.name,
                "player-runes-icon"
            ));
        }
        const label = document.createElement("span");
        label.textContent = metadata?.name ?? shard.rawDescription ?? `Shard ${shard.id}`;
        item.appendChild(label);
        shardList.appendChild(item);
    }

    section.appendChild(shardList);
    return section;
}

function renderPlayerRunes(activePlayer, fullRunes, runeMetadata, runeTrees, shardMap = null) {
    playerRunesCanvas.replaceChildren();

    const card = document.createElement("div");
    card.className = "player-runes-card";

    if (activePlayer.championName) {
        const title = document.createElement("h1");
        title.className = "player-runes-title";
        title.textContent = activePlayer.championName;
        card.appendChild(title);
    }

    const primaryTree = fullRunes.primaryRuneTree;
    const secondaryTree = fullRunes.secondaryRuneTree;
    const generalRunes = Array.isArray(fullRunes.generalRunes) ? fullRunes.generalRunes : [];
    const primaryRunes = [];
    const secondaryRunes = [];

    for (const rune of generalRunes) {
        const metadata = runeMetadata.get(Number(rune.id));
        if (metadata?.treeId === Number(primaryTree?.id)) {
            primaryRunes.push(rune);
        } else if (metadata?.treeId === Number(secondaryTree?.id)) {
            secondaryRunes.push(rune);
        }
    }

    const keystone = fullRunes.keystone;
    const layout = document.createElement("div");
    layout.className = "player-runes-layout";

    const runeGroupHeading = document.createElement("h2");
    runeGroupHeading.className = "player-runes-group-heading";
    runeGroupHeading.textContent = "ルーン";
    layout.appendChild(runeGroupHeading);

    const shardGroupHeading = document.createElement("h2");
    shardGroupHeading.className = "player-runes-group-heading";
    shardGroupHeading.textContent = "シャード";
    layout.appendChild(shardGroupHeading);

    layout.appendChild(createPlayerRuneSection(
        "メイン",
        { ...primaryTree, icon: runeTrees.get(Number(primaryTree?.id))?.icon },
        primaryRunes,
        runeMetadata,
        keystone
    ));
    layout.appendChild(createPlayerRuneSection(
        "サブ",
        { ...secondaryTree, icon: runeTrees.get(Number(secondaryTree?.id))?.icon },
        secondaryRunes,
        runeMetadata
    ));
    if (Array.isArray(fullRunes.statRunes) && fullRunes.statRunes.length > 0) {
        layout.appendChild(createPlayerRuneShardsSection(fullRunes.statRunes, shardMap));
    }
    card.appendChild(layout);

    playerRunesCanvas.appendChild(card);
    playerRunesCanvas.hidden = false;
    window.setTimeout(() => {
        playerRunesCanvas.hidden = true;
        window.clearInterval(playerRunesPollTimer);
        playerRunesPollTimer = null;
    }, PLAYER_RUNES_DISPLAY_DURATION);
}

async function loadPlayerRuneMetadata() {
    const response = await fetch(PLAYER_RUNES_METADATA_URL, { cache: "no-store" });
    if (!response.ok) {
        throw new Error(`rune metadata request failed: status ${response.status}`);
    }

    const result = await response.json();
    if (!Array.isArray(result?.data)) {
        throw new Error("rune metadata response has an invalid format");
    }

    const runeMetadata = new Map();
    const runeTrees = new Map();
    for (const tree of result.data) {
        runeTrees.set(Number(tree.id), tree);
        for (const slot of tree.slots ?? []) {
            for (const rune of slot.runes ?? []) {
                runeMetadata.set(Number(rune.id), { ...rune, treeId: Number(tree.id) });
            }
        }
    }
    return { runeMetadata, runeTrees };
}

async function updatePlayerRunes() {
    if (playerRunesUpdateInProgress) return;
    playerRunesUpdateInProgress = true;

    try {
        const result = await fetchLiveGameData();
        const data = result?.data;
        if (result?.ok === true) {
            const allowed = isAllowedGameMode(data, PLAYER_RUNES_ALLOWED_GAME_MODES);
            playerRunesCanvas.classList.toggle("game-mode-disallowed", !allowed);
            if (!allowed) return;
        }
        if (playerRunesShown) return;
        if (result?.ok !== true || !isGameStarted(data)) {
            return;
        }

        const activePlayer = data.activePlayer;
        const fullRunes = activePlayer?.fullRunes;
        if (!activePlayer || !Array.isArray(fullRunes?.generalRunes) ||
            !fullRunes.primaryRuneTree || !fullRunes.secondaryRuneTree) {
            return;
        }

        const { runeMetadata, runeTrees } = await loadPlayerRuneMetadata();
        const shardMap = await loadShardMetadata();
        renderPlayerRunes(activePlayer, fullRunes, runeMetadata, runeTrees, shardMap);
        playerRunesShown = true;
    } catch (error) {
        console.error("failed to update player runes overlay", error);
    } finally {
        playerRunesUpdateInProgress = false;
    }
}

playerRunesCanvas.hidden = true;
updatePlayerRunes();
playerRunesPollTimer = window.setInterval(updatePlayerRunes, 1000);
