package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Construction
import androidx.compose.material.icons.rounded.GpsFixed
import androidx.compose.material.icons.rounded.MonetizationOn
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.ShoppingBag
import androidx.compose.material.icons.rounded.ShoppingCart
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.ItemId
import com.example.model.ShopCatalog
import com.example.model.ShopCategory
import com.example.model.ShopItem
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.MeadowEmeraldDark
import com.example.ui.theme.NunitoFontFamily
import com.example.ui.theme.SkyAzure
import com.example.ui.theme.SunlitAmber

/**
 * Direct Coin Weapon & Tool Shop — lets players spend Coins earned from unlimited missions
 * to unlock Blasters, Pickaxes, Axes, Ammo, and Healing Gear immediately.
 */
@Composable
fun WeaponShopOverlay(
    visible: Boolean,
    coins: Int,
    inventory: Map<ItemId, Int>,
    equippedTool: ItemId?,
    onClose: () -> Unit,
    onBuyItem: (ShopItem) -> Unit,
    onEquipItem: (ItemId) -> Unit,
) {
    AnimatedVisibility(visible = visible, enter = fadeIn(), exit = fadeOut()) {
        var selectedCat by remember { mutableStateOf(ShopCategory.WEAPONS) }
        val filtered = remember(selectedCat) { ShopCatalog.items.filter { it.category == selectedCat } }

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0x99061121))
                .clickable(onClick = onClose),
            contentAlignment = Alignment.Center
        ) {
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = Color(0xF6102038),
                shadowElevation = 12.dp,
                modifier = Modifier
                    .padding(16.dp)
                    .widthIn(max = 520.dp)
                    .heightIn(max = 460.dp)
                    .fillMaxWidth()
                    .border(1.6.dp, SunlitAmber.copy(alpha = 0.55f), RoundedCornerShape(24.dp))
                    .clickable(enabled = false) {}
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    // Header with Coins balance
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(SunlitAmber.copy(alpha = 0.2f)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Rounded.ShoppingBag, contentDescription = null, tint = SunlitAmber, modifier = Modifier.size(22.dp))
                        }
                        Spacer(Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                "Gear & Blaster Shop",
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 18.sp,
                                color = Color.White,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                "Earn Coins from Missions",
                                fontFamily = NunitoFontFamily,
                                fontSize = 11.sp,
                                color = Color.White.copy(alpha = 0.68f)
                            )
                        }
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = Color(0xFF282006),
                            modifier = Modifier.border(1.dp, SunlitAmber.copy(alpha = 0.7f), RoundedCornerShape(14.dp))
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(Icons.Rounded.MonetizationOn, contentDescription = null, tint = SunlitAmber, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(
                                    "$coins",
                                    fontFamily = FredokaFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp,
                                    color = SunlitAmber
                                )
                            }
                        }
                        IconButton(onClick = onClose, modifier = Modifier.testTag("shop_close_button")) {
                            Icon(Icons.Rounded.Close, contentDescription = "Close shop", tint = Color.White.copy(alpha = 0.85f))
                        }
                    }

                    Spacer(Modifier.height(10.dp))

                    // Category tabs (48.dp touch target height)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        ShopCategory.entries.forEach { cat ->
                            val active = cat == selectedCat
                            val accent = when (cat) {
                                ShopCategory.WEAPONS -> Color(0xFF00E5FF)
                                ShopCategory.TOOLS -> SunlitAmber
                                ShopCategory.GEAR -> MeadowEmerald
                            }
                            Surface(
                                onClick = { selectedCat = cat },
                                shape = RoundedCornerShape(14.dp),
                                color = if (active) accent.copy(alpha = 0.22f) else Color.White.copy(alpha = 0.08f),
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp)
                                    .border(
                                        width = if (active) 1.5.dp else 1.dp,
                                        color = if (active) accent else Color.White.copy(alpha = 0.14f),
                                        shape = RoundedCornerShape(14.dp)
                                    )
                                    .testTag("shop_tab_${cat.name.lowercase()}")
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 8.dp),
                                    horizontalArrangement = Arrangement.Center,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    val icon = when (cat) {
                                        ShopCategory.WEAPONS -> Icons.Rounded.GpsFixed
                                        ShopCategory.TOOLS -> Icons.Rounded.Construction
                                        ShopCategory.GEAR -> Icons.Rounded.Shield
                                    }
                                    Icon(icon, contentDescription = null, tint = if (active) accent else Color.White.copy(0.7f), modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(5.dp))
                                    Text(
                                        cat.label,
                                        fontFamily = FredokaFontFamily,
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 12.sp,
                                        color = if (active) Color.White else Color.White.copy(0.75f),
                                        maxLines = 1
                                    )
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(10.dp))

                    // Scrollable item list
                    LazyColumn(
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        items(filtered, key = { it.itemId.name }) { item ->
                            val ownedCount = inventory[item.itemId] ?: 0
                            val owned = ownedCount > 0 && !item.isConsumable
                            val isEquipped = equippedTool == item.itemId
                            val canAfford = coins >= item.priceCoins

                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = if (isEquipped) Color(0xFF13334B) else Color.White.copy(alpha = 0.06f),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .border(
                                        1.dp,
                                        if (isEquipped) SkyAzure else Color.White.copy(alpha = 0.12f),
                                        RoundedCornerShape(16.dp)
                                    )
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 12.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(40.dp)
                                            .clip(CircleShape)
                                            .background(Color.White.copy(alpha = 0.10f)),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        val icon = when (item.category) {
                                            ShopCategory.WEAPONS -> Icons.Rounded.AutoAwesome
                                            ShopCategory.TOOLS -> Icons.Rounded.Build
                                            ShopCategory.GEAR -> Icons.Rounded.Shield
                                        }
                                        Icon(icon, contentDescription = null, tint = if (owned) MeadowEmerald else SunlitAmber, modifier = Modifier.size(20.dp))
                                    }
                                    Spacer(Modifier.width(10.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            item.name,
                                            fontFamily = FredokaFontFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 14.sp,
                                            color = Color.White,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                            Text(
                                                item.statBadge,
                                                fontFamily = NunitoFontFamily,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 11.sp,
                                                color = SkyAzure
                                            )
                                            if (item.isConsumable && ownedCount > 0) {
                                                Text(
                                                    "• Have $ownedCount",
                                                    fontFamily = NunitoFontFamily,
                                                    fontSize = 11.sp,
                                                    color = Color.White.copy(alpha = 0.65f)
                                                )
                                            }
                                        }
                                    }

                                    when {
                                        owned && isEquipped -> {
                                            Surface(
                                                shape = RoundedCornerShape(12.dp),
                                                color = MeadowEmeraldDark.copy(alpha = 0.35f),
                                                modifier = Modifier
                                                    .heightIn(min = 48.dp)
                                                    .border(1.dp, MeadowEmerald, RoundedCornerShape(12.dp))
                                            ) {
                                                Row(
                                                    modifier = Modifier.padding(horizontal = 12.dp),
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = MeadowEmerald, modifier = Modifier.size(16.dp))
                                                    Spacer(Modifier.width(4.dp))
                                                    Text("Active", fontFamily = FredokaFontFamily, fontSize = 12.sp, color = Color.White)
                                                }
                                            }
                                        }
                                        owned -> {
                                            Surface(
                                                onClick = { onEquipItem(item.itemId) },
                                                shape = RoundedCornerShape(12.dp),
                                                color = SkyAzure,
                                                modifier = Modifier
                                                    .heightIn(min = 48.dp)
                                                    .testTag("shop_equip_${item.itemId.name.lowercase()}")
                                            ) {
                                                Box(
                                                    modifier = Modifier.padding(horizontal = 14.dp),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    Text("Equip", fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = Color(0xFF061B2E))
                                                }
                                            }
                                        }
                                        else -> {
                                            Surface(
                                                onClick = { if (canAfford) onBuyItem(item) },
                                                shape = RoundedCornerShape(12.dp),
                                                color = if (canAfford) SunlitAmber else Color.White.copy(alpha = 0.14f),
                                                modifier = Modifier
                                                    .heightIn(min = 48.dp)
                                                    .testTag("shop_buy_${item.itemId.name.lowercase()}")
                                            ) {
                                                Row(
                                                    modifier = Modifier.padding(horizontal = 12.dp),
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Icon(
                                                        Icons.Rounded.ShoppingCart,
                                                        contentDescription = null,
                                                        tint = if (canAfford) Color(0xFF281A00) else Color.White.copy(0.45f),
                                                        modifier = Modifier.size(15.dp)
                                                    )
                                                    Spacer(Modifier.width(4.dp))
                                                    Text(
                                                        "${item.priceCoins}",
                                                        fontFamily = FredokaFontFamily,
                                                        fontWeight = FontWeight.Bold,
                                                        fontSize = 13.sp,
                                                        color = if (canAfford) Color(0xFF281A00) else Color.White.copy(0.45f)
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
