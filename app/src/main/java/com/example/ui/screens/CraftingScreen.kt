package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.BatteryChargingFull
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Construction
import androidx.compose.material.icons.rounded.Hardware
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.CraftCategory
import com.example.model.CraftRecipe
import com.example.model.CraftingCatalog
import com.example.model.ItemId
import com.example.model.ItemKind
import com.example.model.ToolRole
import com.example.ui.GameUiState
import com.example.ui.components.CoinBadge
import com.example.ui.components.VsmartScreenHeader
import com.example.ui.theme.BerryViolet
import com.example.ui.theme.CoralPop
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.SkyAzure
import com.example.ui.theme.SunlitAmber

/**
 * Wide Horizontal (Landscape) Crafting Workshop, Smelting Forge & Blaster Assembly Lab.
 */
@Composable
fun CraftingScreen(
    state: GameUiState,
    onBack: () -> Unit,
    onCraft: (CraftRecipe) -> Unit,
    onEquipTool: (ItemId?) -> Unit
) {
    BackHandler { onBack() }

    var selectedCategory by remember { mutableStateOf(CraftCategory.TOOLS) }
    val filteredRecipes = remember(selectedCategory) {
        CraftingCatalog.recipes.filter { it.category == selectedCategory }
    }
    val ammoCount = state.bagItems[ItemId.ENERGY_CELL] ?: 0
    val keyResources = remember {
        listOf(
            ItemId.WOOD_LOG, ItemId.PLANKS, ItemId.STICK,
            ItemId.STONE, ItemId.COAL, ItemId.FLINT, ItemId.FIBER, ItemId.SAND,
            ItemId.RAW_IRON, ItemId.IRON_INGOT,
            ItemId.RAW_COPPER, ItemId.COPPER_INGOT,
            ItemId.RAW_GOLD, ItemId.GOLD_INGOT,
            ItemId.CRYSTAL_SHARD, ItemId.GLASS_PANE,
            ItemId.STEEL_PLATE, ItemId.WIRE_COIL, ItemId.GEAR_PART
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        VsmartScreenHeader(
            title = "Workshop & Forge",
            subtitle = "Mine ores, craft Minecraft tools & assemble high-level Blasters!",
            onBack = onBack,
            trailing = {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Surface(
                        shape = CircleShape,
                        color = Color(0xFF162235),
                        modifier = Modifier.border(1.5.dp, Color(0xFF3DF5E0), CircleShape)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        ) {
                            Icon(Icons.Rounded.Bolt, contentDescription = null, tint = Color(0xFF3DF5E0), modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(
                                text = "$ammoCount Ammo",
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp,
                                color = Color.White
                            )
                        }
                    }
                    CoinBadge(coins = state.coins)
                }
            }
        )

        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 12.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // LEFT SIDEBAR: Categories + Live Resource Bag
            Column(
                modifier = Modifier
                    .width(216.dp)
                    .fillMaxHeight(),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = MaterialTheme.colorScheme.surface,
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(18.dp))
                ) {
                    Column(
                        modifier = Modifier.padding(8.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        CraftCategory.entries.forEach { cat ->
                            val active = selectedCategory == cat
                            val catColor = when (cat) {
                                CraftCategory.SMELT -> Color(0xFFFF7A3D)
                                CraftCategory.TOOLS -> SkyAzure
                                CraftCategory.PARTS -> SunlitAmber
                                CraftCategory.BLASTERS -> BerryViolet
                                CraftCategory.AMMO -> Color(0xFF1BB8A8)
                                else -> MeadowEmerald
                            }
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = if (active) catColor else Color.Transparent,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { selectedCategory = cat }
                                    .testTag("craft_tab_${cat.name.lowercase()}")
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp)
                                ) {
                                    Icon(
                                        imageVector = categoryIcon(cat),
                                        contentDescription = cat.label,
                                        tint = if (active) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        text = cat.label,
                                        fontFamily = FredokaFontFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 13.sp,
                                        color = if (active) Color.White else MaterialTheme.colorScheme.onSurface
                                    )
                                }
                            }
                        }
                    }
                }

                // Compact live Resource Bag counter
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = MaterialTheme.colorScheme.surface,
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f)
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(18.dp))
                ) {
                    LazyColumn(
                        contentPadding = PaddingValues(10.dp),
                        verticalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        item {
                            Text(
                                text = "YOUR BAG",
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                        items(keyResources) { id ->
                            val qty = state.bagItems[id] ?: 0
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Box(
                                        modifier = Modifier
                                            .size(10.dp)
                                            .clip(CircleShape)
                                            .background(Color(id.accentColor or (0xFF shl 24)))
                                    )
                                    Spacer(Modifier.width(6.dp))
                                    Text(
                                        text = id.shortName,
                                        fontSize = 11.sp,
                                        color = if (qty > 0) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f),
                                        fontWeight = if (qty > 0) FontWeight.SemiBold else FontWeight.Normal
                                    )
                                }
                                Text(
                                    text = "$qty",
                                    fontFamily = FredokaFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                    color = if (qty > 0) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.45f)
                                )
                            }
                        }
                    }
                }
            }

            // RIGHT WIDE PANE: Blueprint Status + Recipe Cards Grid
            Column(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight(),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (selectedCategory == CraftCategory.PARTS || selectedCategory == CraftCategory.BLASTERS) {
                    BlasterBlueprintCard(bag = state.bagItems)
                }

                LazyVerticalGrid(
                    columns = GridCells.Adaptive(minSize = 250.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    contentPadding = PaddingValues(bottom = 12.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    items(filteredRecipes, key = { it.id }) { recipe ->
                        RecipeCard(
                            recipe = recipe,
                            bag = state.bagItems,
                            durability = state.toolDurability[recipe.output] ?: recipe.output.maxDurability,
                            isEquipped = state.equippedTool == recipe.output,
                            onCraft = { onCraft(recipe) },
                            onEquip = { onEquipTool(recipe.output) }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun BlasterBlueprintCard(bag: Map<ItemId, Int>) {
    val parts = remember {
        listOf(
            ItemId.BARREL_TUBE,
            ItemId.TRIGGER_SPRING,
            ItemId.POWER_BATTERY,
            ItemId.ENERGY_GRIP,
            ItemId.OPTICAL_SCOPE,
            ItemId.PLASMA_CORE
        )
    }
    val readyCount = parts.count { (bag[it] ?: 0) > 0 }
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = Color(0xFF1A2540),
        modifier = Modifier
            .fillMaxWidth()
            .border(1.5.dp, Color(0xFF3DF5E0).copy(alpha = 0.6f), RoundedCornerShape(18.dp))
    ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = "BLASTER EQUIPMENT BLUEPRINT",
                    fontFamily = FredokaFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp,
                    color = Color(0xFF3DF5E0)
                )
                Text(
                    text = "$readyCount / ${parts.size} Parts Ready",
                    fontFamily = FredokaFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 11.sp,
                    color = SunlitAmber
                )
            }
            LinearProgressIndicator(
                progress = { readyCount.toFloat() / parts.size },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(CircleShape),
                color = Color(0xFF3DF5E0),
                trackColor = Color.White.copy(alpha = 0.16f)
            )
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                items(parts) { p ->
                    val owned = (bag[p] ?: 0) > 0
                    Surface(
                        shape = CircleShape,
                        color = if (owned) MeadowEmerald.copy(alpha = 0.35f) else Color.White.copy(alpha = 0.10f),
                        modifier = Modifier.border(
                            1.dp,
                            if (owned) MeadowEmerald else Color.White.copy(alpha = 0.25f),
                            CircleShape
                        )
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp)
                        ) {
                            if (owned) {
                                Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = Color(0xFF5CF28D), modifier = Modifier.size(13.dp))
                                Spacer(Modifier.width(4.dp))
                            }
                            Text(
                                text = p.shortName,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (owned) Color.White else Color.White.copy(alpha = 0.65f)
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RecipeCard(
    recipe: CraftRecipe,
    bag: Map<ItemId, Int>,
    durability: Int,
    isEquipped: Boolean,
    onCraft: () -> Unit,
    onEquip: () -> Unit
) {
    val item = recipe.output
    val owned = bag[item] ?: 0
    val canCraft = recipe.ingredients.all { (id, needed) -> (bag[id] ?: 0) >= needed }
    val accent = Color(item.accentColor or (0xFF shl 24))

    Surface(
        shape = RoundedCornerShape(20.dp),
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 2.dp,
        modifier = Modifier
            .fillMaxWidth()
            .border(
                width = if (isEquipped) 2.5.dp else if (canCraft) 1.5.dp else 1.dp,
                color = if (isEquipped) MeadowEmerald else if (canCraft) accent else MaterialTheme.colorScheme.outline,
                shape = RoundedCornerShape(20.dp)
            )
    ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(accent.copy(alpha = 0.22f))
                        .border(1.5.dp, accent, RoundedCornerShape(14.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = itemIcon(item),
                        contentDescription = item.label,
                        tint = accent,
                        modifier = Modifier.size(24.dp)
                    )
                }
                Spacer(Modifier.width(10.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(
                            text = item.label,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        if (recipe.outputCount > 1) {
                            Text(
                                text = "x${recipe.outputCount}",
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                                color = SkyAzure
                            )
                        }
                    }
                    Text(
                        text = item.description,
                        fontSize = 11.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                if (owned > 0) {
                    Surface(shape = CircleShape, color = SkyAzure.copy(alpha = 0.16f)) {
                        Text(
                            text = "x$owned",
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp,
                            color = SkyAzure,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                        )
                    }
                }
            }

            // Ingredient requirements row
            LazyRow(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                items(recipe.ingredients) { (reqId, needed) ->
                    val have = bag[reqId] ?: 0
                    val ok = have >= needed
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = if (ok) MeadowEmerald.copy(alpha = 0.15f) else CoralPop.copy(alpha = 0.14f),
                        modifier = Modifier.border(
                            1.dp,
                            if (ok) MeadowEmerald.copy(alpha = 0.6f) else CoralPop.copy(alpha = 0.5f),
                            RoundedCornerShape(10.dp)
                        )
                    ) {
                        Text(
                            text = "${reqId.shortName} $have/$needed",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (ok) MeadowEmerald else CoralPop,
                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 4.dp)
                        )
                    }
                }
            }

            if (owned > 0 && item.maxDurability > 0 && item.role != ToolRole.BLASTER) {
                LinearProgressIndicator(
                    progress = { (durability.toFloat() / item.maxDurability).coerceIn(0f, 1f) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(4.dp)
                        .clip(CircleShape),
                    color = MeadowEmerald,
                    trackColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.35f)
                )
            }

            // Action Buttons Row
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (canCraft) {
                        if (recipe.category == CraftCategory.SMELT) Color(0xFFFF7A3D)
                        else if (recipe.category == CraftCategory.BLASTERS) BerryViolet
                        else MeadowEmerald
                    } else MaterialTheme.colorScheme.outline.copy(alpha = 0.35f),
                    modifier = Modifier
                        .weight(1f)
                        .clickable(enabled = canCraft, onClick = onCraft)
                        .testTag("btn_craft_${recipe.id}")
                ) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier.padding(vertical = 10.dp)
                    ) {
                        Text(
                            text = if (recipe.category == CraftCategory.SMELT) "SMELT" else if (canCraft) "CRAFT" else "NEED ITEMS",
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                            color = if (canCraft) Color.White else MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                if (item.isEquippable && owned > 0) {
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = if (isEquipped) SunlitAmber else SkyAzure,
                        modifier = Modifier
                            .clickable(onClick = onEquip)
                            .testTag("btn_equip_${item.name.lowercase()}")
                    ) {
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                        ) {
                            Text(
                                text = if (isEquipped) "EQUIPPED" else "EQUIP",
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                                color = if (isEquipped) Color(0xFF4A2E00) else Color.White
                            )
                        }
                    }
                }
            }
        }
    }
}

private fun categoryIcon(cat: CraftCategory): ImageVector = when (cat) {
    CraftCategory.BASICS -> Icons.Rounded.Construction
    CraftCategory.SMELT -> Icons.Rounded.LocalFireDepartment
    CraftCategory.TOOLS -> Icons.Rounded.Hardware
    CraftCategory.PARTS -> Icons.Rounded.Build
    CraftCategory.BLASTERS -> Icons.Rounded.Bolt
    CraftCategory.AMMO -> Icons.Rounded.BatteryChargingFull
}

private fun itemIcon(item: ItemId): ImageVector = when (item.kind) {
    ItemKind.BLASTER -> Icons.Rounded.Bolt
    ItemKind.AMMO -> Icons.Rounded.BatteryChargingFull
    ItemKind.TOOL -> Icons.Rounded.Hardware
    ItemKind.COMPONENT -> if (item == ItemId.PLASMA_CORE || item == ItemId.POWER_BATTERY) Icons.Rounded.AutoAwesome else Icons.Rounded.Science
    ItemKind.MATERIAL -> Icons.Rounded.Construction
}
